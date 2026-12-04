export interface CosmeticSkinDef {
  id: string;
  target: 'hero' | 'bot';
  name: string;
  tagline: string;
  rarity: 'Standard' | 'Rare' | 'Epic' | 'Mythic';
  unlockHint: string;
  defaultUnlocked?: boolean;
  accentHex: string;
  tintFilter?: string;
  badgeGlyph: string;
  spriteKey?: string;
}

export const HERO_SKINS: CosmeticSkinDef[] = [
  {
    id: 'hero_default',
    target: 'hero',
    name: 'Crypt Hoodie — Canon',
    tagline: 'Standard-issue GlitchBorn shroud stitched for midnight extractions.',
    rarity: 'Standard',
    unlockHint: 'Unlocked by default.',
    defaultUnlocked: true,
    accentHex: '#C084FC',
    badgeGlyph: '◈',
    spriteKey: 'hero_hooded',
  },
  {
    id: 'hero_reaper_shroud',
    target: 'hero',
    name: 'Reaper Shroud',
    tagline: 'Ink-drenched funeral mantle looted from a slain Main Boss.',
    rarity: 'Epic',
    unlockHint: 'Dethrone any Main Boss and extract intact.',
    defaultUnlocked: false,
    accentHex: '#F43F5E',
    badgeGlyph: '☠',
    spriteKey: 'skin_reaper_shroud',
  },
  {
    id: 'hero_diaper_menace',
    target: 'hero',
    name: 'Diaper Menace',
    tagline: 'Full-grown crypt crawler in a battle-scarred diaper. Zero dignity, maximum DPS.',
    rarity: 'Mythic',
    unlockHint: 'Unlocked for Playtest — toggle anytime in the Sanctuary.',
    defaultUnlocked: true,
    accentHex: '#FBBF24',
    badgeGlyph: '🧷',
    spriteKey: 'skin_diaper_menace',
  },
  {
    id: 'hero_island_castaway',
    target: 'hero',
    name: 'Tropical Castaway',
    tagline: 'Hawaiian-print apocalypse shirt & skull lei; pairs with Chaos Experiment.',
    rarity: 'Rare',
    unlockHint: 'Unlocked for Playtest — toggle anytime in the Sanctuary.',
    defaultUnlocked: true,
    accentHex: '#22D3EE',
    badgeGlyph: '🌺',
    spriteKey: 'skin_island_castaway',
  },
];

export const BOT_SKINS: CosmeticSkinDef[] = [
  {
    id: 'bot_default',
    target: 'bot',
    name: 'Lilbot — Canon Blue',
    tagline: 'Faithful arcane-blue companion drone calibrated for relic retrieval.',
    rarity: 'Standard',
    unlockHint: 'Unlocked by default.',
    defaultUnlocked: true,
    accentHex: '#38BDF8',
    badgeGlyph: '◉',
    spriteKey: 'lilbot',
  },
  {
    id: 'bot_horned_lager',
    target: 'bot',
    name: 'Mini Lager-Horn',
    tagline: 'Brass-horned pocket brawler forged from a cracked tavern keg.',
    rarity: 'Rare',
    unlockHint: 'Extract 3 runs on TAPE 01 // CH-01.',
    defaultUnlocked: false,
    accentHex: '#F59E0B',
    badgeGlyph: '🍺',
    spriteKey: 'skin_mini_lager_horn',
  },
  {
    id: 'bot_chaos_experiment',
    target: 'bot',
    name: 'Chaos Experiment',
    tagline: 'Illegal four-eared blue space gremlin chassis; bites ankles on beat.',
    rarity: 'Mythic',
    unlockHint: 'Unlocked for Playtest — pairs with Tropical Castaway.',
    defaultUnlocked: true,
    accentHex: '#60A5FA',
    badgeGlyph: '🐾',
    spriteKey: 'skin_chaos_experiment',
  },
  {
    id: 'bot_crt_skull',
    target: 'bot',
    name: 'Cursed CRT Drone',
    tagline: 'Cracked phosphor monitor humming with haunted CH-02 scanlines.',
    rarity: 'Epic',
    unlockHint: 'Survive TAPE 02 // CH-02 Fateful and extract.',
    defaultUnlocked: false,
    accentHex: '#4ADE80',
    badgeGlyph: '📺',
    spriteKey: 'skin_crt_skull',
  },
];

export const ALL_SKINS: CosmeticSkinDef[] = [...HERO_SKINS, ...BOT_SKINS];

export function getSkinById(id: string | undefined): CosmeticSkinDef | undefined {
  if (!id) return undefined;
  return ALL_SKINS.find((skin) => skin.id === id);
}

export function getDefaultUnlockedSkinIds(): string[] {
  return ALL_SKINS.filter((skin) => skin.defaultUnlocked).map((skin) => skin.id);
}
