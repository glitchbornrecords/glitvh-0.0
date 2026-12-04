import { SpriteKey } from '../core/SpriteAtlas';
import { MythicPowerId } from './mythics';

export type RarityTier = 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Mythic';
export type ItemKind = 'Weapon' | 'Armor' | 'Relic' | 'Phial' | 'Scroll';
export type EquipSlot = 'Weapon' | 'Armor' | 'Relic';

export interface GridCell {
  x: number;
  y: number;
}

export const RARITY_META: Record<
  RarityTier,
  { label: string; border: string; badgeBg: string; text: string }
> = {
  Common: {
    label: 'COMMON',
    border: '#64748b',
    badgeBg: 'rgba(100, 116, 139, 0.22)',
    text: '#cbd5e1',
  },
  Uncommon: {
    label: 'UNCOMMON',
    border: '#22c55e',
    badgeBg: 'rgba(34, 197, 94, 0.18)',
    text: '#86efac',
  },
  Rare: {
    label: 'RARE',
    border: '#22e5ff',
    badgeBg: 'rgba(34, 229, 255, 0.18)',
    text: '#67e8f9',
  },
  Epic: {
    label: 'EPIC',
    border: '#a855f7',
    badgeBg: 'rgba(168, 85, 247, 0.24)',
    text: '#d8b4fe',
  },
  Mythic: {
    label: 'MYTHIC',
    border: '#f59e0b',
    badgeBg: 'rgba(245, 158, 11, 0.24)',
    text: '#fde68a',
  },
};

export interface ItemStats {
  attackPower?: number;
  critChance?: number;
  maxHp?: number;
  maxMp?: number;
  moveSpeedPct?: number;
  siphonBonus?: number;
  armorPct?: number;
}

export interface ItemDef {
  defId: string;
  name: string;
  kind: ItemKind;
  slot?: EquipSlot;
  rarity: RarityTier;
  /** Spatial Glitch-Grid footprint */
  cells: GridCell[];
  shapeLabel: string;
  /** Cell coordinates inside ui_items_pickups_v2.jpg (4x2 grid) */
  iconCell: { col: number; row: number };
  stats?: ItemStats;
  mythicPowerId?: MythicPowerId;
  mythicPowerName?: string;
  effectText: string;
  lore: string;
}

export interface ItemInstance {
  instanceId: string;
  def: ItemDef;
  quantity: number;
  /** Spatial Glitch-Grid position (-1 if unplaced in tray) */
  originX: number;
  originY: number;
  rotation: number;
}

const CELL_1x1: GridCell[] = [{ x: 0, y: 0 }];
const CELL_1x2: GridCell[] = [
  { x: 0, y: 0 },
  { x: 0, y: 1 },
];
const CELL_2x1: GridCell[] = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
];
const CELL_2x2: GridCell[] = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: 1, y: 1 },
];

