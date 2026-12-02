import { PlayerProfile } from '../data/types';

/**
 * Thin Android-ready service interfaces.
 * Gameplay systems talk strictly to these contracts; Google Play Billing,
 * AdMob/UMP, Play Games Cloud Save, and Analytics plug in before store launch
 * without polluting combat, HUD, or backpack code.
 */

export interface ISaveProvider {
  load(): PlayerProfile | null;
  save(profile: PlayerProfile): void;
  clear(): void;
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

export class LocalSaveProvider implements ISaveProvider {
  load(): PlayerProfile | null {
    try {
      const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as PlayerProfile;
      if (!parsed || typeof parsed !== 'object') return null;
      return parsed;
    } catch {
      return null;
    }
  }

  save(profile: PlayerProfile): void {
    try {
      window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore quota errors in ephemeral preview containers
    }
  }

  clear(): void {
    try {
      window.localStorage.removeItem(SAVE_STORAGE_KEY);
    } catch {
      // No-op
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
