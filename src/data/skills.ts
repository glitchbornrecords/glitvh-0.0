import { ActiveBoostKind, CoreSkillId, SkillTreeNodeDef } from './types';

export interface CoreSkillMeta {
  id: CoreSkillId;
  name: string;
  school: 'Magic' | 'Physical';
  mpCost: number;
  baseCooldown: number;
  baseDamageScale: number;
  color: string;
  summary: string;
}

export const CORE_SKILLS: Record<CoreSkillId, CoreSkillMeta> = {
  GlitchBolt: {
    id: 'GlitchBolt',
    name: 'Glitch Bolt',
    school: 'Magic',
    mpCost: 0,
    baseCooldown: 0.56,
    baseDamageScale: 1.0,
    color: '#A855F7',
    summary: 'Auto-aimed astral-violet lance with Mana Siphon on hit.',
  },
  VoidSpark: {
    id: 'VoidSpark',
    name: 'Void Spark',
    school: 'Magic',
    mpCost: 2.5,
    baseCooldown: 1.65,
    baseDamageScale: 1.15,
    color: '#38BDF8',
    summary: 'High-voltage cyan chain lightning jumping between nearby enemies.',
  },
  EmberHex: {
    id: 'EmberHex',
    name: 'Ember Hex',
    school: 'Magic',
    mpCost: 3.5,
    baseCooldown: 2.2,
    baseDamageScale: 1.55,
    color: '#F59E0B',
    summary: 'Delayed molten-amber rune blast that scorches clustered foes.',
  },
  BlightOrb: {
    id: 'BlightOrb',
    name: 'Blight Orb',
    school: 'Magic',
    mpCost: 4.0,
    baseCooldown: 2.5,
    baseDamageScale: 0.72,
    color: '#22C55E',
    summary: 'Drifting venom-emerald spore orb pulsing damage across enemy packs.',
  },
  RiftPulse: {
    id: 'RiftPulse',
    name: 'Rift Pulse',
    school: 'Magic',
    mpCost: 5.0,
    baseCooldown: 3.2,
    baseDamageScale: 1.38,
    color: '#818CF8',
    summary: 'Expanding gravity-indigo shockwave pushing back surrounding enemies.',
  },
  PhantomOrbit: {
    id: 'PhantomOrbit',
    name: 'Phantom Orbit',
    school: 'Magic',
    mpCost: 0,
    baseCooldown: 0.38,
    baseDamageScale: 0.78,
    color: '#2DD4BF',
    summary: 'Spectral-teal blades orbiting the GlitchBorn, shredding close threats.',
  },
  PhysicalStab: {
    id: 'PhysicalStab',
    name: 'Physical Stab',
    school: 'Physical',
    mpCost: 0,
    baseCooldown: 0.62,
    baseDamageScale: 1.15,
    color: '#F43F5E',
    summary: '0 MP 90° forward crimson-steel crescent cleave that siphons Mana on contact.',
  },
  RivetShot: {
    id: 'RivetShot',
    name: 'Rivet Shot',
    school: 'Physical',
    mpCost: 0,
    baseCooldown: 1.28,
    baseDamageScale: 1.22,
    color: '#FB923C',
    summary: '0 MP burnished-copper harpoon rivet piercing straight through lines of foes.',
  },
  CableLash: {
    id: 'CableLash',
    name: 'Cable Lash',
    school: 'Physical',
    mpCost: 0,
    baseCooldown: 1.85,
    baseDamageScale: 1.3,
    color: '#34D399',
    summary: '0 MP barbed thorn-jade whip arc sweeping wide and knocking foes back.',
  },
};

export const ALL_CORE_SKILL_IDS: CoreSkillId[] = Object.keys(CORE_SKILLS) as CoreSkillId[];
export const ALL_MAGIC_SKILL_IDS: CoreSkillId[] = [
  'GlitchBolt',
  'VoidSpark',
  'EmberHex',
  'BlightOrb',
  'RiftPulse',
  'PhantomOrbit',
];
export const ALL_PHYSICAL_SKILL_IDS: CoreSkillId[] = [
  'PhysicalStab',
  'RivetShot',
  'CableLash',
];
export const ALL_MELEE_SKILL_IDS: CoreSkillId[] = ['PhysicalStab', 'CableLash'];
export const BLEED_CAPABLE_SKILLS: CoreSkillId[] = [
  'PhysicalStab',
  'RivetShot',
  'CableLash',
  'BlightOrb',
  'PhantomOrbit',
  'RiftPulse',
];

export interface ActiveBoostMeta {
  kind: ActiveBoostKind;
  name: string;
  mpCost: number;
  cooldown: number;
  color: string;
  tagline: string;
  description: string;
}

