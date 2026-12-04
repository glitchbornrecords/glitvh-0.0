import React from 'react';
import { Sparkles, Zap } from 'lucide-react';
import {
  HudSnapshot,
  MAX_SYNERGIES_PER_SKILL,
  TrackLevelDef,
  VhsFxMode,
} from '../data/types';
import { ACTIVE_BOOSTS, CORE_SKILLS } from '../data/skills';
import { useGothicUnitThumb } from '../engine/GothicUnitSprites';
import { GothicEmblem } from './GothicEmblem';
import { SkillSpriteIcon } from './SkillSpriteIcon';
import { ActiveBoostIcon } from './ActiveBoostIcon';
import comicTutMoveUrl from '../assets/images/comic_tut_move_1796334958467.jpg';
import comicTutCombatUrl from '../assets/images/comic_tut_combat_1796334959807.jpg';
import comicTutBoostUrl from '../assets/images/comic_tut_boost_1796334962546.jpg';
import comicTutWakeupUrl from '../assets/images/comic_tut_wakeup_1796334965634.jpg';

const TRAINING_COMIC_PANELS: Record<'move' | 'combat_mp' | 'boost_beat' | 'extract', string> = {
  move: comicTutMoveUrl,
  combat_mp: comicTutCombatUrl,
  boost_beat: comicTutBoostUrl,
  extract: comicTutWakeupUrl,
};

interface GameHudProps {
  hud: HudSnapshot;
  track: TrackLevelDef;
  vhsFxMode?: VhsFxMode;
  onTriggerBoost: () => void;
  onOpenBackpack: () => void;
  onOpenTotals: () => void;
  onOpenPause: () => void;
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
}

