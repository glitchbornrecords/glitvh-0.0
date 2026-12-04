/**
 * Master Playtest vs. Production Feature Switch
 *
 * Toggle `PAYWALL_ENFORCEMENT_ENABLED` and `PLAYTEST_ALL_FEATURES_OPEN` when
 * transitioning from Open Playtest into live monetization / production launch.
 */
export const RELEASE_FLAGS = {
  PAYWALL_ENFORCEMENT_ENABLED: false,
  ADS_LIVE_MODE: false,
  PLAYTEST_ALL_FEATURES_OPEN: true,
  UNLOCK_ALL_TAPES_FOR_PLAYTEST: true,
  CLOUD_SAVE_ENABLED: false,
  YOUTUBE_MUSIC_LINKS_ENABLED: false,
} as const;

export type ReleaseFlags = typeof RELEASE_FLAGS;

/**
 * Returns true whenever paywalls are disabled or open-playtest mode is active;
 * otherwise requires an explicit entitlement (e.g. owned SKU / pass).
 */
export function isPaywalledFeatureUnlocked(hasEntitlement: boolean): boolean {
  if (!RELEASE_FLAGS.PAYWALL_ENFORCEMENT_ENABLED || RELEASE_FLAGS.PLAYTEST_ALL_FEATURES_OPEN) {
    return true;
  }
  return Boolean(hasEntitlement);
}
