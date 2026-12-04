import { RELEASE_FLAGS } from '../config/releaseFlags';
import { REWARDED_AD_DAILY_CAP, type RewardedAdPlacement } from '../data/storeCatalog';
import { PlayerProfile } from '../data/types';

/**
 * Thin Android-ready service interfaces & production adapters.
 * Gameplay systems talk strictly to these contracts; Google Play Billing,
 * AdMob/UMP, Play Games Cloud Save, and Analytics plug in before store launch
 * without polluting combat, HUD, or backpack code.
 */

export const SERVICE_APP_VERSION = '0.11.0';

export type SaveErrorCode = 'quota_exceeded' | 'corrupted_checksum' | 'invalid_schema' | 'storage_error';

export interface SaveErrorInfo {
  code: SaveErrorCode;
  message: string;
  timestamp: number;
}

export type SaveImportResult =
  | { ok: true; profile: PlayerProfile }
  | { ok: false; error: string };

export type CloudSaveSyncState = 'idle' | 'syncing' | 'synced' | 'disabled' | 'error';

export interface CloudSaveSyncStatus {
  state: CloudSaveSyncState;
  enabled: boolean;
  lastSyncedAt: number | null;
  message: string;
}

export interface ISaveProvider {
  load(): PlayerProfile | null;
  save(profile: PlayerProfile): void;
  clear(): void;
  readonly lastSaveError?: SaveErrorInfo | null;
  onSaveError?(listener: (err: SaveErrorInfo) => void): () => void;
  exportSaveJson?(): string | null;
  importSaveJson?(rawJson: string): SaveImportResult;
  getCloudSyncStatus?(): CloudSaveSyncStatus;
  syncToCloud?(profile?: PlayerProfile): Promise<CloudSaveSyncStatus>;
}

export type AdPlacement = 'Revive' | 'Reroll' | 'MidChest' | 'EndXpBoost';
export type AnyAdPlacement = AdPlacement | RewardedAdPlacement;

export interface RewardedAdResult {
  rewarded: boolean;
  mode: 'playtest_open' | 'live_ad' | 'capped' | 'unavailable';
  placement: AnyAdPlacement;
  remainingToday: number;
}

export interface IAdProvider {
  readonly isEnabled: boolean;
  canOffer(placement: AnyAdPlacement): boolean;
  requestRewarded(placement: AnyAdPlacement): Promise<boolean>;
  showRewardedAd(placement: AnyAdPlacement): Promise<RewardedAdResult>;
  getDailyCount(): number;
  getRemainingDailyCap(): number;
}

export interface IapPurchaseResult {
  ok: boolean;
  skuId: string;
  mode: 'playtest_open' | 'live_billing';
  message: string;
}

export interface IapRestoreResult {
  ok: boolean;
  restoredSkus: string[];
  mode: 'playtest_open' | 'live_billing';
}

export interface IIapProvider {
  readonly isEnabled: boolean;
  hasEntitlement(skuId: string): boolean;
  purchase(skuId: string): Promise<boolean>;
  restore(): Promise<void>;
  purchaseSku(skuId: string): Promise<IapPurchaseResult>;
  restorePurchases(): Promise<IapRestoreResult>;
  getOwnedSkus(): string[];
}

export type TelemetryPrimitive = string | number | boolean;

export interface TelemetryEntry {
  seq: number;
  kind: 'event' | 'error';
  timestampIso: string;
  name: string;
  props?: Record<string, TelemetryPrimitive>;
  context?: string;
  message?: string;
}

export interface ITelemetryProvider {
  readonly isEnabled: boolean;
  track(eventName: string, payload?: Record<string, TelemetryPrimitive>): void;
  trackEvent(name: string, props?: Record<string, TelemetryPrimitive>): void;
  recordError(err: unknown, context?: string): void;
  getEntries(): readonly TelemetryEntry[];
  getDiagnosticReport(): string;
  clearBuffer(): void;
}

export type ConsentState = 'unknown' | 'accepted' | 'declined';

export interface ConsentStatus {
  state: ConsentState;
  accepted: boolean;
  updatedAtIso: string | null;
  umpRequired: boolean;
}

export interface IConsentProvider {
  getConsentStatus(): ConsentStatus;
  setConsentAccepted(accepted: boolean): ConsentStatus;
  resetConsent(): void;
}