export const ACTIVE_BOOSTS: Record<ActiveBoostKind, ActiveBoostMeta> = {
  CrimsonBolt: {
    kind: 'CrimsonBolt',
    name: 'Crimson Bolt',
    mpCost: 34,
    cooldown: 10.5,
    color: '#E11D48',
    tagline: 'Twin Piercing Volley',
    description: 'Fires twin staggered fans of high-crit piercing crimson lances that shred lanes and bosses.',
  },
  GlitchArc: {
    kind: 'GlitchArc',
    name: 'Glitch Arc',
    mpCost: 36,
    cooldown: 11.5,
    color: '#38BDF8',
    tagline: '10-Jump Arc Storm',
    description: 'Unleashes a 10-jump chain lightning storm with shock-ring bursts, 1.4s stun, and heavy boss rebounds.',
  },
  OrbitalSaw: {
    kind: 'OrbitalSaw',
    name: 'Orbital Saw',
    mpCost: 35,
    cooldown: 12.5,
    color: '#E2E8F0',
    tagline: 'Breathing Saw Vortex',
    description: 'Summons a 6.5s high-RPM buzzsaw halo that pulses outward and inward, shredding and bleeding packs.',
  },
  AcidMist: {
    kind: 'AcidMist',
    name: 'Acid Mist',
    mpCost: 36,
    cooldown: 12.5,
    color: '#4ADE80',
    tagline: 'Corrosive Fissure',
    description: 'Floods a huge 7.5s corrosive emerald pool that melts armor, slows trained packs by 32%, and drains HP.',
  },
  FeedShard: {
    kind: 'FeedShard',
    name: 'Feed Shard',
    mpCost: 40,
    cooldown: 13.5,
    color: '#F43F5E',
    tagline: 'Monolith Execute',
    description: 'Drops a massive obsidian execution monolith (+50% dmg vs bosses & wounded foes) that erupts into 12 shards.',
  },
  OverclockSurge: {
    kind: 'OverclockSurge',
    name: 'Overclock Surge',
    mpCost: 42,
    cooldown: 14.5,
    color: '#A855F7',
    tagline: 'Hyper Overdrive',
    description: 'Triggers a 7s reality overdrive: instant +30% MP surge, +45% haste & move speed, +28% crit, and echo trails.',
  },
};

export const ALL_ACTIVE_BOOSTS: ActiveBoostMeta[] = Object.values(ACTIVE_BOOSTS);

