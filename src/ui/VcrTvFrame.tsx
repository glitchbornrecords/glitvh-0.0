import React, { useEffect, useState } from 'react';

export interface VcrChannelDef {
  id: string;
  code: string;
  label: string;
  badge?: string;
}

interface VcrTvFrameProps {
  channels: VcrChannelDef[];
  activeChannelId: string;
  onSelectChannel: (id: string) => void;
  rightOsdText: string;
  leftOsdSubtitle: string;
  rightBezelAction?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Retro Sculpted VCR / CRT Television Monitor Shell
 * Houses all Sanctuary sub-menus as physical TV channels with phosphor scanlines,
 * VCR playback OSD, power LED, and channel-switch static flicker.
 */
export const VcrTvFrame: React.FC<VcrTvFrameProps> = ({
  channels,
  activeChannelId,
  onSelectChannel,
  rightOsdText,
  leftOsdSubtitle,
  rightBezelAction,
  children,
}) => {
  const [staticFlash, setStaticFlash] = useState(false);
  const current = channels.find((c) => c.id === activeChannelId) ?? channels[0];

  useEffect(() => {
    setStaticFlash(true);
    const t = window.setTimeout(() => setStaticFlash(false), 160);
    return () => window.clearTimeout(t);
  }, [activeChannelId]);

  return (
    <div className="vcr-tv-chassis mx-auto flex h-full w-full max-w-6xl flex-col rounded-3xl p-2.5 sm:p-4">
      {/* Top Plastic TV Bezel Engraving */}
      <div className="mb-2 flex items-center justify-between px-2">
        <div className="flex items-center gap-2.5">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#22E5FF] shadow-[0_0_8px_#22E5FF]" />
          <span className="font-display text-xs font-black tracking-[0.26em] text-[#CBD5E1]">
            GLITCHBORN TELEVISION // VCR-900
          </span>
        </div>
        <span className="font-mono text-[10px] font-bold tracking-widest text-[#64748B]">
          STEREO · VHS-HI-FI · TRACKING: AUTO
        </span>
      </div>

      {/* Inner Curved Phosphor Glass Screen */}
      <div className="vcr-crt-glass crt-scanlines flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl p-3 sm:p-4">
        {/* VCR Green/Cyan On-Screen Display (OSD) Header */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#22E5FF]/25 pb-2 font-mono">
          <div className="flex items-center gap-3">
            <span className="rounded bg-[#22C55E]/20 px-2 py-0.5 text-xs font-black text-[#4ADE80]">
              ▶ PLAY · SP
            </span>
            <span className="text-sm font-black tracking-wider text-[#22E5FF]">
              {current.code} · {current.label}
            </span>
            <span className="hidden text-[11px] text-[#94A3B8] sm:inline">{leftOsdSubtitle}</span>
          </div>
          <div className="text-xs font-bold tracking-wider text-[#E9D5FF]">{rightOsdText}</div>
        </div>

        {/* Screen Content */}
        <div className="relative min-h-0 flex-1 overflow-y-auto pr-1">
          {staticFlash && (
            <div className="pointer-events-none absolute inset-0 z-30 bg-[repeating-linear-gradient(0deg,rgba(255,255,255,0.22)_0px,rgba(34,229,255,0.18)_2px,rgba(0,0,0,0.65)_4px)] opacity-85" />
          )}
          {children}
        </div>
      </div>

      {/* Physical Bottom TV Bezel Channel Deck */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex flex-wrap items-center gap-1.5">
          {channels.map((ch) => {
            const active = ch.id === activeChannelId;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => onSelectChannel(ch.id)}
                className={`gothic-btn cursor-pointer rounded-lg px-2.5 py-1.5 font-mono text-[10.5px] font-black tracking-wider transition ${
                  active
                    ? 'bg-[#22E5FF] text-[#09090D] ring-2 ring-[#B347FF]'
                    : 'bg-[#1D1A29] text-[#CBD5E1]'
                }`}
              >
                <span className="mr-1 opacity-70">{ch.code}</span>
                <span>{ch.label}</span>
                {ch.badge && (
                  <span className="ml-1.5 rounded bg-[#B347FF] px-1 text-[9px] text-white">
                    {ch.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {rightBezelAction}
      </div>
    </div>
  );
};