function formatVhsTimecode(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m.toString().padStart(2, '0')}:${r.toString().padStart(2, '0')}`;
}

/**
 * PANEL 1 CORE HUD + PANEL 16 SEPIA-STONE MINIMAP (Android Portrait & Landscape)
 * - Octagonal hero crest, beveled HP/MP/XP blades, up to 5 active skill slots with live X/10 synergy counts
 * - 50% Phase-2 Overdrive Boss HP bar, >= 44px Android thumb ergonomics, <= 15% HUD footprint, zero backdrop-blur
 * - Diegetic Beat-Ring pulse around Active Boost + Minimal Crisp VHS Broadcast OSD
 */
export const GameHud: React.FC<GameHudProps> = ({
  hud,
  track,
  vhsFxMode = 'full',
  onTriggerBoost,
  onOpenBackpack,
  onOpenTotals,
  onOpenPause,
}) => {
  const heroPortraitUrl = useGothicUnitThumb('hero_hooded');
  const boostMeta = ACTIVE_BOOSTS[hud.boostKind];
  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const mpPct = Math.max(0, Math.min(100, (hud.mp / Math.max(1, hud.maxMp)) * 100));
  const xpPct = Math.max(0, Math.min(100, (hud.xp / Math.max(1, hud.xpToNext)) * 100));
  const cdPct = Math.max(
    0,
    Math.min(100, (hud.boostCooldown / Math.max(0.1, hud.boostCooldownMax)) * 100),
  );
  const canCastBoost = hud.boostCooldown <= 0.05 && hud.mp >= hud.boostMpCost;
  const beatPulse = Math.max(0, Math.min(1, hud.beatPulse ?? 0));
  const onBeatWindow = Boolean(hud.onBeatWindow);
  const vhsBurstActive = (hud.vhsBurstIntensity ?? 0) > 0.35 && vhsFxMode !== 'off';
  const channelLabel = hud.channelLabel ?? track.channelLabel ?? 'CH-01';
  const tapeCode = hud.tapeCode ?? track.tapeCode ?? 'TAPE 01';

  const mapExtent = Math.ceil(hud.minimap.arenaRadius + 3);
  const boundaryPolyline = hud.minimap.boundaryPoints
    .map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
    .join(' ');

  const beatRingScale = 1 + beatPulse * (onBeatWindow ? 0.14 : 0.075);
  const beatRingOpacity = canCastBoost
    ? onBeatWindow
      ? Math.min(1, 0.72 + beatPulse * 0.28)
      : 0.22 + beatPulse * 0.42
    : 0.1 + beatPulse * 0.18;

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-20 select-none overflow-hidden${
        vhsBurstActive ? ' vhs-rgb-burst' : ''
      }`}
    >
      {/* TOP BAR ROW */}
      <div className="pt-safe flex items-start justify-between gap-2 px-2.5 pb-1 pt-2 sm:px-4 sm:pt-3">
        {/* TOP-LEFT: Panel 1 Core HUD Crest + HP/MP Blades + 5 Active Skill Slots */}
        <div className="flex items-start gap-2">
          <div className="relative h-[64px] w-[64px] shrink-0 sm:h-[76px] sm:w-[76px]">
            <div
              className="hud-octagon h-full w-full overflow-hidden bg-[#0B0A12]"
              style={{
                boxShadow: '0 0 20px rgba(139, 92, 246, 0.34), inset 0 0 12px rgba(7, 6, 12, 0.85)',
              }}
            >
              {heroPortraitUrl && (
                <img
                  src={heroPortraitUrl}
                  alt="GlitchBorn Survivor"
                  className="h-full w-full scale-110 object-cover object-top"
                  referrerPolicy="no-referrer"
                />
              )}
            </div>
            <div className="absolute -bottom-1 -right-1 flex h-6 min-w-6 items-center justify-center rounded-lg bg-[#141022]/95 px-1 font-mono-num text-[11px] font-extrabold text-[#F3E8FF] shadow-[0_2px_10px_rgba(0,0,0,0.75)]">
              {hud.level}
            </div>
          </div>

          <div className="flex w-40 flex-col gap-1 pt-0.5 sm:w-56">
            {/* Crimson HP Blade (+ Obsidian Ward Shield Readout if active) */}
            <div className="hud-bar-clip bg-[#1A1529]/85 p-[1.5px] shadow-[0_4px_14px_rgba(0,0,0,0.55)]">
              <div className="hud-bar-clip relative h-5 w-full overflow-hidden bg-[#1A070C]">
                <div
                  className="h-full transition-all duration-100"
                  style={{
                    width: `${hpPct}%`,
                    background: 'linear-gradient(90deg, #881337 0%, #DC2626 58%, #FB7185 100%)',
                  }}
                />
                {(hud.obsidianWard ?? 0) > 0 && (
                  <div
                    className="pointer-events-none absolute inset-y-0 left-0 opacity-65"
                    style={{
                      width: `${Math.min(100, ((hud.obsidianWard ?? 0) / Math.max(1, hud.maxHp)) * 100)}%`,
                      background: 'linear-gradient(90deg, #6D28D9 0%, #38BDF8 100%)',
                    }}
                  />
                )}
                <div className="absolute inset-0 flex items-center justify-between pl-1.5 pr-3.5 font-mono-num text-[10px] font-extrabold text-white drop-shadow sm:text-[11px]">
                  <span>{(hud.obsidianWard ?? 0) > 0 ? 'HP+W' : 'HP'}</span>
                  <span>
                    {hud.hp}
                    {(hud.obsidianWard ?? 0) > 0 ? `+${Math.round(hud.obsidianWard ?? 0)}` : ''}/
                    {hud.maxHp}
                  </span>
                </div>
              </div>
            </div>

            {/* Cobalt MP Blade */}
            <div className="hud-bar-clip bg-[#1A1529]/85 p-[1.5px] shadow-[0_4px_14px_rgba(0,0,0,0.55)]">
              <div className="hud-bar-clip relative h-4 w-full overflow-hidden bg-[#090C1C]">
                <div
                  className="h-full transition-all duration-100"
                  style={{
                    width: `${mpPct}%`,
                    background: 'linear-gradient(90deg, #1E3A8A 0%, #3B82F6 55%, #60A5FA 100%)',
                  }}
                />
                <div className="absolute inset-0 flex items-center justify-between pl-1.5 pr-3.5 font-mono-num text-[9px] font-extrabold text-white drop-shadow sm:text-[10px]">
                  <span>MP</span>
                  <span>
                    {hud.mp}/{hud.maxMp}
                  </span>
                </div>
              </div>
            </div>

            {/* 5-Skill Sprite Medallion Strip with Live X/10 Synergy Counts */}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 pl-0.5 text-[10px] drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
              {hud.activeSkills.slice(0, hud.maxSkills).map((sk) => {
                const synCount = hud.skillSynergyCounts[sk] ?? 0;
                return (
                  <span
                    key={sk}
                    className="inline-flex items-center gap-1 font-mono-num font-bold"
                    style={{ color: CORE_SKILLS[sk].color }}
                  >
                    <SkillSpriteIcon
                      spriteKey={sk}
                      size={18}
                      ringColor={CORE_SKILLS[sk].color}
                      active
                    />
                    <span className="text-[#E9D5FF]">
                      {synCount}/{MAX_SYNERGIES_PER_SKILL}
                    </span>
                  </span>
                );
              })}
              {(hud.momentumStacks ?? 0) > 0 && (
                <span className="font-mono-num text-[9px] font-extrabold text-[#34D399]">
                  M×{hud.momentumStacks}
                </span>
              )}
              {hud.activeMythics.length > 0 && (
                <span className="inline-flex items-center gap-0.5 font-mono-num font-extrabold text-[#FF4D94]">
                  <Sparkles className="h-2.5 w-2.5" />
                  {hud.activeMythics.length}M
                </span>
              )}
            </div>
          </div>
        </div>

        {/* TOP-RIGHT: Crisp Inked Tape Stamp + Circular Gothic Astrolabe Fog Minimap Bezel */}
        <div className="flex flex-col items-end gap-1.5">
          {vhsFxMode !== 'off' && (
            <div className="ink-panel flex items-center gap-1.5 px-2 py-0.5 font-mono-num text-[10px] font-bold leading-tight text-[#EFE6F9]">
              <span className="text-[#C084FC]">{tapeCode}</span>
              <span className="text-white/30">·</span>
              <span className="text-[#FAF4EA]">{formatVhsTimecode(hud.songTime)}</span>
              <span className="hidden text-white/30 sm:inline">·</span>
              <span className="hidden text-[#B8AAD0] sm:inline">{channelLabel}</span>
            </div>
          )}
          <div className="gothic-minimap-bezel h-[82px] w-[82px] overflow-hidden p-1">
            <svg
              viewBox={`${-mapExtent} ${-mapExtent} ${mapExtent * 2} ${mapExtent * 2}`}
              className="h-full w-full rounded-full bg-[#060509]"
            >
              {/* Subtle bronze astrolabe compass ticks */}
              <circle
                cx="0"
                cy="0"
                r={mapExtent * 0.94}
                fill="none"
                stroke="rgba(196, 154, 108, 0.25)"
                strokeWidth="0.9"
                strokeDasharray="1.8 3.2"
              />
              {boundaryPolyline ? (
                <polygon
                  points={boundaryPolyline}
                  fill="#08070E"
                  stroke="#4B3E31"
                  strokeWidth="1.5"
                />
              ) : (
                <circle
                  cx="0"
                  cy="0"
                  r={hud.minimap.arenaRadius}
                  fill="#08070E"
                  stroke="#4B3E31"
                  strokeWidth="1.5"
                />
              )}

              {hud.minimap.exploredCells.map((cell, idx) => (
                <rect
                  key={`fg_${idx}`}
                  x={cell.x - 1.75}
                  y={cell.y - 1.75}
                  width="3.5"
                  height="3.5"
                  rx="0.4"
                  fill={cell.visible ? 'rgba(154, 126, 98, 0.72)' : 'rgba(84, 68, 54, 0.52)'}
                />
              ))}

              {hud.minimap.rivers?.map((poly, idx) => (
                <polygon
                  key={`rv_${idx}`}
                  points={poly.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}
                  fill="#0B1B36"
                  stroke="#1E3A5F"
                  strokeWidth="0.6"
                />
              ))}

              {hud.minimap.bridges?.map((poly, idx) => (
                <polygon
                  key={`br_${idx}`}
                  points={poly.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}
                  fill="#57536E"
                  stroke="#A59EC4"
                  strokeWidth="0.5"
                />
              ))}

              {hud.minimap.obstacles?.map((ob, idx) =>
                ob.radius ? (
                  <circle
                    key={`ob_${idx}`}
                    cx={ob.x}
                    cy={ob.y}
                    r={ob.radius}
                    fill={ob.role === 'pit' ? '#071426' : '#1E2433'}
                    stroke="#475569"
                    strokeWidth="0.45"
                  />
                ) : (
                  <rect
                    key={`ob_${idx}`}
                    x={ob.x - ob.halfW}
                    y={ob.y - ob.halfH}
                    width={ob.halfW * 2}
                    height={ob.halfH * 2}
                    transform={
                      ob.angleRad
                        ? `rotate(${((ob.angleRad * 180) / Math.PI).toFixed(1)} ${ob.x} ${ob.y})`
                        : undefined
                    }
                    fill={
                      ob.role === 'pit'
                        ? '#09182D'
                        : ob.role === 'desk'
                          ? '#4D3A2D'
                          : ob.role === 'stretcher'
                            ? '#475569'
                            : '#262F42'
                    }
                    stroke={ob.role === 'pit' ? '#38BDF8' : '#0A0D14'}
                    strokeWidth="0.45"
                  />
                ),
              )}

              <circle
                cx={hud.minimap.playerX}
                cy={hud.minimap.playerY}
                r={hud.minimap.visionRadius}
                fill="none"
                stroke="rgba(192, 132, 252, 0.55)"
                strokeWidth="0.9"
                strokeDasharray="2 1.5"
              />

              {hud.minimap.shrines.map((s, idx) => (
                <rect
                  key={`sh_${idx}`}
                  x={s.x - 1.9}
                  y={s.y - 1.9}
                  width="3.8"
                  height="3.8"
                  transform={`rotate(45 ${s.x} ${s.y})`}
                  fill={s.activated ? '#4ADE80' : '#C084FC'}
                />
              ))}

              {hud.minimap.chests.map((c, idx) => (
                <rect
                  key={`ch_${idx}`}
                  x={c.x - 1.8}
                  y={c.y - 1.8}
                  width="3.6"
                  height="3.6"
                  fill="#FBBF24"
                />
              ))}

              {hud.minimap.extractionPortal && (
                <g>
                  <circle
                    cx={hud.minimap.extractionPortal.x}
                    cy={hud.minimap.extractionPortal.y}
                    r="4.2"
                    fill="rgba(245, 158, 11, 0.24)"
                    stroke="#FBBF24"
                    strokeWidth="1.2"
                  />
                  <rect
                    x={hud.minimap.extractionPortal.x - 2.1}
                    y={hud.minimap.extractionPortal.y - 2.1}
                    width="4.2"
                    height="4.2"
                    transform={`rotate(45 ${hud.minimap.extractionPortal.x} ${hud.minimap.extractionPortal.y})`}
                    fill="#FDE68A"
                    stroke="#A855F7"
                    strokeWidth="0.9"
                  />
                </g>
              )}

              {hud.minimap.enemies.map((e, idx) => (
                <circle
                  key={`en_${idx}`}
                  cx={e.x}
                  cy={e.y}
                  r={e.isBoss ? 2.7 : 1.15}
                  fill={e.isBoss ? '#FF4D94' : '#EF4444'}
                />
              ))}

              <circle
                cx={hud.minimap.playerX}
                cy={hud.minimap.playerY}
                r="2.3"
                fill="#E9D5FF"
                stroke="#050408"
                strokeWidth="0.9"
              />
            </svg>
          </div>
        </div>
      </div>

      {/* CENTERED INKED TRACK TIMELINE & 50%-NOTCH BOSS BAR */}
      <div className="mx-auto w-full max-w-md px-2.5 sm:px-4">
        <div className="ink-panel px-3 py-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-glitch text-xs text-[#FAF4EA]">
              {track.displayName}
              {hud.loopNumber > 1 ? ` · Encore ${hud.loopNumber}` : ''}
            </span>
            <span className="font-mono-num text-[10px] font-bold text-[#D6CEEA]">
              {hud.bossLockActive
                ? 'Boss Lock'
                : `${formatClock(hud.songTime)} / ${formatClock(hud.songDuration)}`}{' '}
              · {hud.kills} K
            </span>
          </div>
          <div className="mt-1 h-2 w-full overflow-hidden border border-[#09090D] bg-[#07060C]">
            <div
              className="h-full bg-gradient-to-r from-[#8B5CF6] via-[#C084FC] to-[#38BDF8]"
              style={{ width: `${Math.round(hud.songProgress * 100)}%` }}
            />
          </div>
        </div>
        {hud.activeBoss && (
          <div
            className="ink-panel mt-1.5 px-3 py-1.5"
            style={{ boxShadow: '4px 4px 0 #09090D, 0 0 22px rgba(225, 29, 72, 0.3)' }}
          >
            <div className="mb-1 flex justify-between text-[11px] font-bold text-[#FDA4AF]">
              <span className="font-glitch text-xs">{hud.activeBoss.name}</span>
              <span className="font-mono-num">
                {hud.activeBoss.hp}/{hud.activeBoss.maxHp}
              </span>
            </div>
            <div className="relative h-2.5 w-full overflow-hidden border border-[#09090D] bg-[#10060B]">
              <div
                className="h-full bg-gradient-to-r from-[#881337] via-[#E11D48] to-[#FF4D94]"
                style={{
                  width: `${Math.max(0, Math.min(100, (hud.activeBoss.hp / Math.max(1, hud.activeBoss.maxHp)) * 100))}%`,
                }}
              />
              <div className="pointer-events-none absolute bottom-0 left-1/2 top-0 w-[2px] bg-[#FEF08A]/90" />
            </div>
          </div>
        )}
        {/* STACKED EVENT BANNER & RISK SHRINE OMEN BELOW TRACK TIMELINE & BOSS BAR (ZERO OVERLAP) */}
        {(hud.bannerText || hud.nearbyShrineOmen) && (
          <div className="pointer-events-none mt-1.5 flex flex-col items-center gap-1.5">
            {hud.bannerText && (
              <div className="w-[94%] max-w-sm text-center">
                <div
                  className="stone-panel inline-block px-4 py-1.5"
                  style={{ boxShadow: '0 0 28px rgba(139, 92, 246, 0.3), 0 12px 28px rgba(0,0,0,0.78)' }}
                >
                  <p className="font-glitch text-xs text-[#F5ECFF]">{hud.bannerText}</p>
                </div>
              </div>
            )}

            {hud.nearbyShrineOmen && (
              <div className="w-[94%] max-w-sm">
                <div className="gothic-shrine-omen px-3.5 py-2.5 text-left">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-glitch text-xs font-bold tracking-wide text-[#FDE68A]">
                      {hud.nearbyShrineOmen.title}
                    </span>
                    <span className="font-mono-num text-[10px] font-extrabold text-[#FDA4AF]">
                      {hud.nearbyShrineOmen.inInnerRing
                        ? `${(hud.nearbyShrineOmen.charge * hud.nearbyShrineOmen.chargeDuration).toFixed(1)}s / ${hud.nearbyShrineOmen.chargeDuration.toFixed(1)}s`
                        : 'APPROACH'}
                    </span>
                  </div>
                  <div className="mt-1 space-y-0.5 text-[11px] leading-snug">
                    <div className="text-[#FDA4AF]">
                      <strong className="font-display text-[#FB7185]">CURSE:</strong>{' '}
                      {hud.nearbyShrineOmen.curseSummary}
                    </div>
                    <div className="text-[#BBF7D0]">
                      <strong className="font-display text-[#FDE68A]">REWARD:</strong>{' '}
                      {hud.nearbyShrineOmen.rewardSummary}
                    </div>
                  </div>
                  <div className="mt-2">
                    <div className="mb-1 flex items-center justify-between font-mono-num text-[9px] text-[#E5D7F8]">
                      <span>
                        {hud.nearbyShrineOmen.inInnerRing
                          ? 'Channeling Blood Rite — Hold position inside sigil'
                          : 'Step inside the crimson circle & hold 2.5s to ignite'}
                      </span>
                      <span className="font-bold text-[#FDE68A]">
                        {Math.round(hud.nearbyShrineOmen.charge * 100)}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#14070D]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#E11D48] via-[#C084FC] to-[#FDE68A] transition-all duration-75"
                        style={{ width: `${Math.round(hud.nearbyShrineOmen.charge * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
        {hud.isTrainingRun && hud.trainingPromptTitle && hud.trainingPromptBody && (
          <div className="pointer-events-none mt-2 flex justify-center px-2">
            <div
              className="relative flex w-full max-w-[430px] items-stretch gap-2 border-[3px] border-[#09090D] bg-[#161024] p-1.5 text-left"
              style={{
                boxShadow: '5px 5px 0 #09090D, 0 0 24px rgba(179, 71, 255, 0.34)',
                backgroundImage:
                  'radial-gradient(rgba(179, 71, 255, 0.16) 1px, transparent 1px)',
                backgroundSize: '6px 6px',
              }}
              role="status"
              aria-live="polite"
            >
              {/* Left Hand-Inked Comic Art Panel Cell */}
              <div className="relative w-[108px] shrink-0 overflow-hidden border-[2.5px] border-[#09090D] bg-[#0A0812] sm:w-[126px]">
                <img
                  src={TRAINING_COMIC_PANELS[hud.trainingStepId ?? 'move']}
                  alt={hud.trainingPromptTitle}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-center contrast-110"
                />
                {/* Ink halftone corner shadow & Lilbot narrator tag */}
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    boxShadow: 'inset 0 0 0 1px rgba(246, 239, 224, 0.16), inset 0 -18px 18px rgba(9, 9, 13, 0.72)',
                  }}
                  aria-hidden="true"
                />
                <div className="absolute bottom-1 left-1 border-[1.5px] border-[#09090D] bg-[#22E5FF] px-1 py-[1px] font-display text-[8px] font-black uppercase tracking-wider text-[#09090D] shadow-[2px_2px_0_#09090D]">
                  LILBOT
                </div>
              </div>

              {/* Right Graphic-Novel Narrator Caption + Inked Speech Balloon */}
              <div className="relative flex min-w-0 flex-1 flex-col justify-between gap-1.5 py-0.5 pr-0.5">
                {/* Yellow Comic Narrator Caption Box */}
                <div className="inline-flex w-fit max-w-full -rotate-[0.8deg] items-center border-[2px] border-[#09090D] bg-[#FDE047] px-2 py-0.5 shadow-[2.5px_2.5px_0_#09090D]">
                  <span className="truncate font-display text-[10px] font-black uppercase tracking-wider text-[#09090D] sm:text-[11px]">
                    {hud.trainingPromptTitle}
                  </span>
                </div>

                {/* Warm Aged-Newsprint Speech Balloon with Real Curved Comic Tail */}
                <div className="relative rounded-md border-[2px] border-[#09090D] bg-[#F5EEDB] px-2.5 py-1.5 shadow-[3px_3px_0_#09090D]">
                  {/* Hand-inked curved comic tail pointing left toward Lilbot */}
                  <svg
                    viewBox="0 0 14 14"
                    className="pointer-events-none absolute -left-[12px] top-2.5 h-3.5 w-3.5"
                    aria-hidden="true"
                  >
                    <path
                      d="M14 2 L1 7 L14 12 Z"
                      fill="#F5EEDB"
                      stroke="#09090D"
                      strokeWidth="2.4"
                      strokeLinejoin="round"
                    />
                    <rect x="11.5" y="2.8" width="3" height="8.4" fill="#F5EEDB" />
                  </svg>
                  <p className="text-[11px] font-extrabold leading-snug text-[#0F0C18] sm:text-[11.5px]">
                    {hud.trainingPromptBody}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Thumbstick is rendered via GPU-composited zero-render layer in App.tsx */}

      {/* BOTTOM CRAWLER BAR */}
      <div className="pb-safe fixed bottom-0 left-0 right-0 flex items-end justify-between gap-2 px-2.5 pb-2.5 pt-1 sm:px-5 sm:pb-4">
        <div className="ink-panel w-36 px-3 py-2 sm:w-64">
          <div className="mb-1 flex items-center justify-between font-mono-num text-[10px]">
            <span className="font-bold text-[#FAF4EA]">
              LV {hud.level} · {hud.activeSkills.length}/{hud.maxSkills} SKILLS
            </span>
            <span className="hidden text-[#B8AAD0] sm:inline">
              {hud.xp}/{hud.xpToNext} XP
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden border border-[#09090D] bg-[#07060C]">
            <div
              className="h-full bg-gradient-to-r from-[#8B5CF6] via-[#C084FC] to-[#38BDF8]"
              style={{ width: `${xpPct}%` }}
            />
          </div>
        </div>

        <div className="pointer-events-auto flex items-end gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenPause}
            aria-label="Pause"
            className="gothic-medallion-btn flex h-12 w-12 items-center justify-center text-[#F3EFFF] cursor-pointer"
          >
            <GothicEmblem kind="pause" size={22} />
          </button>

          <button
            type="button"
            onClick={onOpenTotals}
            aria-label="Character Sheet & Active Effects"
            className="gothic-medallion-btn flex h-12 w-12 items-center justify-center text-[#C084FC] cursor-pointer"
          >
            <GothicEmblem kind="crest" size={30} />
          </button>

          <button
            type="button"
            onClick={onOpenBackpack}
            aria-label="Glitch-Satchel"
            className="gothic-medallion-btn relative flex h-12 w-12 items-center justify-center text-[#F59E0B] cursor-pointer"
          >
            <GothicEmblem kind="satchel" size={30} />
            {hud.unextractedCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#F59E0B] px-1 font-mono-num text-[10px] font-extrabold text-[#050408] shadow-[0_0_10px_rgba(245,158,11,0.55)]">
                {hud.unextractedCount}
              </span>
            )}
          </button>

          <div className="relative flex items-center justify-center">
            {/* Diegetic Beat-Ring Pulse around Active Boost (brightens smoothly during ±0.14s On-Beat +25% window) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-1.5 rounded-full transition-colors duration-75 will-change-transform"
              style={{
                transform: `scale(${beatRingScale.toFixed(3)})`,
                opacity: Number(beatRingOpacity.toFixed(3)),
                border:
                  onBeatWindow && canCastBoost
                    ? '2px solid rgba(254, 240, 138, 0.95)'
                    : `1.5px solid ${boostMeta.color}${canCastBoost ? 'CC' : '55'}`,
                boxShadow:
                  onBeatWindow && canCastBoost
                    ? `0 0 18px rgba(254, 240, 138, 0.72), 0 0 28px ${boostMeta.color}88`
                    : canCastBoost
                      ? `0 0 ${Math.round(8 + beatPulse * 10)}px ${boostMeta.color}66`
                      : 'none',
              }}
            />
            {onBeatWindow && canCastBoost && (
              <span
                aria-hidden="true"
                className="vhs-osd-font pointer-events-none absolute -top-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-[#090712]/90 px-1 py-0.5 text-[8px] font-extrabold text-[#FEF08A] shadow-[0_0_10px_rgba(254,240,138,0.45)]"
              >
                BEAT +25%
              </span>
            )}
            <button
              type="button"
              onClick={onTriggerBoost}
              disabled={!canCastBoost}
              className="relative flex h-[74px] w-[74px] flex-col items-center justify-center overflow-hidden rounded-full transition-transform active:scale-95 disabled:opacity-75 cursor-pointer"
              style={{
                background: canCastBoost
                  ? `radial-gradient(circle at 38% 32%, ${boostMeta.color}66, #131020 76%)`
                  : 'radial-gradient(circle, #141122 0%, #0B0914 82%)',
                boxShadow: canCastBoost
                  ? onBeatWindow
                    ? `0 0 30px rgba(254, 240, 138, 0.48), 0 0 26px ${boostMeta.color}66, inset 0 0 16px rgba(254, 240, 138, 0.34)`
                    : `0 0 26px ${boostMeta.color}55, inset 0 0 14px ${boostMeta.color}38`
                  : '0 8px 20px rgba(0,0,0,0.65), inset 0 0 12px rgba(255,255,255,0.06)',
              }}
            >
              <ActiveBoostIcon
                kind={boostMeta.kind}
                size={46}
                active={canCastBoost}
                dimmed={!canCastBoost}
              />
              <span className="mt-0.5 font-mono-num text-[10px] font-extrabold text-white drop-shadow">
                {hud.boostCooldown > 0.05
                  ? `${hud.boostCooldown.toFixed(1)}s`
                  : `${hud.boostMpCost} MP`}
              </span>

              {hud.boostCooldown > 0.05 && (
                <div
                  className="pointer-events-none absolute bottom-0 left-0 right-0 bg-[#050408]/75"
                  style={{ height: `${cdPct}%` }}
                />
              )}

              {canCastBoost && (
                <Zap
                  className={`pointer-events-none absolute right-1.5 top-1.5 h-3.5 w-3.5 transition-transform duration-75 ${
                    onBeatWindow ? 'scale-115 text-[#FEF08A]' : 'text-[#FEF08A]/85'
                  }`}
                />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