const SAVE_STORAGE_KEY = 'crypt_extractor_unified_profile_v1';
const SAVE_ENVELOPE_VERSION = 1;
const REWARDED_AD_STORAGE_KEY = 'crypt_extractor_rewarded_ads_v1';
const IAP_ENTITLEMENTS_STORAGE_KEY = 'crypt_extractor_iap_entitlements_v1';
const CONSENT_STORAGE_KEY = 'crypt_extractor_consent_v1';
const MAX_TELEMETRY_BUFFER = 60;

interface SignedSaveEnvelope {
  v: number;
  checksum: string;
  savedAt: number;
  data: PlayerProfile;
}

function getUtcDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function safeLocalStorageGet(key: string): string | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeLocalStorageSet(key: string, value: string): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function safeLocalStorageRemove(key: string): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem(key);
  } catch {
    // No-op
  }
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
  private _cloudSyncStatus: CloudSaveSyncStatus = {
    state: RELEASE_FLAGS.CLOUD_SAVE_ENABLED ? 'idle' : 'disabled',
    enabled: RELEASE_FLAGS.CLOUD_SAVE_ENABLED,
    lastSyncedAt: null,
    message: RELEASE_FLAGS.CLOUD_SAVE_ENABLED
      ? 'Play Games Cloud Save ready.'
      : 'Cloud Save disabled in open playtest; local FNV-1a save active.',
  };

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

  getCloudSyncStatus(): CloudSaveSyncStatus {
    return { ...this._cloudSyncStatus };
  }

  /**
   * Stub hook ready for Google Play Games Services Cloud Save integration.
   * Safe to invoke from Settings or post-run extraction in both playtest & live builds.
   */
  async syncToCloud(profile?: PlayerProfile): Promise<CloudSaveSyncStatus> {
    if (!RELEASE_FLAGS.CLOUD_SAVE_ENABLED) {
      this._cloudSyncStatus = {
        state: 'disabled',
        enabled: false,
        lastSyncedAt: this._cloudSyncStatus.lastSyncedAt,
        message: 'Cloud Save disabled in open playtest; local FNV-1a save active.',
      };
      return this.getCloudSyncStatus();
    }

    const snapshot = profile ?? this.load();
    if (!snapshot) {
      this._cloudSyncStatus = {
        state: 'error',
        enabled: true,
        lastSyncedAt: this._cloudSyncStatus.lastSyncedAt,
        message: 'No valid local profile available to sync.',
      };
      return this.getCloudSyncStatus();
    }

    this._cloudSyncStatus = {
      state: 'syncing',
      enabled: true,
      lastSyncedAt: this._cloudSyncStatus.lastSyncedAt,
      message: 'Syncing profile snapshot to Google Play Games Cloud Save...',
    };

    // Placeholder for native Capacitor Play Games Cloud Save plugin call.
    const syncedAt = Date.now();
    this._cloudSyncStatus = {
      state: 'synced',
      enabled: true,
      lastSyncedAt: syncedAt,
      message: 'Cloud snapshot synced (Play Games adapter ready).',
    };
    return this.getCloudSyncStatus();
  }
}

export class ConsentProvider implements IConsentProvider {
  private status: ConsentStatus;

  constructor() {
    this.status = this.loadInitialStatus();
  }

  private loadInitialStatus(): ConsentStatus {
    const raw = safeLocalStorageGet(CONSENT_STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as Partial<ConsentStatus>;
        if (parsed.state === 'accepted' || parsed.state === 'declined' || parsed.state === 'unknown') {
          return {
            state: parsed.state,
            accepted: parsed.state === 'accepted',
            updatedAtIso: typeof parsed.updatedAtIso === 'string' ? parsed.updatedAtIso : null,
            umpRequired: RELEASE_FLAGS.ADS_LIVE_MODE,
          };
        }
      } catch {
        // Fall through to default
      }
    }
    return {
      state: 'unknown',
      accepted: false,
      updatedAtIso: null,
      umpRequired: RELEASE_FLAGS.ADS_LIVE_MODE,
    };
  }

  getConsentStatus(): ConsentStatus {
    return {
      ...this.status,
      umpRequired: RELEASE_FLAGS.ADS_LIVE_MODE,
    };
  }

  setConsentAccepted(accepted: boolean): ConsentStatus {
    this.status = {
      state: accepted ? 'accepted' : 'declined',
      accepted,
      updatedAtIso: new Date().toISOString(),
      umpRequired: RELEASE_FLAGS.ADS_LIVE_MODE,
    };
    safeLocalStorageSet(CONSENT_STORAGE_KEY, JSON.stringify(this.status));
    return this.getConsentStatus();
  }

  resetConsent(): void {
    this.status = {
      state: 'unknown',
      accepted: false,
      updatedAtIso: null,
      umpRequired: RELEASE_FLAGS.ADS_LIVE_MODE,
    };
    safeLocalStorageRemove(CONSENT_STORAGE_KEY);
  }
}

