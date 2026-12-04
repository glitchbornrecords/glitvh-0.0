import React, { useState } from 'react';
import {
  Bot,
  Check,
  Copy,
  Download,
  RotateCcw,
  SlidersHorizontal,
  Terminal,
  Tv,
  Upload,
  Volume2,
} from 'lucide-react';
import { RELEASE_FLAGS } from '../config/releaseFlags';
import {
  PlayerProfile,
  ThumbstickSize,
  getResolvedThumbstickMetrics,
} from '../data/types';
import { Services } from '../services/ServiceProviders';

export type ThumbstickMode = 'fixed' | 'dynamic';
export type VhsFxMode = 'full' | 'reduced' | 'off';

const THUMBSTICK_MODE_KEY = 'crypt_extractor_thumbstick_mode_v1';

const THUMBSTICK_SIZE_OPTIONS: Array<{ id: ThumbstickSize; label: string }> = [
  { id: 'standard', label: 'Standard' },
  { id: 'large', label: 'Large' },
  { id: 'xlarge', label: 'Extra Large' },
];

const THUMBSTICK_MODE_OPTIONS: Array<{ id: ThumbstickMode; label: string; hint: string }> = [
  { id: 'fixed', label: 'Tap-Anchor (Stationary)', hint: 'Locks at tap point' },
  { id: 'dynamic', label: 'Dynamic Follow', hint: 'Glides with thumb' },
];

const VHS_FX_OPTIONS: Array<{ id: VhsFxMode; label: string; hint: string }> = [
  { id: 'full', label: 'Full', hint: 'Scanlines, RGB split & bursts' },
  { id: 'reduced', label: 'Reduced', hint: 'Subtle scanlines only' },
  { id: 'off', label: 'Off', hint: 'Clean display, no VHS FX' },
];

function readStoredThumbstickMode(): ThumbstickMode {
  try {
    const raw = window.localStorage.getItem(THUMBSTICK_MODE_KEY);
    return raw === 'dynamic' ? 'dynamic' : 'fixed';
  } catch {
    return 'fixed';
  }
}

export interface SettingsPanelProps {
  profile: PlayerProfile;
  onChangeSettings: (patch: Partial<PlayerProfile>) => void;
  /** Optional 2-tap save reset handler (shown in Sanctuary Options, omitted during mid-run Pause) */
  onResetProfile?: () => void;
  /** Called right after a confirmed save reset (e.g. to close the modal) */
  onAfterReset?: () => void;
  /** Optional 1-tap handler to replay Lilbot's Sanctuary wake-up dialogue */
  onReplayTutorial?: () => void;
  /** Optional footer slot (e.g. "Back to Pause Menu" button in PauseModal) */
  footer?: React.ReactNode;
}

/**
 * UNIFIED OPTIONS & SETTINGS PANEL
 * Shared between Sanctuary Options (`Camp25DView`) and In-Run Pause (`PauseModal`):
 * - Master, Music, and SFX volume sliders
 * - Display / Broadcast FX (VHS Broadcast FX 3-way selector, Floating Damage Numbers, Camera Shake)
 * - Unified Thumbstick Size (Standard / Large / Extra Large), Mode, Fine Scale & Live Preview
 * - Optional 2-tap Level-1 Progress Reset
 */
