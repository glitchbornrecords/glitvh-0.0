import { SpriteKey } from '../core/SpriteAtlas';

export const MAX_ACTIVE_SKILLS = 5;

export type CoreSkillId =
  | 'GlitchBolt'
  | 'PhysicalStab'
  | 'VoidSpark'
  | 'EmberHex'
  | 'BlightOrb'
  | 'RiftPulse'
  | 'PhantomOrbit'
  | 'RivetShot'
  | 'CableLash';

export type PassiveTraitId =
  | 'OverclockedCapacitor'
  | 'SiphonEdge'
  | 'ObsidianPlate'
  | 'StaticStride'
  | 'CritCascade'
  | 'BroadcastMagnet';

export interface CoreSkillDef {
  id: CoreSkillId;
  name: string;
  school: 'Magic' | 'Physical';
  mpCost: number;
  baseCooldown: number;
  damageScale: number;
  accent: string;
  vfxKey: SpriteKey;
  iconCell: { col: number; row: number };
  maxRank: number;
  summary: string;
}

export const ALL_CORE_SKILL_IDS: CoreSkillId[] = [
  'GlitchBolt',
  'PhysicalStab',
  'VoidSpark',
  'EmberHex',
  'BlightOrb',
  'RiftPulse',
  'PhantomOrbit',
  'RivetShot',
  'CableLash',
];

export const CORE_SKILLS: Record<CoreSkillId, CoreSkillDef> = {
  GlitchBolt: {
    id: 'GlitchBolt',
    name: 'Glitch Bolt',
    school: 'Magic',
    mpCost: 4,
    baseCooldown: 0.46,
    damageScale: 1.0,
    accent: '#C084FC',
    vfxKey: 'vfx_bolt',
    iconCell: { col: 0, row: 0 },
    maxRank: 5,
    summary: 'Auto-aimed astral-violet lance punching through static towards the nearest target.',
  },
  PhysicalStab: {
    id: 'PhysicalStab',
    name: 'Glitch Edge',
    school: 'Physical',
    mpCost: 0,
    baseCooldown: 0.66,
    damageScale: 1.18,
    accent: '#F43F5E',
    vfxKey: 'vfx_slash',
    iconCell: { col: 2, row: 1 },
    maxRank: 5,
    summary: '0 MP crescent dual-blade slash that siphons +MP back for every enemy severed.',
  },
  VoidSpark: {
    id: 'VoidSpark',
    name: 'Void Spark',
    school: 'Magic',
    mpCost: 7,
    baseCooldown: 1.7,
    damageScale: 1.25,
    accent: '#22E5FF',
    vfxKey: 'vfx_spark',
    iconCell: { col: 1, row: 0 },
    maxRank: 5,
    summary: 'High-voltage CRT-cyan chain lightning leaping between clustered hostiles.',
  },
  EmberHex: {
    id: 'EmberHex',
    name: 'Ember Hex',
    school: 'Magic',
    mpCost: 10,
    baseCooldown: 2.3,
    damageScale: 1.65,
    accent: '#F59E0B',
    vfxKey: 'vfx_ember',
    iconCell: { col: 2, row: 0 },
    maxRank: 5,
    summary: 'Detonates a molten gothic sigil under packed enemies for heavy AoE scorch.',
  },
  BlightOrb: {
    id: 'BlightOrb',
    name: 'Blight Orb',
    school: 'Magic',
    mpCost: 9,
    baseCooldown: 2.55,
    damageScale: 0.92,
    accent: '#4ADE80',
    vfxKey: 'vfx_blight',
    iconCell: { col: 0, row: 1 },
    maxRank: 5,
    summary: 'Drifting venom-emerald spore orb piercing straight through approaching packs.',
  },
  RiftPulse: {
    id: 'RiftPulse',
    name: 'Rift Pulse',
    school: 'Magic',
    mpCost: 11,
    baseCooldown: 3.0,
    damageScale: 1.45,
    accent: '#818CF8',
    vfxKey: 'vfx_rift',
    iconCell: { col: 1, row: 1 },
    maxRank: 5,
    summary: 'Indigo gravity shockwave erupting around you to shove back encroaching threats.',
  },
  PhantomOrbit: {
    id: 'PhantomOrbit',
    name: 'Phantom Orbit',
    school: 'Magic',
    mpCost: 0,
    baseCooldown: 0.4,
    damageScale: 0.72,
    accent: '#2DD4BF',
    vfxKey: 'vfx_orbit',
    iconCell: { col: 1, row: 1 },
    maxRank: 5,
    summary: 'Spectral orbital blades circling the GlitchBorn, shredding close attackers.',
  },
  RivetShot: {
    id: 'RivetShot',
    name: 'Rivet Shot',
    school: 'Physical',
    mpCost: 0,
    baseCooldown: 1.18,
    damageScale: 1.32,
    accent: '#FB923C',
    vfxKey: 'vfx_rivet',
    iconCell: { col: 0, row: 0 },
    maxRank: 5,
    summary: '0 MP high-velocity piercing iron rivet that skewers lines of foes and siphons MP.',
  },
  CableLash: {
    id: 'CableLash',
    name: 'Cable Lash',
    school: 'Physical',
    mpCost: 0,
    baseCooldown: 1.75,
    damageScale: 1.42,
    accent: '#34D399',
    vfxKey: 'vfx_lash',
    iconCell: { col: 2, row: 1 },
    maxRank: 5,
    summary: '0 MP sweeping coaxial whip cleave inflicting heavy knockback and Mana Siphon.',
  },
};