export const ITEM_CATALOG: Record<string, ItemDef> = {
  obsidian_glitch_dirk: {
    defId: 'obsidian_glitch_dirk',
    name: 'Obsidian Glitch-Dirk',
    kind: 'Weapon',
    slot: 'Weapon',
    rarity: 'Uncommon',
    cells: CELL_1x2,
    shapeLabel: '1×2',
    iconCell: { col: 0, row: 1 },
    stats: { attackPower: 7, critChance: 6, siphonBonus: 2 },
    effectText: '+7 Attack Power · +6% Crit · +2 MP Siphon',
    lore: 'Forged from broken broadcast glass wrapped in conductor wire.',
  },
  feed_ripper_blade: {
    defId: 'feed_ripper_blade',
    name: 'Feed-Ripper Edge',
    kind: 'Weapon',
    slot: 'Weapon',
    rarity: 'Rare',
    cells: CELL_1x2,
    shapeLabel: '1×2',
    iconCell: { col: 0, row: 1 },
    stats: { attackPower: 14, critChance: 10, siphonBonus: 4 },
    effectText: '+14 Attack Power · +10% Crit · +4 MP Siphon',
    lore: 'Slices straight through encrypted moderation shielding.',
  },
  sovereign_phase_fang: {
    defId: 'sovereign_phase_fang',
    name: 'Sovereign Phase-Fang',
    kind: 'Weapon',
    slot: 'Weapon',
    rarity: 'Mythic',
    cells: CELL_1x2,
    shapeLabel: '1×2',
    iconCell: { col: 0, row: 1 },
    stats: { attackPower: 26, critChance: 16, siphonBonus: 7 },
    mythicPowerId: 'PrismFracture',
    mythicPowerName: 'Prism Fracture',
    effectText: '+26 ATK · +16% Crit · +7 Siphon · MYTHIC: Bolts split 3-way on hit',
    lore: 'Hums at 140 BPM; splits reality every third stroke.',
  },
  reaper_butcher_cleaver: {
    defId: 'reaper_butcher_cleaver',
    name: 'Reaper Butcher Edge',
    kind: 'Weapon',
    slot: 'Weapon',
    rarity: 'Mythic',
    cells: CELL_1x2,
    shapeLabel: '1×2',
    iconCell: { col: 0, row: 1 },
    stats: { attackPower: 28, critChance: 14, siphonBonus: 9 },
    mythicPowerId: 'ReaperButcher',
    mythicPowerName: 'Reaper Butcher',
    effectText: '+28 ATK · +14% Crit · +9 Siphon · MYTHIC: Execute <16% HP foes on slash',
    lore: 'Heavier than a brick of wet tape; slices straight through moderation armor.',
  },
  tattered_trenchplate: {
    defId: 'tattered_trenchplate',
    name: 'Tattered Trenchplate',
    kind: 'Armor',
    slot: 'Armor',
    rarity: 'Common',
    cells: CELL_2x2,
    shapeLabel: '2×2',
    iconCell: { col: 1, row: 1 },
    stats: { maxHp: 24, armorPct: 6 },
    effectText: '+24 Max HP · +6% Armor',
    lore: 'Charred cathedral wool lined with riveted wrought-iron shoulder plates.',
  },
  runic_storm_coat: {
    defId: 'runic_storm_coat',
    name: 'Runic Storm-Coat',
    kind: 'Armor',
    slot: 'Armor',
    rarity: 'Epic',
    cells: CELL_2x2,
    shapeLabel: '2×2',
    iconCell: { col: 1, row: 1 },
    stats: { maxHp: 58, maxMp: 22, armorPct: 14, moveSpeedPct: 8 },
    effectText: '+58 Max HP · +22 Max MP · +14% Armor · +8% Speed',
    lore: 'Etched with glowing violet wards salvaged from Channel 01 vaults.',
  },
  wrought_signal_signet: {
    defId: 'wrought_signal_signet',
    name: 'Wrought Signal Signet',
    kind: 'Relic',
    slot: 'Relic',
    rarity: 'Rare',
    cells: CELL_1x1,
    shapeLabel: '1×1',
    iconCell: { col: 3, row: 1 },
    stats: { maxMp: 25, critChance: 8, moveSpeedPct: 6 },
    effectText: '+25 Max MP · +8% Crit · +6% Move Speed',
    lore: 'An iron band housing an uncensored glitchstone lens.',
  },
  abyssal_crown_band: {
    defId: 'abyssal_crown_band',
    name: 'Abyssal Broadcast Ring',
    kind: 'Relic',
    slot: 'Relic',
    rarity: 'Mythic',
    cells: CELL_1x1,
    shapeLabel: '1×1',
    iconCell: { col: 3, row: 1 },
    stats: { attackPower: 14, maxMp: 40, critChance: 12, siphonBonus: 4 },
    mythicPowerId: 'TeslaSingularity',
    mythicPowerName: 'Tesla Singularity',
    effectText: '+14 ATK · +40 Max MP · +12% Crit · MYTHIC: Void Spark 155% overload',
    lore: 'Claimed from the Feed King’s inner altar. Lilbot despises how shiny it is.',
  },
  overclock_heart_core: {
    defId: 'overclock_heart_core',
    name: 'Overclock Heart Core',
    kind: 'Relic',
    slot: 'Relic',
    rarity: 'Mythic',
    cells: CELL_1x1,
    shapeLabel: '1×1',
    iconCell: { col: 1, row: 0 },
    stats: { attackPower: 12, moveSpeedPct: 12, critChance: 10 },
    mythicPowerId: 'OverclockHeart',
    mythicPowerName: 'Overclock Heart',
    effectText: '+12 ATK · +12% SPD · +10% Crit · MYTHIC: Boost overdrive + CD shave/kill',
    lore: 'Pulses in sync with Channel 01’s master tape clock.',
  },
  mana_phial: {
    defId: 'mana_phial',
    name: 'Cyan Static Phial',
    kind: 'Phial',
    rarity: 'Rare',
    cells: CELL_1x1,
    shapeLabel: '1×1',
    iconCell: { col: 2, row: 0 },
    stats: { maxMp: 10 },
    effectText: 'Passive: +10 Max MP · Consume: +65 MP & 8s Static Haste',
    lore: 'Distilled blue CRT phosphor bottled at freezing pressure.',
  },
  vitality_tonic: {
    defId: 'vitality_tonic',
    name: 'Crimson Vitality Tonic',
    kind: 'Phial',
    rarity: 'Uncommon',
    cells: CELL_1x1,
    shapeLabel: '1×1',
    iconCell: { col: 3, row: 0 },
    stats: { maxHp: 12 },
    effectText: 'Passive: +12 Max HP · Consume: +55 HP & hit-stun cleanse',
    lore: 'Tastes like iron, copper, and stubborn survival.',
  },
  signal_overdrive_scroll: {
    defId: 'signal_overdrive_scroll',
    name: 'Overclocked Signal Scroll',
    kind: 'Scroll',
    rarity: 'Epic',
    cells: CELL_2x1,
    shapeLabel: '2×1',
    iconCell: { col: 2, row: 1 },
    stats: { attackPower: 5, critChance: 4 },
    effectText: 'Grid Passive: +5 ATK/+4% Crit · Consume: +35% ATK & +20% SPD for 18s',
    lore: 'Sealed in skull wax. Break to bypass arena output limiters.',
  },
};