export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  profile,
  onChangeSettings,
  onResetProfile,
  onAfterReset,
  onReplayTutorial,
  footer,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [localThumbstickMode, setLocalThumbstickMode] = useState<ThumbstickMode>(
    () => profile.thumbstickMode ?? readStoredThumbstickMode(),
  );
  const [diagCopied, setDiagCopied] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null,
  );
  const [showImportBox, setShowImportBox] = useState(false);
  const [importJsonText, setImportJsonText] = useState('');

  const handleCopyDiagnosticLog = async () => {
    const report = Services.telemetry.getDiagnosticReport();
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(report);
      } else {
        const ta = document.createElement('textarea');
        ta.value = report;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setDiagCopied(true);
      window.setTimeout(() => setDiagCopied(false), 2200);
    } catch {
      setSaveFeedback({ kind: 'err', text: 'Clipboard unavailable in this browser context.' });
    }
  };

  const handleExportSave = async () => {
    const raw = Services.save.exportSaveJson?.();
    if (!raw) {
      setSaveFeedback({ kind: 'err', text: 'No local save found to export yet.' });
      return;
    }
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(raw);
        copied = true;
      }
    } catch {
      copied = false;
    }
    try {
      const blob = new Blob([raw], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `glitchborn_save_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setSaveFeedback({
        kind: 'ok',
        text: copied
          ? 'Save JSON copied to clipboard & downloaded!'
          : 'Save JSON downloaded!',
      });
    } catch {
      setSaveFeedback(
        copied
          ? { kind: 'ok', text: 'Save JSON copied to clipboard!' }
          : { kind: 'err', text: 'Unable to export save in this environment.' },
      );
    }
  };

  const handleImportSave = () => {
    const trimmed = importJsonText.trim();
    if (!trimmed) {
      setSaveFeedback({ kind: 'err', text: 'Paste a valid save JSON backup first.' });
      return;
    }
    const result = Services.save.importSaveJson?.(trimmed);
    if (!result) {
      setSaveFeedback({ kind: 'err', text: 'Save import is unavailable.' });
      return;
    }
    if (!result.ok) {
      setSaveFeedback({ kind: 'err', text: result.error });
      return;
    }
    onChangeSettings(result.profile);
    setImportJsonText('');
    setShowImportBox(false);
    setSaveFeedback({ kind: 'ok', text: 'Save backup imported & verified!' });
  };

  const masterVolume = profile.masterVolume ?? 0.85;
  const musicVolume = profile.musicVolume ?? 0.78;
  const sfxVolume = profile.sfxVolume ?? 0.65;
  const thumbstickSize: ThumbstickSize = profile.thumbstickSize ?? 'large';
  const thumbstickScale = profile.thumbstickScale ?? 1.0;
  const thumbstickMode: ThumbstickMode = profile.thumbstickMode ?? localThumbstickMode;
  const vhsFxMode: VhsFxMode = profile.vhsFxMode ?? 'full';

  const resolvedMetrics = getResolvedThumbstickMetrics(thumbstickSize, thumbstickScale);
  const scalePct = Math.round(resolvedMetrics.scale * 100);
  const activeModeMeta =
    THUMBSTICK_MODE_OPTIONS.find((m) => m.id === thumbstickMode) ?? THUMBSTICK_MODE_OPTIONS[0];
  const activeVhsMeta =
    VHS_FX_OPTIONS.find((m) => m.id === vhsFxMode) ?? VHS_FX_OPTIONS[0];

  const handleThumbstickModeChange = (nextMode: ThumbstickMode) => {
    setLocalThumbstickMode(nextMode);
    try {
      window.localStorage.setItem(THUMBSTICK_MODE_KEY, nextMode);
    } catch {
      // Ignore storage quota / private-browsing errors
    }
    onChangeSettings({ thumbstickMode: nextMode });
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

      {/* DISPLAY / BROADCAST & COMBAT FEEDBACK */}
      <div className="space-y-2.5 border-t border-white/[0.06] pt-2.5">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[#D6CEEA]">
            <span className="flex items-center gap-1.5 font-semibold">
              <Tv className="h-3.5 w-3.5 text-[#C084FC]" /> VHS Broadcast FX
            </span>
            <span className="text-[11px] text-[#B4A2CE]">{activeVhsMeta.hint}</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {VHS_FX_OPTIONS.map((opt) => {
              const active = vhsFxMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeSettings({ vhsFxMode: opt.id })}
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

      {/* OPTIONAL REPLAY TUTORIAL & 2-TAP FRESH LEVEL-1 PLAYTHROUGH RESET */}
      {(onReplayTutorial || onResetProfile) && (
        <div className="space-y-2 border-t border-white/[0.06] pt-3">
          {onReplayTutorial && (
            <button
              type="button"
              onClick={onReplayTutorial}
              className="stone-button flex min-h-[40px] w-full items-center justify-center gap-2 text-xs font-bold text-[#D8B4FE] cursor-pointer"
            >
              <Bot className="h-4 w-4 text-[#C084FC]" />
              <span>Replay Lilbot Wake-Up</span>
            </button>
          )}
          {onResetProfile && (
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
          )}
        </div>
      )}

      {/* PLAYTEST DIAGNOSTICS & SAVE TOOLS */}
      <div className="space-y-2 border-t border-white/[0.06] pt-3">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <span className="flex items-center gap-1.5 font-semibold text-[#D6CEEA]">
            <Terminal className="h-3.5 w-3.5 text-[#C084FC]" />
            Playtest Diagnostics &amp; Save Tools
          </span>
          {!RELEASE_FLAGS.PAYWALL_ENFORCEMENT_ENABLED ? (
            <span className="rounded-full border border-[#4ADE80]/35 bg-[#0F241A]/90 px-2 py-0.5 font-mono-num text-[9px] font-extrabold tracking-wide text-[#4ADE80]">
              OPEN PLAYTEST MODE — ALL PAYWALLS UNLOCKED
            </span>
          ) : (
            <span className="rounded-full border border-[#C084FC]/35 bg-[#191128]/90 px-2 py-0.5 font-mono-num text-[9px] font-extrabold tracking-wide text-[#D8B4FE]">
              LIVE RELEASE MODE
            </span>
          )}
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={handleCopyDiagnosticLog}
            className="stone-button flex min-h-[38px] items-center justify-center gap-1 px-2 text-[10px] font-bold text-[#E9D5FF] cursor-pointer"
          >
            {diagCopied ? (
              <>
                <Check className="h-3.5 w-3.5 shrink-0 text-[#4ADE80]" />
                <span className="text-[#4ADE80]">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 shrink-0 text-[#C084FC]" />
                <span className="truncate">Copy Diagnostic Log</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleExportSave}
            className="stone-button flex min-h-[38px] items-center justify-center gap-1 px-2 text-[10px] font-bold text-[#FDE68A] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />
            <span className="truncate">Export Save</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowImportBox((prev) => !prev);
              setSaveFeedback(null);
            }}
            className={`flex min-h-[38px] items-center justify-center gap-1 px-2 text-[10px] font-bold cursor-pointer ${
              showImportBox ? 'stone-button-primary text-white' : 'stone-button text-[#38BDF8]'
            }`}
          >
            <Upload className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Import Save</span>
          </button>
        </div>

        {showImportBox && (
          <div className="space-y-1.5 rounded-xl border border-white/10 bg-[#090712]/90 p-2">
            <textarea
              value={importJsonText}
              onChange={(e) => setImportJsonText(e.target.value)}
              rows={3}
              placeholder="Paste exported GlitchBorn save JSON here..."
              className="w-full resize-none rounded-lg border border-white/10 bg-[#05040A] p-2 font-mono-num text-[10px] text-[#F3EFFF] placeholder-[#6F668A] focus:border-[#A855F7] focus:outline-none"
            />
            <div className="flex items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setShowImportBox(false);
                  setImportJsonText('');
                }}
                className="stone-button min-h-[32px] px-2.5 text-[10px] font-bold text-[#B8AED6] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleImportSave}
                className="stone-button-acid min-h-[32px] px-3 text-[10px] font-extrabold text-white cursor-pointer"
              >
                Apply Import
              </button>
            </div>
          </div>
        )}

        {saveFeedback && (
          <div
            className={`rounded-xl px-2.5 py-1.5 font-mono-num text-[10px] font-bold ${
              saveFeedback.kind === 'ok'
                ? 'bg-[#0F1F18]/92 text-[#4ADE80]'
                : 'bg-[#250B14]/92 text-[#FDA4AF]'
            }`}
          >
            {saveFeedback.text}
          </div>
        )}
      </div>

      {footer}
    </div>
  );
};