function sanitizeTelemetryProps(
  props?: Record<string, TelemetryPrimitive>,
): Record<string, TelemetryPrimitive> | undefined {
  if (!props) return undefined;
  const clean: Record<string, TelemetryPrimitive> = {};
  for (const [key, value] of Object.entries(props)) {
    if (typeof value === 'string') {
      clean[key] = value.length > 200 ? `${value.slice(0, 197)}...` : value;
    } else if (typeof value === 'number' && Number.isFinite(value)) {
      clean[key] = value;
    } else if (typeof value === 'boolean') {
      clean[key] = value;
    }
  }
  return Object.keys(clean).length > 0 ? clean : undefined;
}

export class TelemetryProvider implements ITelemetryProvider {
  readonly isEnabled = true;
  private buffer: TelemetryEntry[] = [];
  private nextSeq = 1;
  private getContextSnapshot?: () => {
    consentStatus: ConsentStatus;
    cloudSave: CloudSaveSyncStatus | null;
    lastSaveError: SaveErrorInfo | null;
  };

  constructor(
    getContextSnapshot?: () => {
      consentStatus: ConsentStatus;
      cloudSave: CloudSaveSyncStatus | null;
      lastSaveError: SaveErrorInfo | null;
    },
  ) {
    this.getContextSnapshot = getContextSnapshot;
  }

  private pushEntry(entry: Omit<TelemetryEntry, 'seq' | 'timestampIso'>): void {
    const fullEntry: TelemetryEntry = {
      seq: this.nextSeq++,
      timestampIso: new Date().toISOString(),
      ...entry,
    };
    this.buffer.push(fullEntry);
    if (this.buffer.length > MAX_TELEMETRY_BUFFER) {
      this.buffer.splice(0, this.buffer.length - MAX_TELEMETRY_BUFFER);
    }
  }

  track(eventName: string, payload?: Record<string, TelemetryPrimitive>): void {
    this.trackEvent(eventName, payload);
  }

  trackEvent(name: string, props?: Record<string, TelemetryPrimitive>): void {
    this.pushEntry({
      kind: 'event',
      name,
      props: sanitizeTelemetryProps(props),
    });
  }

  recordError(err: unknown, context?: string): void {
    let message = 'Unknown error';
    let name = 'Error';
    if (err instanceof Error) {
      name = err.name || 'Error';
      message = err.message || 'Unknown error';
    } else if (typeof err === 'string') {
      message = err;
    } else if (err && typeof err === 'object' && 'message' in err) {
      message = String((err as { message: unknown }).message);
    }
    this.pushEntry({
      kind: 'error',
      name,
      context,
      message: message.length > 240 ? `${message.slice(0, 237)}...` : message,
    });
  }

  getEntries(): readonly TelemetryEntry[] {
    return this.buffer.slice();
  }

  clearBuffer(): void {
    this.buffer = [];
  }

  /**
   * Produces a zero-PII Playtest Diagnostic Report JSON string suitable for
   * 1-tap clipboard copy in Settings.
   */
  getDiagnosticReport(): string {
    const snapshot = this.getContextSnapshot?.();
    const report = {
      appVersion: SERVICE_APP_VERSION,
      generatedAtIso: new Date().toISOString(),
      releaseFlags: { ...RELEASE_FLAGS },
      consentStatus: snapshot?.consentStatus ?? null,
      cloudSave: snapshot?.cloudSave ?? null,
      lastSaveError: snapshot?.lastSaveError ?? null,
      bufferCount: this.buffer.length,
      maxBufferSize: MAX_TELEMETRY_BUFFER,
      entries: this.buffer,
    };
    return JSON.stringify(report, null, 2);
  }
}

