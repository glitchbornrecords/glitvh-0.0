import React, { useState } from 'react';
import { RotateCcw, SlidersHorizontal, Volume2 } from 'lucide-react';
import {
  PlayerProfile,
  ThumbstickSize,
  getResolvedThumbstickMetrics,
} from '../data/types';

export type ThumbstickMode = 'dynamic' | 'fixed';

const THUMBSTICK_MODE_KEY = 'crypt_extractor_thumbstick_mode_v1';

const THUMBSTICK_SIZE_OPTIONS: Array<{ id: ThumbstickSize; label: string }> = [
  { id: 'standard', label: 'Standard' },
  { id: 'large', label: 'Large' },
  { id: 'xlarge', label: 'Extra Large' },
];

const THUMBSTICK_MODE_OPTIONS: Array<{ id: ThumbstickMode; label: string; hint: string }> = [
  { id: 'dynamic', label: 'Dynamic Follow', hint: 'Glides with thumb' },
  { id: 'fixed', label: 'Fixed Anchor', hint: 'Locks at touch point' },
];

function readStoredThumbstickMode(): ThumbstickMode {
  try {
    const raw = window.localStorage.getItem(THUMBSTICK_MODE_KEY);
    return raw === 'fixed' ? 'fixed' : 'dynamic';
  } catch {
    return 'dynamic';
  }
}

export interface SettingsPanelProps {
  profile: PlayerProfile;
  onChangeSettings: (patch: Partial<PlayerProfile>) => void;
  /** Optional 2-tap save reset handler (shown in Sanctuary Options, omitted during mid-run Pause) */
  onResetProfile?: () => void;
  /** Called right after a confirmed save reset (e.g. to close the modal) */
  onAfterReset?: () => void;
  /** Optional footer slot (e.g. "Back to Pause Menu" button in PauseModal) */
  footer?: React.ReactNode;
}

/**
 * UNIFIED OPTIONS & SETTINGS PANEL
 * Shared between Sanctuary Options (`Camp25DView`) and In-Run Pause (`PauseModal`):
 * - Master, Music, and SFX volume sliders
 * - Combat feedback toggles (Floating Damage Numbers, Camera Shake)
 * - Unified Thumbstick Size (Standard / Large / Extra Large), Mode, Fine Scale & Live Preview
 * - Optional 2-tap Level-1 Progress Reset
 */
