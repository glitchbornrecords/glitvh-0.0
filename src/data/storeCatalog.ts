export interface StoreSkuDef {
  skuId: string;
  title: string;
  subtitle: string;
  priceDisplay: string;
  kind: 'supporter_pass' | 'skin_pack';
  accentHex: string;
  perks: string[];
  grantsSkinIds?: string[];
}

export const STORE_CATALOG: StoreSkuDef[] = [
  {
    skuId: 'supporter_broadcast_pass',
    title: 'Supporter Broadcast Pass',
    subtitle: 'Fair F2P quality-of-life pass & dual collector skins — zero pay-to-win stats.',
    priceDisplay: '$4.99',
    kind: 'supporter_pass',
    accentHex: '#C084FC',
    perks: [
      'Satchel Auto-Synergy solver unlocked permanently',
      'Ad-Free Rewarded Claims across all placements',
      'Archive Practice mode for any unlocked tape',
      'Exclusive Supporter Crest badge in Sanctuary & Leaderboards',
      'Includes Reaper Shroud (Hero) & Mini Lager-Horn (Lilbot) skins',
    ],
    grantsSkinIds: ['hero_reaper_shroud', 'bot_horned_lager'],
  },
  {
    skuId: 'skin_pack_diaper_menace',
    title: 'Diaper Menace Pack',
    subtitle: 'Zero dignity, maximum DPS — irreverent crypt-crawler couture.',
    priceDisplay: '$1.99',
    kind: 'skin_pack',
    accentHex: '#FBBF24',
    perks: [
      'Unlocks Diaper Menace Mythic Hero Skin',
      'Equippable anytime in the Sanctuary Wardrobe',
    ],
    grantsSkinIds: ['hero_diaper_menace'],
  },
  {
    skuId: 'skin_pack_island_chaos',
    title: 'Castaway & Experiment Duo',
    subtitle: 'Paired apocalyptic resortwear & four-eared blue gremlin chassis.',
    priceDisplay: '$2.99',
    kind: 'skin_pack',
    accentHex: '#22D3EE',
    perks: [
      'Unlocks Tropical Castaway Hero Skin',
      'Unlocks Chaos Experiment Lilbot Skin',
    ],
    grantsSkinIds: ['hero_island_castaway', 'bot_chaos_experiment'],
  },
  {
    skuId: 'skin_pack_crt_phantom',
    title: 'Cursed CRT Pack',
    subtitle: 'Haunted CH-02 phosphor monitor drone humming with VHS scanlines.',
    priceDisplay: '$1.99',
    kind: 'skin_pack',
    accentHex: '#4ADE80',
    perks: [
      'Unlocks Cursed CRT Drone Lilbot Skin',
      'Matches TAPE 02 // CH-02 phosphor scanline palette',
    ],
    grantsSkinIds: ['bot_crt_skull'],
  },
];

export type RewardedAdPlacement =
  | 'run_revive'
  | 'end_run_boost'
  | 'bonus_chest'
  | 'synergy_reroll';

export const REWARDED_AD_DAILY_CAP = 10;

export const REWARDED_AD_PLACEMENTS: Record<
  RewardedAdPlacement,
  { title: string; rewardSummary: string }
> = {
  run_revive: {
    title: 'Emergency Tape Splice',
    rewardSummary: 'Revive once mid-run with 50% HP and brief invulnerability.',
  },
  end_run_boost: {
    title: 'Broadcast Encore Bonus',
    rewardSummary: '+35% Salvage Shards and Overall XP on your completed run.',
  },
  bonus_chest: {
    title: 'Sponsor Reliquary Drop',
    rewardSummary: 'Claim a free Sanctuary Reliquary roll into your Hub Stash.',
  },
  synergy_reroll: {
    title: 'Signal Frequency Reroll',
    rewardSummary: 'Reroll your current Level-Up synergy draft cards once.',
  },
};

export function getStoreSkuById(skuId: string): StoreSkuDef | undefined {
  return STORE_CATALOG.find((sku) => sku.skuId === skuId);
}