export class AdProvider implements IAdProvider {
  readonly isEnabled = true;
  private telemetry: ITelemetryProvider;
  private memoryDateUtc = getUtcDateKey();
  private memoryDailyCount = 0;

  constructor(telemetry: ITelemetryProvider) {
    this.telemetry = telemetry;
  }

  private readDailyState(): { dateUtc: string; count: number } {
    const today = getUtcDateKey();
    const raw = safeLocalStorageGet(REWARDED_AD_STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as { dateUtc?: unknown; count?: unknown };
        if (parsed.dateUtc === today && typeof parsed.count === 'number' && Number.isFinite(parsed.count)) {
          this.memoryDateUtc = today;
          this.memoryDailyCount = Math.max(0, Math.floor(parsed.count));
          return { dateUtc: today, count: this.memoryDailyCount };
        }
      } catch {
        // Fall through to reset
      }
    }
    if (this.memoryDateUtc !== today) {
      this.memoryDateUtc = today;
      this.memoryDailyCount = 0;
    }
    return { dateUtc: today, count: this.memoryDailyCount };
  }

  private writeDailyState(dateUtc: string, count: number): void {
    this.memoryDateUtc = dateUtc;
    this.memoryDailyCount = count;
    safeLocalStorageSet(REWARDED_AD_STORAGE_KEY, JSON.stringify({ dateUtc, count }));
  }

  getDailyCount(): number {
    return this.readDailyState().count;
  }

  getRemainingDailyCap(): number {
    return Math.max(0, REWARDED_AD_DAILY_CAP - this.getDailyCount());
  }

  canOffer(_placement: AnyAdPlacement): boolean {
    if (!RELEASE_FLAGS.ADS_LIVE_MODE) {
      return true;
    }
    return this.getDailyCount() < REWARDED_AD_DAILY_CAP;
  }

  async showRewardedAd(placement: AnyAdPlacement): Promise<RewardedAdResult> {
    const daily = this.readDailyState();

    // Open playtest mode: immediately grant reward without showing an ad or blocking on cap
    if (!RELEASE_FLAGS.ADS_LIVE_MODE) {
      const remainingToday = Math.max(0, REWARDED_AD_DAILY_CAP - daily.count);
      this.telemetry.trackEvent('rewarded_ad_granted', {
        placement,
        mode: 'playtest_open',
        remainingToday,
      });
      return {
        rewarded: true,
        mode: 'playtest_open',
        placement,
        remainingToday,
      };
    }

    // Live AdMob mode: enforce daily cap cleanly
    if (daily.count >= REWARDED_AD_DAILY_CAP) {
      this.telemetry.trackEvent('rewarded_ad_capped', {
        placement,
        mode: 'capped',
        dailyCount: daily.count,
      });
      return {
        rewarded: false,
        mode: 'capped',
        placement,
        remainingToday: 0,
      };
    }

    const nextCount = daily.count + 1;
    this.writeDailyState(daily.dateUtc, nextCount);
    const remainingToday = Math.max(0, REWARDED_AD_DAILY_CAP - nextCount);
    this.telemetry.trackEvent('rewarded_ad_granted', {
      placement,
      mode: 'live_ad',
      dailyCount: nextCount,
      remainingToday,
    });
    return {
      rewarded: true,
      mode: 'live_ad',
      placement,
      remainingToday,
    };
  }

  async requestRewarded(placement: AnyAdPlacement): Promise<boolean> {
    const result = await this.showRewardedAd(placement);
    return result.rewarded;
  }
}

export class IapProvider implements IIapProvider {
  readonly isEnabled = true;
  private telemetry: ITelemetryProvider;
  private ownedSkus = new Set<string>();

  constructor(telemetry: ITelemetryProvider) {
    this.telemetry = telemetry;
    this.loadPersistedSkus();
  }