// Symmetrical 1200 x 840 4-Fork Celestial Astrolabe Star-Map (Center Nexus at 600, 420)
// Concentric Tier Rings: Tier 1 (r~122, Lv 1) · Tier 2 (r~232, Lv 5) · Tier 3 (r~338, Lv 10) · Tier 4 Keystones (r~432, Lv 15)
export const SKILL_TREE_NODES: SkillTreeNodeDef[] = [
  // =========================================================================
  // FORK 1: MAGICAL CONSTELLATION (North-East Quadrant)
  // =========================================================================
  {
    id: 'magic_atk',
    title: 'Astral Conduit',
    branch: 'Magical',
    tier: 'minor',
    constellationTier: 1,
    detail: '+2.5 Magic ATK per rank. Max this foundation to unlock the Magical Tier II stars.',
    maxRank: 5,
    baseCost: 1,
    x: 688,
    y: 334,
    spriteKey: 'GlitchBolt',
  },
  {
    id: 'max_mp',
    title: 'Aether Well',
    branch: 'Magical',
    tier: 'minor',
    constellationTier: 2,
    detail: '+18 Max MP per rank.',
    maxRank: 5,
    baseCost: 1,
    x: 696,
    y: 214,
    requiresNodeId: 'magic_atk',
    spriteKey: 'VoidSpark',
  },
  {
    id: 'spec_glitch_bolt',
    title: 'Bolt Resonance',
    branch: 'Magical',
    tier: 'minor',
    constellationTier: 2,
    detail: 'Glitch Bolt: +12% Damage and +3.5% Crit Chance per rank.',
    maxRank: 5,
    baseCost: 1,
    x: 778,
    y: 256,
    requiresNodeId: 'magic_atk',
    targetSkill: 'GlitchBolt',
    spriteKey: 'GlitchBolt',
  },
  {
    id: 'magic_area',
    title: 'Arcane Expanse',
    branch: 'Magical',
    tier: 'minor',
    constellationTier: 2,
    detail: '+6% Skill Area across all attacks & blasts per rank.',
    maxRank: 5,
    baseCost: 1,
    x: 822,
    y: 344,
    requiresNodeId: 'magic_atk',
    spriteKey: 'Offense',
  },
  {
    id: 'mp_regen',
    title: 'Siphon Flow',
    branch: 'Magical',
    tier: 'minor',
    constellationTier: 3,
    detail: '+0.45 MP/s regeneration per rank.',
    maxRank: 5,
    baseCost: 1,
    x: 652,
    y: 112,
    requiresNodeId: 'max_mp',
    spriteKey: 'RiftPulse',
  },
  {
    id: 'spec_void_spark',
    title: 'Arc Conductor',
    branch: 'Magical',
    tier: 'minor',
    constellationTier: 3,
    detail: 'Void Spark: +12% Damage and -6% Cooldown per rank.',
    maxRank: 5,
    baseCost: 1,
    x: 750,
    y: 132,
    requiresNodeId: 'max_mp',
    targetSkill: 'VoidSpark',
    spriteKey: 'VoidSpark',
  },
  {
    id: 'spec_rift_pulse',
    title: 'Gravity Well',
    branch: 'Magical',
    tier: 'minor',
    constellationTier: 3,
    detail: 'Rift Pulse: +14% Damage and -6% Cooldown per rank.',
    maxRank: 5,
    baseCost: 1,
    x: 848,
    y: 176,
    requiresNodeId: 'spec_glitch_bolt',
    targetSkill: 'RiftPulse',
    spriteKey: 'RiftPulse',
  },
  {
    id: 'spec_phantom_orbit',
    title: 'Astral Glaives',
    branch: 'Magical',
    tier: 'minor',
    constellationTier: 3,
    detail: 'Phantom Orbit: +14% Damage and +10% Orbit Reach per rank.',
    maxRank: 5,
    baseCost: 1,
    x: 912,
    y: 238,
    requiresNodeId: 'magic_area',
    targetSkill: 'PhantomOrbit',
    spriteKey: 'PhantomOrbit',
  },
  {
    id: 'spec_ember_hex',
    title: 'Pyre Matrix',
    branch: 'Magical',
    tier: 'minor',
    constellationTier: 3,
    detail: 'Ember Hex: +14% Damage and +8% Blast Radius per rank.',
    maxRank: 5,
    baseCost: 1,
    x: 938,
    y: 314,
    requiresNodeId: 'magic_area',
    targetSkill: 'EmberHex',
    spriteKey: 'EmberHex',
  },
  {
    id: 'spec_blight_orb',
    title: 'Spore Virulence',
    branch: 'Magical',
    tier: 'minor',
    constellationTier: 3,
    detail: 'Blight Orb: +14% Damage and +8% Spore Radius per rank.',
    maxRank: 5,
    baseCost: 1,
    x: 944,
    y: 386,
    requiresNodeId: 'magic_area',
    targetSkill: 'BlightOrb',
    spriteKey: 'BlightOrb',
  },
  // Magical Keystones (Tier 4 · Lv 15)
  {
    id: 'ks_glitch_cascade',
    title: 'Glitch Cascade',
    branch: 'Magical',
    tier: 'keystone',
    constellationTier: 4,
    detail: 'KEYSTONE: Glitch Bolt crits echo a miniature violet splinter bolt toward a nearby enemy for 60% damage.',
    maxRank: 1,
    baseCost: 5,
    x: 842,
    y: 74,
    requiresNodeId: 'spec_void_spark',
    targetSkill: 'GlitchBolt',
    spriteKey: 'GlitchBolt',
    keystoneTag: 'Bolt Crit Echo',
    keystoneRequirement: {
      kind: 'all_skills',
      skills: ['GlitchBolt'],
      label: 'Requires Glitch Bolt',
    },
  },
  {
    id: 'ks_orbital_resonance',
    title: 'Orbital Resonance',
    branch: 'Magical',
    tier: 'keystone',
    constellationTier: 4,
    detail: 'KEYSTONE: Casting Rift Pulse accelerates Phantom Orbit spin by +45% and manifests +1 saw-glaive for 3.5s.',
    maxRank: 1,
    baseCost: 5,
    x: 992,
    y: 146,
    requiresNodeId: 'spec_phantom_orbit',
    targetSkill: 'PhantomOrbit',
    spriteKey: 'PhantomOrbit',
    keystoneTag: 'Rift × Orbit',
    keystoneRequirement: {
      kind: 'all_skills',
      skills: ['RiftPulse', 'PhantomOrbit'],
      label: 'Requires Rift Pulse + Phantom Orbit',
    },
  },
  {
    id: 'ks_sanguine_pyre',
    title: 'Sanguine Pyre',
    branch: 'Magical',
    tier: 'keystone',
    constellationTier: 4,
    detail: 'KEYSTONE: Bleeding foes slain detonate a scorching Ember Hex blast (70% Magic ATK) across nearby enemies.',
    maxRank: 1,
    baseCost: 5,
    x: 1054,
    y: 256,
    requiresNodeId: 'spec_ember_hex',
    targetSkill: 'EmberHex',
    spriteKey: 'EmberHex',
    keystoneTag: 'Bleed × Ember',
    keystoneRequirement: {
      kind: 'ember_and_bleed',
      skills: ['EmberHex'],
      label: 'Requires Ember Hex + a Bleed Source',
    },
  },
  {
    id: 'ks_spellblade_conduit',
    title: 'Spellblade Conduit',
    branch: 'Magical',
    tier: 'keystone',
    constellationTier: 4,
    detail: 'KEYSTONE: Physical Stab & Cable Lash hits shave 0.25s off active Magic timers and empower your next Magic cast by +18%.',
    maxRank: 1,
    baseCost: 5,
    x: 1072,
    y: 368,
    requiresNodeId: 'spec_blight_orb',
    spriteKey: 'Offense',
    keystoneTag: 'Melee × Magic',
    keystoneRequirement: {
      kind: 'melee_and_magic',
      label: 'Requires Physical Stab or Cable Lash + any Magic Skill',
    },
  },

  // =========================================================================
  // FORK 2: PHYSICAL CONSTELLATION (South-East Quadrant)
  // =========================================================================
  {
    id: 'phys_atk',
    title: 'Serrated Edge',
    branch: 'Physical',
    tier: 'minor',
    constellationTier: 1,
    detail: '+2.2 Physical ATK per rank. Max this foundation to unlock Physical Tier II stars.',
    maxRank: 5,
    baseCost: 1,
    x: 688,
    y: 506,
    spriteKey: 'PhysicalStab',
  },
  {
    id: 'phys_crit',
    title: 'Keen Instinct',
    branch: 'Physical',
    tier: 'minor',
    constellationTier: 2,
    detail: '+2.5% Crit Chance and +5% Crit Damage per rank.',
    maxRank: 5,
    baseCost: 1,
    x: 820,
    y: 492,
    requiresNodeId: 'phys_atk',
    spriteKey: 'RivetShot',
  },
  {
    id: 'spec_physical_stab',
    title: 'Reaper Edge',
    branch: 'Physical',
    tier: 'minor',
    constellationTier: 2,
    detail: 'Physical Stab: +14% Damage and +8% Cleave Reach per rank.',
    maxRank: 5,
    baseCost: 1,
    x: 778,
    y: 580,
    requiresNodeId: 'phys_atk',
    targetSkill: 'PhysicalStab',
    spriteKey: 'PhysicalStab',
  },
  {
    id: 'phys_haste',
    title: 'Steel Cadence',
    branch: 'Physical',
    tier: 'minor',
    constellationTier: 2,
    detail: '+4.5% Attack Speed per rank.',
    maxRank: 5,
    baseCost: 1,
    x: 688,
    y: 632,
    requiresNodeId: 'phys_atk',
    spriteKey: 'Offense',
  },
  {
    id: 'spec_rivet_shot',
    title: 'Rail Caliber',
    branch: 'Physical',
    tier: 'minor',
    constellationTier: 3,
    detail: 'Rivet Shot: +14% Damage and +4% Crit Chance per rank.',
    maxRank: 5,
    baseCost: 1,
    x: 940,
    y: 498,
    requiresNodeId: 'phys_crit',
    targetSkill: 'RivetShot',
    spriteKey: 'RivetShot',
  },
  {
    id: 'spec_cable_lash',
    title: 'Barbed Coil',
    branch: 'Physical',
    tier: 'minor',
    constellationTier: 3,
    detail: 'Cable Lash: +14% Damage and +10% Whip Reach per rank.',
    maxRank: 5,
    baseCost: 1,
    x: 842,
    y: 676,
    requiresNodeId: 'phys_haste',
    targetSkill: 'CableLash',
    spriteKey: 'CableLash',
  },
  // Physical Keystones (Tier 4 · Lv 15)
  {
    id: 'ks_arc_rail',
    title: 'Arc Railgun',
    branch: 'Physical',
    tier: 'keystone',
    constellationTier: 4,
    detail: 'KEYSTONE: Every 3rd Rivet Shot discharges a free 2-jump Void Spark lightning chain from the pierced target.',
    maxRank: 1,
    baseCost: 5,
    x: 1068,
    y: 494,
    requiresNodeId: 'spec_rivet_shot',
    targetSkill: 'RivetShot',
    spriteKey: 'RivetShot',
    keystoneTag: 'Rivet × Spark',
    keystoneRequirement: {
      kind: 'all_skills',
      skills: ['RivetShot', 'VoidSpark'],
      label: 'Requires Rivet Shot + Void Spark',
    },
  },
  {
    id: 'ks_venom_edge',
    title: 'Venom Edge',
    branch: 'Physical',
    tier: 'keystone',
    constellationTier: 4,
    detail: 'KEYSTONE: Physical Stab, Rivet Shot, & Cable Lash coat foes in Blight venom, melting armor for 3.5s & inflicting +25% DoT.',
    maxRank: 1,
    baseCost: 5,
    x: 1014,
    y: 626,
    requiresNodeId: 'spec_physical_stab',
    targetSkill: 'PhysicalStab',
    spriteKey: 'BlightOrb',
    keystoneTag: 'Physical × Blight',
    keystoneRequirement: {
      kind: 'physical_and_blight',
      skills: ['BlightOrb'],
      label: 'Requires Blight Orb + any Physical Skill',
    },
  },
  {
    id: 'ks_kinetic_cleave',
    title: 'Kinetic Cleave',
    branch: 'Physical',
    tier: 'keystone',
    constellationTier: 4,
    detail: 'KEYSTONE: Moving charges up to 5 Momentum stacks; Physical Stab & Cable Lash consume them for +10% reach & +12% DMG per stack.',
    maxRank: 1,
    baseCost: 5,
    x: 912,
    y: 752,
    requiresNodeId: 'spec_cable_lash',
    targetSkill: 'CableLash',
    spriteKey: 'CableLash',
    keystoneTag: 'Move × Melee',
    keystoneRequirement: {
      kind: 'any_skill',
      skills: ['PhysicalStab', 'CableLash'],
      label: 'Requires Physical Stab or Cable Lash',
    },
  },
  {
    id: 'ks_twin_equilibrium',
    title: 'Twin Equilibrium',
    branch: 'Physical',
    tier: 'keystone',
    constellationTier: 4,
    detail: 'KEYSTONE: While wielding at least 1 Physical and 1 Magic skill, gain +16% Phys ATK, +16% Magic ATK, and +10% Attack Speed.',
    maxRank: 1,
    baseCost: 5,
    x: 688,
    y: 760,
    requiresNodeId: 'phys_haste',
    spriteKey: 'Offense',
    keystoneTag: 'Hybrid Mastery',
    keystoneRequirement: {
      kind: 'physical_and_magic',
      label: 'Requires any Physical + any Magic Skill',
    },
  },

  // =========================================================================
  // FORK 3: UTILITY CONSTELLATION (South-West Quadrant)
  // =========================================================================
  {
    id: 'backpack_size',
    title: 'Satchel Weave',
    branch: 'Utility',
    tier: 'minor',
    constellationTier: 1,
    detail: 'Expands Glitch-Satchel grid: 4x4 → 5x4 → 5x5 → 6x5. Max to unlock Utility Tier II.',
    maxRank: 3,
    baseCost: 1,
    x: 512,
    y: 506,
    spriteKey: 'Extraction',
  },
  {
    id: 'xp_greed',
    title: 'Essence Harvest',
    branch: 'Utility',
    tier: 'minor',
    constellationTier: 2,
    detail: '+10% RNG chance for slain foes to drop an extra XP orb, plus +8% Meta Account XP per rank.',
    maxRank: 5,
    baseCost: 1,
    x: 380,
    y: 486,
    requiresNodeId: 'backpack_size',
    spriteKey: 'VoidSpark',
  },
  {
    id: 'loot_magnet',
    title: 'Rift Magnet',
    branch: 'Utility',
    tier: 'minor',
    constellationTier: 2,
    detail: '+1.25m XP & Pickup magnet radius and +3% Move Speed per rank.',
    maxRank: 5,
    baseCost: 1,
    x: 422,
    y: 576,
    requiresNodeId: 'backpack_size',
    spriteKey: 'RiftPulse',
  },
  {
    id: 'drop_luck',
    title: 'Relic Fortune',
    branch: 'Utility',
    tier: 'minor',
    constellationTier: 2,
    detail: '+8% Epic/Legendary/Mythic relic drop odds per rank.',
    maxRank: 5,
    baseCost: 1,
    x: 514,
    y: 634,
    requiresNodeId: 'backpack_size',
    spriteKey: 'Extraction',
  },
  {
    id: 'xp_ascension',
    title: 'Starlight Alchemy',
    branch: 'Utility',
    tier: 'minor',
    constellationTier: 3,
    detail: '+8% RNG chance for dropped XP orbs to ascend a tier (1 XP → 3 XP → 5 XP) per rank.',
    maxRank: 5,
    baseCost: 1,
    x: 262,
    y: 484,
    requiresNodeId: 'xp_greed',
    spriteKey: 'GlitchBolt',
  },
  {
    id: 'tactical_rerolls',
    title: 'Fateful Dice',
    branch: 'Utility',
    tier: 'minor',
    constellationTier: 3,
    detail: '+1 Free Level-Up Synergy Reroll per rank.',
    maxRank: 3,
    baseCost: 1,
    x: 300,
    y: 604,
    requiresNodeId: 'loot_magnet',
    spriteKey: 'Extraction',
  },
  {
    id: 'synergy_fortune',
    title: 'Synergy Fortune',
    branch: 'Utility',
    tier: 'minor',
    constellationTier: 3,
    detail: '+6% Rare/Mythic Synergy draft odds and +4% Active Boost CDR per rank.',
    maxRank: 5,
    baseCost: 1,
    x: 400,
    y: 682,
    requiresNodeId: 'drop_luck',
    spriteKey: 'Offense',
  },
  {
    id: 'salvage_mastery',
    title: 'Shard Alchemy',
    branch: 'Utility',
    tier: 'minor',
    constellationTier: 3,
    detail: '+20% Salvage Shards & Meta XP retained on defeat per rank.',
    maxRank: 3,
    baseCost: 1,
    x: 526,
    y: 726,
    requiresNodeId: 'drop_luck',
    spriteKey: 'EmberHex',
  },
  // Utility Keystones (Tier 4 · Lv 15)
  {
    id: 'ks_xp_nova',
    title: 'Astral Harvest',
    branch: 'Utility',
    tier: 'keystone',
    constellationTier: 4,
    detail: 'KEYSTONE: Every 6th kill erupts 3 bonus XP motes; skills with 3+ synergies gain +12% RNG bonus XP orb odds.',
    maxRank: 1,
    baseCost: 5,
    x: 130,
    y: 484,
    requiresNodeId: 'xp_ascension',
    spriteKey: 'VoidSpark',
    keystoneTag: 'RNG XP Burst',
    keystoneRequirement: { kind: 'universal', label: 'Universal (Always Active)' },
  },
  {
    id: 'ks_rift_harvester',
    title: 'Rift Harvester',
    branch: 'Utility',
    tier: 'keystone',
    constellationTier: 4,
    detail: 'KEYSTONE: +35% Risk Shrine & +45% Halfway Extraction Portal channel speed, plus +2 Boss Vault rarity luck.',
    maxRank: 1,
    baseCost: 5,
    x: 176,
    y: 634,
    requiresNodeId: 'tactical_rerolls',
    spriteKey: 'Extraction',
    keystoneTag: 'Portal × Vaults',
    keystoneRequirement: { kind: 'universal', label: 'Universal (Always Active)' },
  },
  {
    id: 'ks_twin_mythic_conduit',
    title: 'Twin Mythic Conduit',
    branch: 'Utility',
    tier: 'keystone',
    constellationTier: 4,
    detail: 'KEYSTONE: Allows ONE chosen Core Skill per run to socket a 2nd Mythic Synergy. All other skills remain capped at 1 Mythic.',
    maxRank: 1,
    baseCost: 5,
    x: 312,
    y: 762,
    requiresNodeId: 'synergy_fortune',
    spriteKey: 'GlitchBolt',
    keystoneTag: 'Dual Mythic (1 Skill)',
    keystoneRequirement: { kind: 'universal', label: 'Universal (1 Skill Per Run)' },
  },
  {
    id: 'ks_relic_resonator',
    title: 'Relic Resonator',
    branch: 'Utility',
    tier: 'keystone',
    constellationTier: 4,
    detail: 'KEYSTONE: Every active Adjacency Link in your Glitch-Satchel grants +3% Phys/Magic ATK and +2% Attack Speed.',
    maxRank: 1,
    baseCost: 5,
    x: 526,
    y: 804,
    requiresNodeId: 'salvage_mastery',
    spriteKey: 'Extraction',
    keystoneTag: 'Satchel Links',
    keystoneRequirement: { kind: 'universal', label: 'Universal (Always Active)' },
  },

  // =========================================================================
  // FORK 4: HEALTH CONSTELLATION (North-West Quadrant)
  // =========================================================================
  {
    id: 'max_hp',
    title: 'Blood Vessel',
    branch: 'Health',
    tier: 'minor',
    constellationTier: 1,
    detail: '+20 Max HP per rank. Max this foundation to unlock Health Tier II stars.',
    maxRank: 5,
    baseCost: 1,
    x: 512,
    y: 334,
    spriteKey: 'Vitals',
  },
  {
    id: 'hp_regen',
    title: 'Vital Pulse',
    branch: 'Health',
    tier: 'minor',
    constellationTier: 2,
    detail: '+0.45 HP/s regeneration per rank.',
    maxRank: 5,
    baseCost: 1,
    x: 380,
    y: 344,
    requiresNodeId: 'max_hp',
    spriteKey: 'Vitals',
  },
  {
    id: 'resistance',
    title: 'Obsidian Plate',
    branch: 'Health',
    tier: 'minor',
    constellationTier: 2,
    detail: '+3% Damage Resistance per rank.',
    maxRank: 5,
    baseCost: 1,
    x: 496,
    y: 214,
    requiresNodeId: 'max_hp',
    spriteKey: 'Vitals',
  },
  {
    id: 'vital_orbs',
    title: 'Ruby Vitality',
    branch: 'Health',
    tier: 'minor',
    constellationTier: 3,
    detail: '+2.5% Health Essence orb drop chance and +15% Orb Heal Power per rank.',
    maxRank: 5,
    baseCost: 1,
    x: 264,
    y: 326,
    requiresNodeId: 'hp_regen',
    spriteKey: 'Vitals',
  },
  {
    id: 'swift_guard',
    title: 'Warden Stride',
    branch: 'Health',
    tier: 'minor',
    constellationTier: 3,
    detail: '+4% Move Speed and +12 Max HP per rank.',
    maxRank: 5,
    baseCost: 1,
    x: 360,
    y: 196,
    requiresNodeId: 'resistance',
    spriteKey: 'Vitals',
  },
  // Health Keystones (Tier 4 · Lv 15)
  {
    id: 'ks_crimson_overdrive',
    title: 'Crimson Overdrive',
    branch: 'Health',
    tier: 'keystone',
    constellationTier: 4,
    detail: 'KEYSTONE: Casting your Active Boost resets Physical skill cooldowns and grants +25% Crit Chance for 4s.',
    maxRank: 1,
    baseCost: 5,
    x: 132,
    y: 306,
    requiresNodeId: 'vital_orbs',
    spriteKey: 'PhysicalStab',
    keystoneTag: 'Boost × Physical',
    keystoneRequirement: { kind: 'any_physical', label: 'Requires any Physical Skill' },
  },
  {
    id: 'ks_aegis_siphon',
    title: 'Aegis Siphon',
    branch: 'Health',
    tier: 'keystone',
    constellationTier: 4,
    detail: 'KEYSTONE: Siphoning Mana above 85% MP converts overflow into an Obsidian Ward shield (up to 25% Max HP).',
    maxRank: 1,
    baseCost: 5,
    x: 244,
    y: 120,
    requiresNodeId: 'swift_guard',
    spriteKey: 'RiftPulse',
    keystoneTag: 'Mana → Shield',
    keystoneRequirement: { kind: 'universal', label: 'Universal (Always Active)' },
  },
  {
    id: 'ks_undying_pulse',
    title: 'Undying Pulse',
    branch: 'Health',
    tier: 'keystone',
    constellationTier: 4,
    detail: 'KEYSTONE: Once per song loop, lethal damage instead restores 38% Max HP, grants 2.5s invulnerability, and knocks foes back.',
    maxRank: 1,
    baseCost: 5,
    x: 472,
    y: 84,
    requiresNodeId: 'resistance',
    spriteKey: 'Vitals',
    keystoneTag: 'Second Wind',
    keystoneRequirement: { kind: 'universal', label: 'Universal (Always Active)' },
  },
];

