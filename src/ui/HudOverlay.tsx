import React from 'react';
import heroPortraitUrl from '../assets/art/hero_portrait_v2.jpg';
import { HudSnapshot } from '../combat/GameEngine';
import { BOUNTY_CATALOG, evaluateBountyProgress } from '../data/bounties';
import { CORE_SKILLS } from '../data/skills';
import { ArenaMinimap } from './ArenaMinimap';
import { GlitchFrame, SpriteSheetIcon } from './GlitchFrame';

export type ActiveMenuTab = 'sheet' | 'satchel' | 'skills' | 'bounties' | 'lexicon' | 'pause' | null;

interface HudOverlayProps {
  hud: HudSnapshot;
  lilbotUrl: string | null;
  activeMenu: ActiveMenuTab;
  stickVisual: { active: boolean; ax: number; ay: number; kx: number; ky: number };
  onTriggerBoost: () => void;
  onIgniteShrine: () => void;
  onSelectMenu: (menu: ActiveMenuTab) => void;
}

function fmtTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem < 10 ? '0' : ''}${rem}`;
}

export const HudOverlay: React.FC<HudOverlayProps> = ({
  hud,
  lilbotUrl,
  activeMenu,
  stickVisual,
  onTriggerBoost,
  onIgniteShrine,
  onSelectMenu,
}) => {
  const hpPct = Math.max(0, Math.min(100, Math.round((hud.hp / Math.max(1, hud.maxHp)) * 100)));
  const mpPct = Math.max(0, Math.min(100, Math.round((hud.mp / Math.max(1, hud.maxMp)) * 100)));
  const xpPct = Math.max(0, Math.min(100, Math.round((hud.xp / Math.max(1, hud.xpToNext)) * 100)));
  const boostReady = hud.boostCooldown <= 0.01;

  const unlockedSkills = hud.skills.filter((s) => s.rank > 0);
  const hotbarSlots = Array.from({ length: 5 }).map((_, i) => unlockedSkills[i] ?? null);

  const claimableBounties = BOUNTY_CATALOG.filter((b) => {
    const st = evaluateBountyProgress(b, hud.progressData);
    return st.isComplete && !st.isClaimed;
  }).length;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-3.5">
      {/* TOP BAR */}
      <div className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          {/* LEFT: HERO UNIT FRAME + 5-SKILL HOTBAR */}
          <GlitchFrame accent="violet" className="w-[248px] shrink-0 p-2 sm:w-[278px]">
            <div className="flex items-center gap-2">
              <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border-2 border-[#09090D] shadow-[0_0_12px_rgba(179,71,255,0.4)] sm:h-14 sm:w-14">
                <img
                  src={heroPortraitUrl}
                  alt="GlitchBorn Hero"
                  className="h-full w-full object-cover"
                />
                <div className="absolute -bottom-0.5 -right-0.5 rounded-tl border-l border-t border-[#09090D] bg-[#B347FF] px-1 font-mono text-[8.5px] font-black text-white">
                  LV {hud.level}
                </div>
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <div>
                  <div className="flex items-center justify-between font-mono text-[9.5px] font-bold text-[#FDA4AF]">
                    <span>HP</span>
                    <span>
                      {hud.hp}/{hud.maxHp}
                    </span>
                  </div>
                  <div className="mt-0.5 h-2 w-full overflow-hidden rounded-sm border border-[#09090D] bg-[#07050B]">
                    <div
                      className="h-full bg-gradient-to-r from-[#9F1239] via-[#E11D48] to-[#FB7185] transition-all duration-100"
                      style={{ width: `${hpPct}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between font-mono text-[9.5px] font-bold text-[#67E8F9]">
                    <span>MP · SIPHON</span>
                    <span>
                      {hud.mp}/{hud.maxMp}
                    </span>
                  </div>
                  <div className="mt-0.5 h-2 w-full overflow-hidden rounded-sm border border-[#09090D] bg-[#07050B]">
                    <div
                      className="h-full bg-gradient-to-r from-[#0284C7] via-[#06B6D4] to-[#67E8F9] transition-all duration-100"
                      style={{ width: `${mpPct}%` }}
                    />
                  </div>
                </div>

                <div className="h-1.5 w-full overflow-hidden rounded-sm border border-[#09090D] bg-[#07050B]">
                  <div
                    className="h-full bg-gradient-to-r from-[#7E22CE] to-[#E879F9] transition-all duration-150"
                    style={{ width: `${xpPct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* 5-Slot Active Skill Cap Hotbar */}
            <div className="mt-1.5 grid grid-cols-5 gap-1">
              {hotbarSlots.map((slot, idx) => {
                if (!slot) {
                  return (
                    <div
                      key={`empty-${idx}`}
                      className="flex aspect-square items-center justify-center rounded border border-[#1E1930] bg-[#07050B]/70 font-mono text-[9px] text-[#475569]"
                    >
                      ·
                    </div>
                  );
                }
                const def = CORE_SKILLS[slot.id];
                const cdFrac =
                  slot.cooldownTotal > 0
                    ? Math.min(1, slot.cooldownRemaining / slot.cooldownTotal)
                    : 0;
                return (
                  <div
                    key={slot.id}
                    title={`${def.name} (Rank ${slot.rank})`}
                    className="relative flex aspect-square items-center justify-center overflow-hidden rounded border border-[#09090D] bg-[#08060E]"
                  >
                    <SpriteSheetIcon
                      sheet="vfx"
                      col={def.iconCell.col}
                      row={def.iconCell.row}
                      sizePx={34}
                      className="!border-0"
                    />
                    {cdFrac > 0.02 && (
                      <div
                        className="absolute inset-x-0 bottom-0 bg-[#09090D]/75"
                        style={{ height: `${Math.round(cdFrac * 100)}%` }}
                      />
                    )}
                    <span className="absolute bottom-0 right-0 rounded-tl bg-[#09090D]/90 px-1 font-mono text-[8px] font-black text-[#E9D5FF]">
                      R{slot.rank}
                    </span>
                  </div>
                );
              })}
            </div>

            {(hud.activeBuffs.length > 0 || hud.activeSynergies.length > 0) && (
              <div className="mt-1 flex flex-wrap gap-1">
                {hud.activeSynergies.length > 0 && (
                  <span className="rounded border border-[#09090D] bg-[#1F1235] px-1.5 py-0.5 font-mono text-[8.5px] font-bold text-[#D8B4FE]">
                    {hud.activeSynergies.length} SYNERGIES
                  </span>
                )}
                {hud.activeBuffs.map((b) => (
                  <span
                    key={b.id}
                    className="rounded border border-[#09090D] bg-[#1C1430] px-1.5 py-0.5 font-mono text-[8.5px] font-bold"
                    style={{ color: b.accent }}
                  >
                    {b.name} · {Math.ceil(b.remainingSec)}s
                  </span>
                ))}
              </div>
            )}
          </GlitchFrame>

          {/* CENTER: COMPACT SINGLE-LINE BROADCAST TELEMETRY */}
          <div className="hidden flex-col items-center lg:flex">
            <GlitchFrame
              accent="cyan"
              compact
              className="crt-scanlines whitespace-nowrap px-6 py-2 text-center"
            >
              <div className="flex items-center justify-center gap-2 font-mono text-[10.5px] font-bold tracking-wider text-[#22E5FF]">
                <span className="font-black text-[#EF4444]">REC</span>
                <span>
                  {hud.channel} · {hud.trackCode} · {hud.trackTitle.toUpperCase()}
                </span>
              </div>
              <div className="mt-0.5 flex items-center justify-center gap-3.5 font-mono text-[10px] font-semibold tabular-nums text-[#C4B5FD]">
                <span>
                  {fmtTime(hud.songTime)} / {fmtTime(hud.songDuration)}
                </span>
                <span>{hud.kills} KILLS</span>
                <span className="text-[#E879F9]">{hud.shards} SHARDS</span>
                {hud.activeRiskSeals.length > 0 && (
                  <span className="text-[#F59E0B]">{hud.activeRiskSeals.length} SEALS</span>
                )}
              </div>
            </GlitchFrame>
          </div>

          {/* RIGHT: SINGLE-ROW COMPACT GOTHIC-CRT MENU RAIL */}
          <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1 whitespace-nowrap">
            <button
              type="button"
              onClick={() => onSelectMenu(activeMenu === 'sheet' ? null : 'sheet')}
              className={`gothic-btn cursor-pointer rounded-lg px-2 py-1.5 font-mono text-[10px] font-bold ${
                activeMenu === 'sheet' ? 'bg-[#B347FF] text-white' : 'bg-[#171226] text-[#E9D5FF]'
              }`}
            >
              SHEET [C]
            </button>
            <button
              type="button"
              onClick={() => onSelectMenu(activeMenu === 'satchel' ? null : 'satchel')}
              className={`gothic-btn cursor-pointer rounded-lg px-2 py-1.5 font-mono text-[10px] font-bold ${
                activeMenu === 'satchel'
                  ? 'bg-[#B347FF] text-white'
                  : 'bg-[#171226] text-[#E9D5FF]'
              }`}
            >
              GRID [I]
            </button>
            <button
              type="button"
              onClick={() => onSelectMenu(activeMenu === 'skills' ? null : 'skills')}
              className={`gothic-btn cursor-pointer rounded-lg px-2 py-1.5 font-mono text-[10px] font-bold ${
                activeMenu === 'skills'
                  ? 'bg-[#B347FF] text-white'
                  : 'bg-[#171226] text-[#E9D5FF]'
              }`}
            >
              SKILLS [K]
              {hud.skillPoints > 0 && (
                <span className="ml-1 rounded bg-[#22E5FF] px-1 text-[9px] font-black text-[#09090D]">
                  +{hud.skillPoints}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => onSelectMenu(activeMenu === 'bounties' ? null : 'bounties')}
              className={`gothic-btn cursor-pointer rounded-lg px-2 py-1.5 font-mono text-[10px] font-bold ${
                activeMenu === 'bounties'
                  ? 'bg-[#F59E0B] text-[#09090D]'
                  : 'bg-[#171226] text-[#FDE68A]'
              }`}
            >
              BOUNTIES [B]
              {claimableBounties > 0 && (
                <span className="ml-1 rounded bg-[#22C55E] px-1 text-[9px] font-black text-[#09090D]">
                  {claimableBounties}!
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => onSelectMenu(activeMenu === 'lexicon' ? null : 'lexicon')}
              className={`gothic-btn cursor-pointer rounded-lg px-2 py-1.5 font-mono text-[10px] font-bold ${
                activeMenu === 'lexicon'
                  ? 'bg-[#D9B98C] text-[#1A120E]'
                  : 'bg-[#171226] text-[#E9D5FF]'
              }`}
            >
              LEXICON [L]
            </button>
            <button
              type="button"
              onClick={() => onSelectMenu(activeMenu === 'pause' ? null : 'pause')}
              className="gothic-btn cursor-pointer rounded-lg bg-[#241225] px-2 py-1.5 font-mono text-[10px] font-bold text-[#FDA4AF]"
            >
              ESC
            </button>
          </div>
        </div>

        {/* BOSS HP BAR */}
        {hud.bossName && (
          <GlitchFrame accent="crimson" className="mx-auto w-full max-w-lg px-3.5 py-2">
            <div className="flex items-center justify-between font-serif text-[11px] font-bold tracking-widest text-[#FDA4AF]">
              <span>{hud.bossName}</span>
              <span className="font-mono">{Math.round(hud.bossHpFrac * 100)}%</span>
            </div>
            <div className="mt-1 h-2.5 w-full overflow-hidden rounded-sm border border-[#09090D] bg-[#07050B]">
              <div
                className="h-full bg-gradient-to-r from-[#9F1239] via-[#E11D48] to-[#FF8A2B] transition-all duration-100"
                style={{ width: `${Math.round(hud.bossHpFrac * 100)}%` }}
              />
            </div>
          </GlitchFrame>
        )}

        {/* INTERACTIVE BLOOD-OBSIDIAN RISK SHRINE PROMPT */}
        {hud.nearRiskShrine && !hud.shrineIgnited && (
          <button
            type="button"
            onClick={onIgniteShrine}
            className="gothic-btn pointer-events-auto mx-auto cursor-pointer rounded-xl bg-gradient-to-r from-[#6B133A] via-[#9D174D] to-[#6B133A] px-5 py-2 font-mono text-xs font-black tracking-wider text-[#FDE68A] ring-2 ring-[#F59E0B]"
          >
            [E] IGNITE BLOOD-OBSIDIAN RISK SHRINE (+8 SHARDS & EPIC RELIC)
          </button>
        )}

        {/* CONDESCENDING LILBOT HECKLE WITH CANON PORTRAIT */}
        {hud.isColdOpen && hud.heckleTitle && hud.heckleBody && !activeMenu && !hud.levelUpChoices && (
          <GlitchFrame accent="cyan" className="mx-auto flex w-full max-w-md items-center gap-3 px-3 py-2">
            {lilbotUrl && (
              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-[#09090D] bg-[#09090D]/90 p-0.5">
                <img src={lilbotUrl} alt="Lilbot" className="h-full w-full object-contain" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-serif text-[11px] font-bold uppercase tracking-wider text-[#FDE047]">
                  {hud.heckleTitle}
                </span>
                <span className="rounded border border-[#09090D] bg-[#22E5FF] px-1.5 py-0.5 font-mono text-[8.5px] font-black text-[#09090D]">
                  LILBOT // HECKLE
                </span>
              </div>
              <p className="mt-0.5 text-[11.5px] leading-snug text-[#F4ECFF]">{hud.heckleBody}</p>
            </div>
          </GlitchFrame>
        )}

        {/* TRANSIENT ACTION TOAST */}
        {hud.toastText && (
          <div className="mx-auto rounded-lg border border-[#B347FF] bg-[#160E26]/95 px-3 py-1 font-mono text-[11px] font-bold tracking-wider text-[#E9D5FF] shadow-lg">
            {hud.toastText}
          </div>
        )}
      </div>

      {/* STATIONARY TAP-ANCHOR THUMBSTICK VISUAL */}
      {stickVisual.active && (
        <>
          <div
            className="pointer-events-none fixed h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#B347FF]/70 bg-[#B347FF]/10"
            style={{ left: stickVisual.ax, top: stickVisual.ay }}
          />
          <div
            className="pointer-events-none fixed h-11 w-11 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#09090D] bg-[#C084FC]/85 shadow-[2px_2px_0_#09090D]"
            style={{ left: stickVisual.kx, top: stickVisual.ky }}
          />
        </>
      )}

      {/* BOTTOM BAR */}
      <div className="flex items-end justify-between gap-3">
        <div className="flex flex-col items-start gap-2">
          <ArenaMinimap
            trackId={hud.trackId}
            heroX={hud.heroX}
            heroZ={hud.heroZ}
            heroElevation={hud.heroElevation}
            shrinePos={hud.shrinePos}
            shrineIgnited={hud.shrineIgnited}
            extractionPos={hud.extractionPos}
            foes={hud.minimapFoes}
          />
          <div className="flex items-center gap-2 lg:hidden">
            <GlitchFrame
              accent="cyan"
              compact
              className="px-6 py-2.5 font-mono text-[10.5px] font-bold tabular-nums tracking-wide text-[#C4B5FD]"
            >
              <div className="flex items-center gap-2 whitespace-nowrap">
                <span>{fmtTime(hud.songTime)}</span>
                <span className="text-[#64748B]" aria-hidden="true">
                  ·
                </span>
                <span>{hud.kills} KILLS</span>
                <span className="text-[#64748B]" aria-hidden="true">
                  ·
                </span>
                <span className="text-[#E879F9]">{hud.shards} SHARDS</span>
              </div>
            </GlitchFrame>
          </div>
        </div>

        <button
          type="button"
          onClick={onTriggerBoost}
          disabled={!boostReady}
          className={`gothic-btn pointer-events-auto relative flex h-16 w-16 cursor-pointer flex-col items-center justify-center rounded-full sm:h-[70px] sm:w-[70px] ${
            boostReady
              ? hud.onBeat
                ? 'bg-gradient-to-b from-[#22E5FF] to-[#0891B2] text-[#09090D] ring-4 ring-[#B347FF]/75'
                : 'bg-gradient-to-b from-[#B347FF] to-[#7E22CE] text-white'
              : 'bg-[#191425] text-[#64748B]'
          }`}
        >
          <span className="font-serif text-[11px] font-black tracking-wider">BOOST</span>
          <span className="font-mono text-[9px] font-bold">
            {boostReady ? (hud.onBeat ? 'ON BEAT!' : 'SPACE') : `${hud.boostCooldown.toFixed(1)}s`}
          </span>
        </button>
      </div>
    </div>
  );
};