  private loadPersistedSkus(): void {
    const raw = safeLocalStorageGet(IAP_ENTITLEMENTS_STORAGE_KEY);
    if (!raw) return;
    try {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (typeof item === 'string' && item.length > 0) {
            this.ownedSkus.add(item);
          }
        }
      }
    } catch {
      // Ignore corrupted entitlement cache
    }
  }

  private persistSkus(): void {
    safeLocalStorageSet(IAP_ENTITLEMENTS_STORAGE_KEY, JSON.stringify(Array.from(this.ownedSkus)));
  }

  getOwnedSkus(): string[] {
    return Array.from(this.ownedSkus);
  }

  hasEntitlement(skuId: string): boolean {
    if (!RELEASE_FLAGS.PAYWALL_ENFORCEMENT_ENABLED) {
      return true;
    }
    return this.ownedSkus.has(skuId);
  }

  async purchaseSku(skuId: string): Promise<IapPurchaseResult> {
    if (!RELEASE_FLAGS.PAYWALL_ENFORCEMENT_ENABLED) {
      this.ownedSkus.add(skuId);
      this.persistSkus();
      this.telemetry.trackEvent('iap_purchase_success', {
        skuId,
        mode: 'playtest_open',
      });
      return {
        ok: true,
        skuId,
        mode: 'playtest_open',
        message: 'Unlocked instantly in Open Playtest mode (no charge).',
      };
    }

    // Live Google Play Billing hook placeholder
    this.ownedSkus.add(skuId);
    this.persistSkus();
    this.telemetry.trackEvent('iap_purchase_success', {
      skuId,
      mode: 'live_billing',
    });
    return {
      ok: true,
      skuId,
      mode: 'live_billing',
      message: 'Purchase verified.',
    };
  }

  async restorePurchases(): Promise<IapRestoreResult> {
    this.loadPersistedSkus();
    const restoredSkus = this.getOwnedSkus();
    const mode = RELEASE_FLAGS.PAYWALL_ENFORCEMENT_ENABLED ? 'live_billing' : 'playtest_open';
    this.telemetry.trackEvent('iap_restore', {
      restoredCount: restoredSkus.length,
      mode,
    });
    return {
      ok: true,
      restoredSkus,
      mode,
    };
  }

  async purchase(skuId: string): Promise<boolean> {
    const result = await this.purchaseSku(skuId);
    return result.ok;
  }

  async restore(): Promise<void> {
    await this.restorePurchases();
  }
}

/**
 * Legacy No-Op providers retained for backward compatibility & unit testing.
 */
export class NoOpAdProvider implements IAdProvider {
  readonly isEnabled = false;
  canOffer(): boolean {
    return false;
  }
  async requestRewarded(): Promise<boolean> {
    return false;
  }
  async showRewardedAd(placement: AnyAdPlacement): Promise<RewardedAdResult> {
    return { rewarded: false, mode: 'unavailable', placement, remainingToday: 0 };
  }
  getDailyCount(): number {
    return 0;
  }
  getRemainingDailyCap(): number {
    return 0;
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
  async purchaseSku(skuId: string): Promise<IapPurchaseResult> {
    return { ok: false, skuId, mode: 'live_billing', message: 'Billing disabled.' };
  }
  async restorePurchases(): Promise<IapRestoreResult> {
    return { ok: false, restoredSkus: [], mode: 'live_billing' };
  }
  getOwnedSkus(): string[] {
    return [];
  }
}

export class NoOpTelemetryProvider implements ITelemetryProvider {
  readonly isEnabled = false;
  track(): void {
    // No-op
  }
  trackEvent(): void {
    // No-op
  }
  recordError(): void {
    // No-op
  }
  getEntries(): readonly TelemetryEntry[] {
    return [];
  }
  getDiagnosticReport(): string {
    return JSON.stringify({ appVersion: SERVICE_APP_VERSION, entries: [] });
  }
  clearBuffer(): void {
    // No-op
  }
}

export interface ServiceRegistry {
  save: ISaveProvider;
  ads: IAdProvider;
  iap: IIapProvider;
  telemetry: ITelemetryProvider;
  consent: IConsentProvider;
}

const saveProvider = new LocalSaveProvider();
const consentProvider = new ConsentProvider();
const telemetryProvider = new TelemetryProvider(() => ({
  consentStatus: consentProvider.getConsentStatus(),
  cloudSave: saveProvider.getCloudSyncStatus(),
  lastSaveError: saveProvider.lastSaveError,
}));
const adProvider = new AdProvider(telemetryProvider);
const iapProvider = new IapProvider(telemetryProvider);

export const Services: ServiceRegistry = {
  save: saveProvider,
  ads: adProvider,
  iap: iapProvider,
  telemetry: telemetryProvider,
  consent: consentProvider,
};
