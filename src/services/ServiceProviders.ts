import { PlayerProfile } from '../data/types';

/**
 * Thin Android-ready service interfaces.
 * Gameplay systems talk strictly to these contracts; Google Play Billing,
 * AdMob/UMP, Play Games Cloud Save, and Analytics plug in before store launch
 * without polluting combat, HUD, or backpack code.
 */

export type SaveErrorCode = 'quota_exceeded' | 'corrupted_checksum' | 'invalid_schema' | 'storage_error';

export interface SaveErrorInfo {
  code: SaveErrorCode;
  message: string;
  timestamp: number;
}

export type SaveImportResult =
  | { ok: true; profile: PlayerProfile }
  | { ok: false; error: string };

export interface ISaveProvider {
  load(): PlayerProfile | null;
  save(profile: PlayerProfile): void;
  clear(): void;
  readonly lastSaveError?: SaveErrorInfo | null;
  onSaveError?(listener: (err: SaveErrorInfo) => void): () => void;
  exportSaveJson?(): string | null;
  importSaveJson?(rawJson: string): SaveImportResult;
}

export type AdPlacement = 'Revive' | 'Reroll' | 'MidChest' | 'EndXpBoost';

export interface IAdProvider {
  readonly isEnabled: boolean;
  canOffer(placement: AdPlacement): boolean;
  requestRewarded(placement: AdPlacement): Promise<boolean>;
}

export interface IIapProvider {
  readonly isEnabled: boolean;
  hasEntitlement(sku: string): boolean;
  purchase(sku: string): Promise<boolean>;
  restore(): Promise<void>;
}

export interface ITelemetryProvider {
  readonly isEnabled: boolean;
  track(eventName: string, payload?: Record<string, string | number | boolean>): void;
}

const SAVE_STORAGE_KEY = 'crypt_extractor_unified_profile_v1';
const SAVE_ENVELOPE_VERSION = 1;

interface SignedSaveEnvelope {
  v: number;
  checksum: string;
  savedAt: number;
  data: PlayerProfile;
}

/**
 * Fast, deterministic FNV-1a 32-bit checksum encoded as 8-char lowercase hex.
 */
export function fnv1a32(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/**
 * Runtime schema validation for persisted or imported `PlayerProfile` objects.
 */
export function validateProfileSchema(candidate: unknown): candidate is PlayerProfile {
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
    return false;
  }
  const obj = candidate as Record<string, unknown>;
  if (typeof obj.overallLevel !== 'number' || !Number.isFinite(obj.overallLevel) || obj.overallLevel < 1) {
    return false;
  }
  if (typeof obj.overallXp !== 'number' || !Number.isFinite(obj.overallXp) || obj.overallXp < 0) {
    return false;
  }
  if (typeof obj.skillPoints !== 'number' || !Number.isFinite(obj.skillPoints) || obj.skillPoints < 0) {
    return false;
  }
  if (!Array.isArray(obj.equippedGrid) || !Array.isArray(obj.hubStash)) {
    return false;
  }
  if (!obj.skillTreeRanks || typeof obj.skillTreeRanks !== 'object' || Array.isArray(obj.skillTreeRanks)) {
    return false;
  }
  if (typeof obj.selectedTrackIndex !== 'number' || !Number.isFinite(obj.selectedTrackIndex)) {
    return false;
  }
  return true;
}

function isQuotaExceededError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { name?: string; code?: number };
  return (
    e.name === 'QuotaExceededError' ||
    e.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    e.code === 22 ||
    e.code === 1014
  );
}

function isSignedEnvelope(value: unknown): value is SignedSaveEnvelope {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const env = value as Record<string, unknown>;
  return (
    typeof env.v === 'number' &&
    typeof env.checksum === 'string' &&
    typeof env.savedAt === 'number' &&
    env.data !== null &&
    typeof env.data === 'object'
  );
}

function wrapInEnvelope(profile: PlayerProfile): SignedSaveEnvelope {
  const payloadJson = JSON.stringify(profile);
  return {
    v: SAVE_ENVELOPE_VERSION,
    checksum: fnv1a32(payloadJson),
    savedAt: Date.now(),
    data: profile,
  };
}

export class LocalSaveProvider implements ISaveProvider {
  private _lastSaveError: SaveErrorInfo | null = null;
  private errorListeners = new Set<(err: SaveErrorInfo) => void>();