export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  profile,
  onChangeSettings,
  onResetProfile,
  onAfterReset,
  footer,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [thumbstickMode, setThumbstickMode] = useState<ThumbstickMode>(() =>
    readStoredThumbstickMode(),
  );

  const masterVolume = profile.masterVolume ?? 0.85;
  const musicVolume = profile.musicVolume ?? 0.78;
  const sfxVolume = profile.sfxVolume ?? 0.65;
  const thumbstickSize: ThumbstickSize = profile.thumbstickSize ?? 'large';
  const thumbstickScale = profile.thumbstickScale ?? 1.0;

  const resolvedMetrics = getResolvedThumbstickMetrics(thumbstickSize, thumbstickScale);
  const scalePct = Math.round(resolvedMetrics.scale * 100);
  const activeModeMeta =
    THUMBSTICK_MODE_OPTIONS.find((m) => m.id === thumbstickMode) ?? THUMBSTICK_MODE_OPTIONS[0];

  const handleThumbstickModeChange = (nextMode: ThumbstickMode) => {
    setThumbstickMode(nextMode);
    try {
      window.localStorage.setItem(THUMBSTICK_MODE_KEY, nextMode);
    } catch {
      // Ignore storage quota / private-browsing errors
    }
  };

  return (
    <div className="max-h-[72dvh] space-y-3.5 overflow-y-auto pr-1 text-xs">
      {/* AUDIO MIX: MASTER / MUSIC / SFX */}
      <div className="space-y-2.5">
        <label className="flex flex-col gap-1.5">
          <span className="flex items-center justify-between text-[#E9D5FF]">
            <span className="flex items-center gap-1.5 font-semibold">
              <Volume2 className="h-3.5 w-3.5 text-[#C084FC]" /> Master Volume
            </span>
            <span className="font-mono-num font-bold text-[#F3E8FF]">
              {Math.round(masterVolume * 100)}%
            </span>
          </span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={masterVolume}
            onChange={(e) => onChangeSettings({ masterVolume: Number(e.target.value) })}
            aria-label="Master Volume"
            className="accent-[#A855F7]"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="flex items-center justify-between text-[#D6CEEA]">
            <span>Music Volume</span>
            <span className="font-mono-num">{Math.round(musicVolume * 100)}%</span>
          </span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={musicVolume}
            onChange={(e) => onChangeSettings({ musicVolume: Number(e.target.value) })}
            aria-label="Music Volume"
            className="accent-[#A855F7]"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="flex items-center justify-between text-[#D6CEEA]">
            <span>SFX Volume</span>
            <span className="font-mono-num">{Math.round(sfxVolume * 100)}%</span>
          </span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={sfxVolume}
            onChange={(e) => onChangeSettings({ sfxVolume: Number(e.target.value) })}
            aria-label="SFX Volume"
            className="accent-[#C084FC]"
          />
        </label>
      </div>

      {/* COMBAT FEEDBACK TOGGLES */}
      <div className="space-y-2 border-t border-white/[0.06] pt-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[#D6CEEA]">Floating Damage Numbers</span>
          <button
            type="button"
            onClick={() => onChangeSettings({ showDamageNumbers: !profile.showDamageNumbers })}
            className="stone-button min-h-[40px] min-w-[64px] px-4 text-xs font-bold text-[#F3EFFF] cursor-pointer"
          >
            {profile.showDamageNumbers ? 'On' : 'Off'}
          </button>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-[#D6CEEA]">Camera Shake</span>
          <button
            type="button"
            onClick={() => onChangeSettings({ screenShake: !profile.screenShake })}
            className="stone-button min-h-[40px] min-w-[64px] px-4 text-xs font-bold text-[#F3EFFF] cursor-pointer"
          >
            {profile.screenShake ? 'On' : 'Off'}
          </button>
        </div>
      </div>

      {/* THUMBSTICK SIZE, MODE, FINE SCALE & LIVE PREVIEW */}
      <div className="space-y-2.5 border-t border-white/[0.06] pt-2.5">
        <div className="flex items-center justify-between text-[#D6CEEA]">
          <span className="flex items-center gap-1.5 font-semibold">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#C084FC]" /> Thumbstick Size
          </span>
          <span className="font-mono-num text-[11px] font-semibold text-[#C084FC]">
            {resolvedMetrics.label} · {resolvedMetrics.outerSize}px
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {THUMBSTICK_SIZE_OPTIONS.map((opt) => {
            const active = thumbstickSize === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeSettings({ thumbstickSize: opt.id })}
                className={`min-h-[40px] px-1.5 text-[11px] font-bold cursor-pointer ${
                  active ? 'stone-button-primary text-white' : 'stone-button text-[#D6CEEA]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[#D6CEEA]">
            <span>Thumbstick Mode</span>
            <span className="text-[11px] text-[#B4A2CE]">{activeModeMeta.hint}</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {THUMBSTICK_MODE_OPTIONS.map((opt) => {
              const active = thumbstickMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleThumbstickModeChange(opt.id)}
                  className={`min-h-[38px] px-2 text-[11px] font-bold cursor-pointer ${
                    active ? 'stone-button-primary text-white' : 'stone-button text-[#D6CEEA]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <label className="flex flex-col gap-1">
          <span className="flex items-center justify-between text-[#D6CEEA]">
            <span>Fine Size Scale</span>
            <span className="font-mono-num text-[#C084FC]">{scalePct}%</span>
          </span>
          <input
            type="range"
            min="0.85"
            max="1.6"
            step="0.05"
            value={thumbstickScale}
            onChange={(e) => onChangeSettings({ thumbstickScale: Number(e.target.value) })}
            aria-label="Thumbstick Fine Size Scale"
            className="accent-[#A855F7]"
          />
        </label>

        <div className="flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-[#0B0914]/85 py-2.5">
          <div
            className="relative flex items-center justify-center rounded-full transition-all duration-150"
            style={{
              width: Math.round(resolvedMetrics.outerSize * 0.42),
              height: Math.round(resolvedMetrics.outerSize * 0.42),
              background:
                'radial-gradient(circle, rgba(192, 132, 252, 0.24) 0%, rgba(124, 58, 237, 0.14) 52%, rgba(16, 12, 28, 0.4) 76%, transparent 100%)',
              boxShadow: 'inset 0 0 16px rgba(192, 132, 252, 0.28)',
            }}
          >
            <div
              className="rounded-full transition-all duration-150"
              style={{
                width: Math.round(resolvedMetrics.knobSize * 0.42),
                height: Math.round(resolvedMetrics.knobSize * 0.42),
                background:
                  'radial-gradient(circle at 36% 32%, rgba(250, 245, 255, 0.96) 0%, rgba(216, 180, 254, 0.88) 46%, rgba(147, 51, 234, 0.62) 100%)',
                boxShadow: '0 0 14px rgba(192, 132, 252, 0.65)',
              }}
            />
          </div>
          <span className="font-mono-num text-[10px] text-[#A99EC4]">
            {resolvedMetrics.label} ({resolvedMetrics.outerSize}px) · {activeModeMeta.label}
          </span>
        </div>
      </div>

      {/* OPTIONAL 2-TAP FRESH LEVEL-1 PLAYTHROUGH RESET */}
      {onResetProfile && (
        <div className="border-t border-white/[0.06] pt-3">
          <button
            type="button"
            onClick={() => {
              if (!confirmReset) {
                setConfirmReset(true);
              } else {
                onResetProfile();
                setConfirmReset(false);
                onAfterReset?.();
              }
            }}
            className={`flex min-h-[44px] w-full items-center justify-center gap-2 text-xs font-bold cursor-pointer ${
              confirmReset ? 'stone-button-crimson text-white' : 'stone-button text-[#FDA4AF]'
            }`}
          >
            <RotateCcw className="h-4 w-4" />
            <span>
              {confirmReset
                ? 'Tap Again to Wipe Save to Level 1'
                : 'Reset Progress to Level 1'}
            </span>
          </button>
        </div>
      )}

      {footer}
    </div>
  );
};
