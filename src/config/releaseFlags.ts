/**
 * Master Playtest vs. Production Feature Switch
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

export function isPaywalledFeatureUnlocked(hasEntitlement: boolean): boolean {
  if (!RELEASE_FLAGS.PAYWALL_ENFORCEMENT_ENABLED || RELEASE_FLAGS.PLAYTEST_ALL_FEATURES_OPEN) {
    return true;
  }
  return Boolean(hasEntitlement);
}