export interface ForgeRecipe {
  recipeId: string;
  outputDefId: string;
  shardCost: number;
  title: string;
  subtitle: string;
}

export const FORGE_RECIPES: ForgeRecipe[] = [
  {
    recipeId: 'craft_ripper_blade',
    outputDefId: 'feed_ripper_blade',
    shardCost: 6,
    title: 'Forge Feed-Ripper Edge',
    subtitle: 'Rare 1×2 Weapon · +14 ATK / +10% Crit',
  },
  {
    recipeId: 'craft_storm_coat',
    outputDefId: 'runic_storm_coat',
    shardCost: 8,
    title: 'Stitch Runic Storm-Coat',
    subtitle: 'Epic 2×2 Armor · +58 HP / +22 MP / +14% Armor',
  },
  {
    recipeId: 'craft_phase_fang',
    outputDefId: 'sovereign_phase_fang',
    shardCost: 14,
    title: 'Synthesize Sovereign Phase-Fang',
    subtitle: 'Mythic 1×2 Weapon · +26 ATK / +16% Crit / Prism Fracture',
  },
  {
    recipeId: 'craft_abyssal_ring',
    outputDefId: 'abyssal_crown_band',
    shardCost: 12,
    title: 'Bind Abyssal Broadcast Ring',
    subtitle: 'Mythic 1×1 Relic · +14 ATK / +40 MP / Tesla Singularity',
  },
  {
    recipeId: 'craft_reaper_cleaver',
    outputDefId: 'reaper_butcher_cleaver',
    shardCost: 14,
    title: 'Hammer Reaper Butcher Edge',
    subtitle: 'Mythic 1×2 Weapon · +28 ATK / +9 Siphon / Execute <16% HP',
  },
  {
    recipeId: 'craft_overclock_heart',
    outputDefId: 'overclock_heart_core',
    shardCost: 12,
    title: 'Fuse Overclock Heart Core',
    subtitle: 'Mythic 1×1 Relic · +12 ATK / +12% SPD / Boost Overdrive',
  },
];

export interface BestiaryEntry {
  id: string;
  name: string;
  roleTag: string;
  threat: 1 | 2 | 3 | 4 | 5;
  spriteKey: SpriteKey;
  signatureAttack: string;
  lore: string;
}