export const SKILL_SPEC_NODE_BY_SKILL: Record<CoreSkillId, string> = {
  GlitchBolt: 'spec_glitch_bolt',
  VoidSpark: 'spec_void_spark',
  EmberHex: 'spec_ember_hex',
  BlightOrb: 'spec_blight_orb',
  RiftPulse: 'spec_rift_pulse',
  PhantomOrbit: 'spec_phantom_orbit',
  PhysicalStab: 'spec_physical_stab',
  RivetShot: 'spec_rivet_shot',
  CableLash: 'spec_cable_lash',
};

export const SKILL_TREE_NODE_MAP: Record<string, SkillTreeNodeDef> = Object.fromEntries(
  SKILL_TREE_NODES.map((n) => [n.id, n]),
);

export interface SkillEligibilityResult {
  active: boolean;
  requirementLabel: string;
  missingReason?: string;
}

/**
 * Unified skill-ownership evaluator for Constellation Keystones.
 * Shared across live combat simulation, Build Totals, and Star-Map inspection so UI and combat never drift.
 */
export function evaluateKeystoneEligibility(
  nodeId: string,
  unlockedSkills: ReadonlySet<CoreSkillId>,
  hasBleedSource = false,
): SkillEligibilityResult {
  const node = SKILL_TREE_NODE_MAP[nodeId];
  const req = node?.keystoneRequirement;
  if (!req || req.kind === 'universal') {
    return {
      active: true,
      requirementLabel: req?.label ?? 'Universal (Always Active)',
    };
  }

  const hasPhys = ALL_PHYSICAL_SKILL_IDS.some((id) => unlockedSkills.has(id));
  const hasMag = ALL_MAGIC_SKILL_IDS.some((id) => unlockedSkills.has(id));
  const hasMelee = ALL_MELEE_SKILL_IDS.some((id) => unlockedSkills.has(id));

  switch (req.kind) {
    case 'all_skills': {
      const needed = req.skills ?? [];
      const missing = needed.filter((id) => !unlockedSkills.has(id));
      if (missing.length === 0) {
        return { active: true, requirementLabel: req.label };
      }
      return {
        active: false,
        requirementLabel: req.label,
        missingReason: `Needs ${missing.map((id) => CORE_SKILLS[id].name).join(' + ')}`,
      };
    }
    case 'any_skill': {
      const choices = req.skills ?? [];
      const ok = choices.some((id) => unlockedSkills.has(id));
      if (ok) return { active: true, requirementLabel: req.label };
      return {
        active: false,
        requirementLabel: req.label,
        missingReason: `Needs ${choices.map((id) => CORE_SKILLS[id].name).join(' or ')}`,
      };
    }
    case 'any_physical': {
      if (hasPhys) return { active: true, requirementLabel: req.label };
      return {
        active: false,
        requirementLabel: req.label,
        missingReason: 'Needs a Physical Skill',
      };
    }
    case 'melee_and_magic': {
      if (hasMelee && hasMag) return { active: true, requirementLabel: req.label };
      const missingParts: string[] = [];
      if (!hasMelee) missingParts.push('Physical Stab or Cable Lash');
      if (!hasMag) missingParts.push('a Magic Skill');
      return {
        active: false,
        requirementLabel: req.label,
        missingReason: `Needs ${missingParts.join(' + ')}`,
      };
    }
    case 'physical_and_magic': {
      if (hasPhys && hasMag) return { active: true, requirementLabel: req.label };
      const missingParts: string[] = [];
      if (!hasPhys) missingParts.push('a Physical Skill');
      if (!hasMag) missingParts.push('a Magic Skill');
      return {
        active: false,
        requirementLabel: req.label,
        missingReason: `Needs ${missingParts.join(' + ')}`,
      };
    }
    case 'physical_and_blight': {
      const hasBlight = unlockedSkills.has('BlightOrb');
      if (hasBlight && hasPhys) return { active: true, requirementLabel: req.label };
      const missingParts: string[] = [];
      if (!hasBlight) missingParts.push('Blight Orb');
      if (!hasPhys) missingParts.push('a Physical Skill');
      return {
        active: false,
        requirementLabel: req.label,
        missingReason: `Needs ${missingParts.join(' + ')}`,
      };
    }
    case 'ember_and_bleed': {
      const hasEmber = unlockedSkills.has('EmberHex');
      const hasBleedCapable =
        hasBleedSource || BLEED_CAPABLE_SKILLS.some((id) => unlockedSkills.has(id));
      if (hasEmber && hasBleedCapable) return { active: true, requirementLabel: req.label };
      const missingParts: string[] = [];
      if (!hasEmber) missingParts.push('Ember Hex');
      if (!hasBleedCapable) missingParts.push('a Bleed Source');
      return {
        active: false,
        requirementLabel: req.label,
        missingReason: `Needs ${missingParts.join(' + ')}`,
      };
    }
    default:
      return { active: true, requirementLabel: req.label };
  }
}