  public get lastSaveError(): SaveErrorInfo | null {
    return this._lastSaveError;
  }

  public onSaveError(listener: (err: SaveErrorInfo) => void): () => void {
    this.errorListeners.add(listener);
    return () => {
      this.errorListeners.delete(listener);
    };
  }

  private recordError(code: SaveErrorCode, message: string): void {
    const info: SaveErrorInfo = { code, message, timestamp: Date.now() };
    this._lastSaveError = info;
    for (const listener of this.errorListeners) {
      try {
        listener(info);
      } catch {
        // Isolate subscriber errors
      }
    }
  }

  load(): PlayerProfile | null {
    try {
      const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
      if (!raw) return null;
      const parsed: unknown = JSON.parse(raw);

      if (isSignedEnvelope(parsed)) {
        const expected = fnv1a32(JSON.stringify(parsed.data));
        if (parsed.checksum !== expected) {
          this.recordError(
            'corrupted_checksum',
            'Saved profile checksum mismatch; refusing corrupted local data.',
          );
          return null;
        }
        if (!validateProfileSchema(parsed.data)) {
          this.recordError('invalid_schema', 'Saved profile failed schema validation.');
          return null;
        }
        return parsed.data;
      }

      // Backward-compatible load for legacy unwrapped saves
      if (validateProfileSchema(parsed)) {
        return parsed;
      }
      this.recordError('invalid_schema', 'Legacy saved profile failed schema validation.');
      return null;
    } catch {
      this.recordError('storage_error', 'Failed to read or parse local save data.');
      return null;
    }
  }

  save(profile: PlayerProfile): void {
    try {
      const envelope = wrapInEnvelope(profile);
      window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(envelope));
      this._lastSaveError = null;
    } catch (err) {
      if (isQuotaExceededError(err)) {
        this.recordError(
          'quota_exceeded',
          'Browser storage quota exceeded; progress could not be saved locally.',
        );
      } else {
        this.recordError('storage_error', 'Unable to persist progress to local storage.');
      }
    }
  }

  clear(): void {
    try {
      window.localStorage.removeItem(SAVE_STORAGE_KEY);
      this._lastSaveError = null;
    } catch {
      // No-op
    }
  }

  exportSaveJson(): string | null {
    try {
      const profile = this.load();
      if (!profile) return null;
      return JSON.stringify(wrapInEnvelope(profile), null, 2);
    } catch {
      return null;
    }
  }

  importSaveJson(rawJson: string): SaveImportResult {
    try {
      const parsed: unknown = JSON.parse(rawJson);
      let candidate: unknown = parsed;

      if (isSignedEnvelope(parsed)) {
        const expected = fnv1a32(JSON.stringify(parsed.data));
        if (parsed.checksum !== expected) {
          return {
            ok: false,
            error: 'Save backup checksum mismatch — file may be modified or corrupted.',
          };
        }
        candidate = parsed.data;
      }

      if (!validateProfileSchema(candidate)) {
        return {
          ok: false,
          error: 'Save backup is missing required profile fields.',
        };
      }

      this.save(candidate);
      if (this._lastSaveError) {
        return { ok: false, error: this._lastSaveError.message };
      }
      return { ok: true, profile: candidate };
    } catch {
      return { ok: false, error: 'Invalid JSON save backup.' };
    }
  }
}

export class NoOpAdProvider implements IAdProvider {
  readonly isEnabled = false;
  canOffer(): boolean {
    return false;
  }
  async requestRewarded(): Promise<boolean> {
    return false;
  }
}

export class NoOpIapProvider implements IIapProvider {
  readonly isEnabled = false;
  hasEntitlement(): boolean {
    return false;
  }
  async purchase(): Promise<boolean> {
    return false;
  }
  async restore(): Promise<void> {
    return;
  }
}

export class NoOpTelemetryProvider implements ITelemetryProvider {
  readonly isEnabled = false;
  track(): void {
    // Quarantined until Play Store telemetry hookup
  }
}

export interface ServiceRegistry {
  save: ISaveProvider;
  ads: IAdProvider;
  iap: IIapProvider;
  telemetry: ITelemetryProvider;
}

export const Services: ServiceRegistry = {
  save: new LocalSaveProvider(),
  ads: new NoOpAdProvider(),
  iap: new NoOpIapProvider(),
  telemetry: new NoOpTelemetryProvider(),
};
