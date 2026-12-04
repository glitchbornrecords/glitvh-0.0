import React from 'react';
import { HudSnapshot } from '../combat/GameEngine';

interface HudOverlayProps {
  hud: HudSnapshot;
  stickVisual: { active: boolean; ax: number; ay: number; kx: number; ky: number };
  onTriggerBoost: () => void;
  onAbortRun: () => void;
}

function fmtTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem < 10 ? '0' : ''}${rem}`;
}

export const HudOverlay: React.FC<HudOverlayProps> = ({
  hud,
  stickVisual,
  onTriggerBoost,
  onAbortRun,
}) => {
  const hpPct = Math.round((hud.hp / Math.max(1, hud.maxHp)) * 100);
  const mpPct = Math.round((hud.mp / Math.max(1, hud.maxMp)) * 100);
  const boostReady = hud.boostCooldown <= 0.01;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
      {/* TOP BAR: VHS Corner OSD + Boss Bar + Condescending Cold-Open Heckle */}
      <div className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <div className="ink-panel rounded-xl px-3 py-1.5 text-[11px] font-black tracking-wider">
            <div className="flex items-center gap-2 text-[#22E5FF]">
              <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-[#EF4444]" />
              <span>
                {hud.channel} // {hud.trackCode} · {hud.trackTitle.toUpperCase()}
              </span>
            </div>
            <div className="mt-0.5 flex items-center gap-3 text-[10px] font-bold text-[#C4B5FD]">
              <span>
                {fmtTime(hud.songTime)} / {fmtTime(hud.songDuration)}
              </span>
              <span>LV {hud.level}</span>
              <span>{hud.kills} KILLS</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onAbortRun}
            className="ink-button pointer-events-auto rounded-lg bg-[#1A1328] px-3 py-1.5 text-[11px] font-black tracking-wider text-[#F4ECFF] cursor-pointer"
          >
            EXIT
          </button>
        </div>

        {/* BOSS HP BAR */}
        {hud.bossName && (
          <div className="mx-auto w-full max-w-md rounded-xl border-2 border-[#09090D] bg-[#140B1C]/95 px-3 py-1.5 shadow-[4px_4px_0_#09090D]">
            <div className="flex items-center justify-between text-[10px] font-black tracking-widest text-[#FDA4AF]">
              <span>{hud.bossName}</span>
              <span>{Math.round(hud.bossHpFrac * 100)}%</span>
            </div>
            <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full border border-[#09090D] bg-[#09090D]">
              <div
                className="h-full bg-gradient-to-r from-[#E11D48] via-[#F43F5E] to-[#FF8A2B] transition-all duration-100"
                style={{ width: `${Math.round(hud.bossHpFrac * 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* CONDESCENDING LILBOT COMIC SPEECH-BUBBLE HECKLE */}
        {hud.isColdOpen && hud.heckleTitle && hud.heckleBody && (
          <div className="mx-auto w-full max-w-sm rounded-2xl border-2 border-[#09090D] bg-[#150E24]/95 px-3.5 py-2 shadow-[4px_4px_0_#09090D]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-black uppercase tracking-wider text-[#FDE047]">
                {hud.heckleTitle}
              </span>
              <span className="rounded border border-[#09090D] bg-[#22E5FF] px-1.5 py-0.5 text-[9px] font-black text-[#09090D]">
                LILBOT // HECKLE
              </span>
            </div>
            <p className="mt-1 text-[11.5px] font-semibold leading-snug text-[#F4ECFF]">
              {hud.heckleBody}
            </p>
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

      {/* BOTTOM BAR: HP/MP + BEAT-RING BOOST BUTTON */}
      <div className="flex items-end justify-between gap-3">
        <div className="ink-panel w-52 rounded-xl p-2.5 sm:w-64">
          <div className="flex items-center justify-between text-[10px] font-black text-[#FDA4AF]">
            <span>HP</span>
            <span>
              {hud.hp}/{hud.maxHp}
            </span>
          </div>
          <div className="mt-0.5 h-2.5 w-full overflow-hidden rounded-full border border-[#09090D] bg-[#09090D]">
            <div
              className="h-full bg-gradient-to-r from-[#E11D48] to-[#FB7185]"
              style={{ width: `${hpPct}%` }}
            />
          </div>

          <div className="mt-1.5 flex items-center justify-between text-[10px] font-black text-[#7DD3FC]">
            <span>MP (SLASH TO SIPHON)</span>
            <span>
              {hud.mp}/{hud.maxMp}
            </span>
          </div>
          <div className="mt-0.5 h-2.5 w-full overflow-hidden rounded-full border border-[#09090D] bg-[#09090D]">
            <div
              className="h-full bg-gradient-to-r from-[#0284C7] to-[#22E5FF]"
              style={{ width: `${mpPct}%` }}
            />
          </div>
        </div>

        {/* DIEGETIC BEAT-RING BOOST ORB */}
        <button
          type="button"
          onClick={onTriggerBoost}
          disabled={!boostReady}
          className={`ink-button pointer-events-auto relative flex h-16 w-16 flex-col items-center justify-center rounded-full font-black cursor-pointer ${
            boostReady
              ? hud.onBeat
                ? 'bg-[#B347FF] text-white'
                : 'bg-[#261B3D] text-[#E9D5FF]'
              : 'bg-[#120D1D] text-[#64748B]'
          }`}
          style={{
            transform: boostReady ? `scale(${1 + hud.beatWave * 0.12})` : 'scale(0.95)',
          }}
        >
          <span className="text-[11px] leading-none">
            {boostReady ? 'BOOST' : `${hud.boostCooldown.toFixed(1)}s`}
          </span>
          {boostReady && (
            <span className="mt-0.5 text-[8px] tracking-widest text-[#22E5FF]">
              {hud.onBeat ? '+25% BEAT' : 'SPACE'}
            </span>
          )}
        </button>
      </div>
    </div>
  );
};