/**
 * Unified skill-ownership evaluator for Mythic Relic Powers.
 * Universal ActiveBoost powers stay active; Core-Skill Mythic powers require owning that Core Skill.
 */
export function isMythicPowerActiveForSkills(
  targetSkill: CoreSkillId | 'ActiveBoost',
  unlockedSkills: ReadonlySet<CoreSkillId>,
): { active: boolean; missingReason?: string } {
  if (targetSkill === 'ActiveBoost') {
    return { active: true };
  }
  if (unlockedSkills.has(targetSkill)) {
    return { active: true };
  }
  return {
    active: false,
    missingReason: `Needs ${CORE_SKILLS[targetSkill].name}`,
  };
}

export function getBackpackGridSize(rank: number): { cols: number; rows: number } {
  if (rank >= 3) return { cols: 6, rows: 5 };
  if (rank === 2) return { cols: 5, rows: 5 };
  if (rank === 1) return { cols: 5, rows: 4 };
  return { cols: 4, rows: 4 };
}

// =========================================================================
// LINEAR 1→2→3→4→5 SP CLIMB + CHARACTER LEVEL & BRANCH MASTERY TIER GATES
// =========================================================================

export const CONSTELLATION_TIER_LEVEL_GATES: Record<1 | 2 | 3 | 4, number> = {
  1: 1,
  2: 5,
  3: 10,
  4: 15,
};