export interface PassiveTraitDef {
  id: PassiveTraitId;
  name: string;
  accent: string;
  bonusLabel: string;
  description: string;
  maxRank: number;
}

export const ALL_PASSIVE_TRAIT_IDS: PassiveTraitId[] = [
  'OverclockedCapacitor',
  'SiphonEdge',
  'ObsidianPlate',
  'StaticStride',
  'CritCascade',
  'BroadcastMagnet',
];

export const PASSIVE_TRAITS: Record<PassiveTraitId, PassiveTraitDef> = {
  OverclockedCapacitor: {
    id: 'OverclockedCapacitor',
    name: 'Overclocked Capacitor',
    accent: '#22E5FF',
    bonusLabel: '+20 Max MP · +1.4 MP/s',
    description: 'Expands GlitchBorn mana reserves and accelerates passive carrier recharge.',
    maxRank: 5,
  },
  SiphonEdge: {
    id: 'SiphonEdge',
    name: 'Blood-Static Siphon',
    accent: '#F43F5E',
    bonusLabel: '+4 MP Siphon · +14% Physical DMG',
    description: 'Physical strikes wrench extra raw charge out of cracked CRT skulls and brutes.',
    maxRank: 5,
  },
  ObsidianPlate: {
    id: 'ObsidianPlate',
    name: 'Obsidian Trenchplate',
    accent: '#A855F7',
    bonusLabel: '+24 Max HP · +6% Armor',
    description: 'Reinforces your tattered coat with riveted iron plates against melee impacts.',
    maxRank: 5,
  },
  StaticStride: {
    id: 'StaticStride',
    name: 'Static Stride',
    accent: '#38BDF8',
    bonusLabel: '+10% Move Speed · -8% Boost CD',
    description: 'Greases your combat boots with high-voltage telemetry for faster bridge kiting.',
    maxRank: 5,
  },
  CritCascade: {
    id: 'CritCascade',
    name: 'Crit Cascade',
    accent: '#FBBF24',
    bonusLabel: '+7% Crit Chance · +12% Attack Power',
    description: 'Every strike carries jagged overclocked spikes capable of shattering bosses.',
    maxRank: 5,
  },
  BroadcastMagnet: {
    id: 'BroadcastMagnet',
    name: 'Broadcast Magnet',
    accent: '#C084FC',
    bonusLabel: '+35% Pickup Radius · +12% XP',
    description: 'Lilbot sweeps a wider magnetic tether to haul XP orbs and Glitch Shards.',
    maxRank: 5,
  },
};