export const FEED_KING_BESTIARY: BestiaryEntry[] = [
  {
    id: 'doomscroll_drone',
    name: 'Doomscroll Drone',
    roleTag: 'PACK SKIRMISHER',
    threat: 2,
    spriteKey: 'doomscroll_drone',
    signatureAttack: 'Phosphor Dive · Rapid Swarming',
    lore: 'Decaying studio CRTs buoyed on jury-rigged thrusters, endlessly replaying dead feeds to lure victims into range.',
  },
  {
    id: 'botfarm_caster',
    name: 'Bot-Farm Cultist',
    roleTag: 'ARCANE CHANNELER',
    threat: 3,
    spriteKey: 'botfarm_caster',
    signatureAttack: 'Eye-Beam Hex · Telemetry Chant',
    lore: 'Former archivists whose heads were swapped for Ch-01 tube monitors. They still grip their chained ledgers by habit.',
  },
  {
    id: 'moderation_brute',
    name: 'Moderation Brute',
    roleTag: 'HEAVY ENFORCER',
    threat: 4,
    spriteKey: 'moderation_brute',
    signatureAttack: 'Iron Sledge Impact · Armor Cracker',
    lore: 'Hired safety-crews fused with cracked VR visors. High health pool and punishing close-quarters contact blows.',
  },
  {
    id: 'glitch_imp',
    name: 'Tavern Barrel-Bot',
    roleTag: 'CLOCKWORK RUSHER',
    threat: 2,
    spriteKey: 'glitch_imp',
    signatureAttack: 'Foaming Rush · Relentless Charge',
    lore: 'Salvaged break-room kegs wired into horned iron frames. Moves alarmingly fast when enraged by loud basslines.',
  },
  {
    id: 'proxy_hound',
    name: 'Corrupted Proxy Hound',
    roleTag: 'MID-SONG MINI-BOSS',
    threat: 4,
    spriteKey: 'proxy_hound',
    signatureAttack: 'Static Pounce · Cable Whip',
    lore: 'A wrought-iron guard beast bound by braided coaxial sinew. Hunts down trespassers across the Black-Water Causeway.',
  },
  {
    id: 'feed_king',
    name: 'The Feed King',
    roleTag: 'CH-01 SOVEREIGN BOSS',
    threat: 5,
    spriteKey: 'feed_king',
    signatureAttack: 'Cathedral Broadcast Overload',
    lore: 'Crowned in stacked CRT altars, he governs Channel 01’s attention harvest. Defeat him on Track 01 to force extraction.',
  },
  {
    id: 'overclocked_sovereign',
    name: 'Overclocked Sovereign',
    roleTag: 'DIFFICULTY II+ ENCORE BOSS',
    threat: 5,
    spriteKey: 'overclocked_sovereign',
    signatureAttack: 'Shattered Screen Wing-Volley',
    lore: 'What rises when the Feed King sheds his flesh armor on high-risk tapes—pure jagged obsidian and carrier lightning.',
  },
];

export function createStarterEquipped(): Record<EquipSlot, ItemInstance | null> {
  return {
    Weapon: {
      instanceId: 'starter-weapon-1',
      def: ITEM_CATALOG.obsidian_glitch_dirk,
      quantity: 1,
      originX: -1,
      originY: -1,
      rotation: 0,
    },
    Armor: {
      instanceId: 'starter-armor-1',
      def: ITEM_CATALOG.tattered_trenchplate,
      quantity: 1,
      originX: -1,
      originY: -1,
      rotation: 0,
    },
    Relic: null,
  };
}

export function createStarterSatchel(): ItemInstance[] {
  return [
    { instanceId: 'satchel-1', def: ITEM_CATALOG.vitality_tonic, quantity: 2, originX: 0, originY: 0, rotation: 0 },
    { instanceId: 'satchel-2', def: ITEM_CATALOG.mana_phial, quantity: 2, originX: 1, originY: 0, rotation: 0 },
    { instanceId: 'satchel-3', def: ITEM_CATALOG.wrought_signal_signet, quantity: 1, originX: 0, originY: 1, rotation: 0 },
    { instanceId: 'satchel-4', def: ITEM_CATALOG.signal_overdrive_scroll, quantity: 1, originX: 1, originY: 1, rotation: 0 },
  ];
}