function getNodePrereqDepth(node: SkillTreeNodeDef): number {
  let depth = 0;
  let cursor: SkillTreeNodeDef | undefined = node;
  let guard = 0;
  while (cursor?.requiresNodeId && guard < 8) {
    depth += 1;
    cursor = SKILL_TREE_NODE_MAP[cursor.requiresNodeId];
    guard += 1;
  }
  return depth;
}

/**
 * Classifies each Constellation star into an explicit depth tier:
 * - Tier 1 (Lv 1): Inner Ring foundation stars (1 → 2 → 3 → 4 → 5 SP per rank)
 * - Tier 2 (Lv 5): Mid Ring stars (requires Lv 5 + maxed prerequisite branch)
 * - Tier 3 (Lv 10): Outer Ring stars (requires Lv 10 + maxed prerequisite branch)
 * - Tier 4 (Lv 15): Apex Keystones (5 SP, requires Lv 15 + maxed prerequisite branch)
 */
export function getNodeConstellationTier(node: SkillTreeNodeDef): 1 | 2 | 3 | 4 {
  if (node.constellationTier) return node.constellationTier;
  if (node.tier === 'keystone') return 4;
  const depth = getNodePrereqDepth(node);
  if (depth === 0) return 1;
  if (depth === 1) return 2;
  return 3;
}

export function getNodeRequiredLevel(node: SkillTreeNodeDef): number {
  return CONSTELLATION_TIER_LEVEL_GATES[getNodeConstellationTier(node)];
}

export interface NodeUnlockStatus {
  unlocked: boolean;
  levelMet: boolean;
  requiredLevel: number;
  branchMet: boolean;
  prereqTitle?: string;
  prereqCurrent?: number;
  prereqMax?: number;
  lockReason?: string;
}

/**
 * Enforces BOTH Character Level Gate (Lv 1/5/10/15) AND Branch Completion
 * (preceding star in that branch must be fully maxed before advancing to the next tier).
 */
export function getNodeUnlockStatus(
  node: SkillTreeNodeDef,
  overallLevel: number,
  skillTreeRanks: Record<string, number>,
): NodeUnlockStatus {
  const requiredLevel = getNodeRequiredLevel(node);
  const levelMet = overallLevel >= requiredLevel;
  const prereq = node.requiresNodeId ? SKILL_TREE_NODE_MAP[node.requiresNodeId] : undefined;
  const prereqCurrent = prereq ? (skillTreeRanks[prereq.id] ?? 0) : 0;
  const prereqMax = prereq ? prereq.maxRank : 0;
  const branchMet = !prereq || prereqCurrent >= prereqMax;

  let lockReason: string | undefined;
  if (!levelMet && !branchMet && prereq) {
    lockReason = `Requires Lv ${requiredLevel} & Max ${prereq.title} (${prereqCurrent}/${prereqMax})`;
  } else if (!levelMet) {
    lockReason = `Locked until Character Level ${requiredLevel}`;
  } else if (!branchMet && prereq) {
    lockReason = `Finish ${prereq.title} (${prereqCurrent}/${prereqMax}) first`;
  }

  return {
    unlocked: levelMet && branchMet,
    levelMet,
    requiredLevel,
    branchMet,
    prereqTitle: prereq?.title,
    prereqCurrent,
    prereqMax,
    lockReason,
  };
}

export function getSkillNodeRankCost(node: SkillTreeNodeDef, currentRank: number): number {
  const r = Math.max(0, Math.floor(currentRank));
  if (node.tier === 'keystone') return 5;
  // Exact linear 1 -> 2 -> 3 -> 4 -> 5 SP per rank!
  return Math.min(5, r + 1);
}

export function getSkillNodeRefundSp(node: SkillTreeNodeDef, currentRank: number): number {
  if (currentRank <= 0) return 0;
  return getSkillNodeRankCost(node, currentRank - 1);
}

export function getSkillNodeCumulativeCost(node: SkillTreeNodeDef, totalRank: number): number {
  let sum = 0;
  for (let r = 0; r < totalRank; r += 1) {
    sum += getSkillNodeRankCost(node, r);
  }
  return sum;
}

export function getSkillNodeCostCurve(node: SkillTreeNodeDef): number[] {
  const curve: number[] = [];
  for (let r = 0; r < node.maxRank; r += 1) {
    curve.push(getSkillNodeRankCost(node, r));
  }
  return curve;
}

