import { ALL_CORE_SKILL_IDS, CoreSkillId } from './skills';

export type SkillTreeBranchId = 'arcane' | 'siphon' | 'conduit';

export interface SkillTreeNodeEffect {
  attackPower?: number;
  critChance?: number;
  maxHp?: number;
  maxMp?: number;
  mpRegenPerSec?: number;
  moveSpeedPct?: number;
  siphonPerHit?: number;
  armorPct?: number;
  pickupRadiusPct?: number;
  boostCdrPct?: number;
  allSkillDmgPct?: number;
  allSkillCdrPct?: number;
  magicCdrPct?: number;
  skillDmgPct?: Partial<Record<CoreSkillId, number>>;
  skillCdrPct?: Partial<Record<CoreSkillId, number>>;
}

export interface SkillTreeNodeDef {
  id: string;
  name: string;
  branch: SkillTreeBranchId;
  tier: 1 | 2 | 3 | 4;
  col: number;
  spCost: number;
  requires: string[];
  accent: string;
  targetSkill?: CoreSkillId;
  statSummary: string;
  description: string;
  effect: SkillTreeNodeEffect;
}

export interface SkillTreeBranchMeta {
  id: SkillTreeBranchId;
  title: string;
  subtitle: string;
  accent: string;
  cols: number;
}

export const SKILL_TREE_BRANCHES: SkillTreeBranchMeta[] = [
  {
    id: 'arcane',
    title: 'Arcane Voltage',
    subtitle: '6 Magic Skills · MP Reservoir · Overclock Capstones',
    accent: '#C084FC',
    cols: 5,
  },
  {
    id: 'siphon',
    title: 'Iron Siphon',
    subtitle: '3 Physical 0-MP Siphon Skills · Armor · Butcher Capstones',
    accent: '#F43F5E',
    cols: 5,
  },
  {
    id: 'conduit',
    title: 'Broadcast Conduit',
    subtitle: 'Beat-Boost · Tactical Abilities · Sovereign Capstones',
    accent: '#22E5FF',
    cols: 4,
  },
];

/**
 * 53-Entry Tier 1–4 Persistent Rune Skill Tree Catalog
 * - Arcane Voltage: 20 nodes (T1:5, T2:5, T3:5, T4:5)
 * - Iron Siphon:    18 nodes (T1:5, T2:5, T3:4, T4:4)
 * - Broadcast Conduit: 15 nodes (T1:4, T2:4, T3:4, T4:3)
 * Total = 53 nodes. Preserves 1 Exclusive Starter Glyph + 5-Active-Skill Cap + MP-Drain/Siphon loop.
 */
export const SKILL_TREE_NODES: SkillTreeNodeDef[] = [
  // =========================================================================
  // BRANCH 1: ARCANE VOLTAGE (20 NODES — 5 COLUMNS × 4 TIERS)
  // =========================================================================
  // Tier 1 (5 roots)
  {
    id: 'arc_t1_bolt_amp',
    name: 'Static Carrier',
    branch: 'arcane',
    tier: 1,
    col: 0,
    spCost: 1,
    requires: [],
    accent: '#C084FC',
    targetSkill: 'GlitchBolt',
    statSummary: 'Glitch Bolt +10% DMG · +6 Max MP',
    description: 'Sharpens Glitch Bolt carrier frequency and widens starting arcane reserve.',
    effect: { skillDmgPct: { GlitchBolt: 10 }, maxMp: 6 },
  },
  {
    id: 'arc_t1_mana_pool',
    name: 'Cathode Reservoir',
    branch: 'arcane',
    tier: 1,
    col: 1,
    spCost: 1,
    requires: [],
    accent: '#22E5FF',
    statSummary: '+16 Max MP · +0.8 MP/s',
    description: 'Expands CRT vacuum capacitors for sustained arcane spell volleys.',
    effect: { maxMp: 16, mpRegenPerSec: 0.8 },
  },
  {
    id: 'arc_t1_spark_wire',
    name: 'Filament Arc',
    branch: 'arcane',
    tier: 1,
    col: 2,
    spCost: 1,
    requires: [],
    accent: '#22E5FF',
    targetSkill: 'VoidSpark',
    statSummary: 'Void Spark +12% DMG · +4% Crit',
    description: 'Coils live copper wire around Void Spark arcs for crackling crits.',
    effect: { skillDmgPct: { VoidSpark: 12 }, critChance: 4 },
  },
  {
    id: 'arc_t1_ember_wick',
    name: 'Cinder Signal',
    branch: 'arcane',
    tier: 1,
    col: 3,
    spCost: 1,
    requires: [],
    accent: '#F59E0B',
    targetSkill: 'EmberHex',
    statSummary: 'Ember Hex +12% DMG · +4 ATK',
    description: 'Stokes gothic Ember Hex detonations with furnace-hot signal grit.',
    effect: { skillDmgPct: { EmberHex: 12 }, attackPower: 4 },
  },
  {
    id: 'arc_t1_blight_lens',
    name: 'Spore Frequency',
    branch: 'arcane',
    tier: 1,
    col: 4,
    spCost: 1,
    requires: [],
    accent: '#4ADE80',
    targetSkill: 'BlightOrb',
    statSummary: 'Blight Orb +12% DMG · +8 Max MP',
    description: 'Cultivates toxic emerald static inside drifting Blight Orbs.',
    effect: { skillDmgPct: { BlightOrb: 12 }, maxMp: 8 },
  },

  // Tier 2 (5 specializations)
  {
    id: 'arc_t2_bolt_cadence',
    name: 'Harmonic Lance',
    branch: 'arcane',
    tier: 2,
    col: 0,
    spCost: 1,
    requires: ['arc_t1_bolt_amp'],
    accent: '#C084FC',
    targetSkill: 'GlitchBolt',
    statSummary: 'Glitch Bolt -10% CD · +8% DMG',
    description: 'Synchronizes Glitch Bolt auto-fire pulses to faster broadcast beats.',
    effect: { skillCdrPct: { GlitchBolt: 10 }, skillDmgPct: { GlitchBolt: 8 } },
  },
  {
    id: 'arc_t2_rift_swell',
    name: 'Gravity Well',
    branch: 'arcane',
    tier: 2,
    col: 1,
    spCost: 1,
    requires: ['arc_t1_mana_pool'],
    accent: '#818CF8',
    targetSkill: 'RiftPulse',
    statSummary: 'Rift Pulse +16% DMG · -8% CD',
    description: 'Deepens indigo shockwaves so Rift Pulse crushes approaching swarms.',
    effect: { skillDmgPct: { RiftPulse: 16 }, skillCdrPct: { RiftPulse: 8 } },
  },
  {
    id: 'arc_t2_spark_chain',
    name: 'Tesla Relay',
    branch: 'arcane',
    tier: 2,
    col: 2,
    spCost: 1,
    requires: ['arc_t1_spark_wire'],
    accent: '#22E5FF',
    targetSkill: 'VoidSpark',
    statSummary: 'Void Spark -12% CD · +10% DMG',
    description: 'Accelerates high-voltage Void Spark discharge cycles across crowds.',
    effect: { skillCdrPct: { VoidSpark: 12 }, skillDmgPct: { VoidSpark: 10 } },
  },
  {
    id: 'arc_t2_ember_scorch',
    name: 'Molten Sigil',
    branch: 'arcane',
    tier: 2,
    col: 3,
    spCost: 1,
    requires: ['arc_t1_ember_wick'],
    accent: '#F59E0B',
    targetSkill: 'EmberHex',
    statSummary: 'Ember Hex -10% CD · +14% DMG',
    description: 'Brands obsidian masonry with faster-repeating pyre rings.',
    effect: { skillCdrPct: { EmberHex: 10 }, skillDmgPct: { EmberHex: 14 } },
  },
  {
    id: 'arc_t2_orbit_blades',
    name: 'Spectral Rotor',
    branch: 'arcane',
    tier: 2,
    col: 4,
    spCost: 1,
    requires: ['arc_t1_blight_lens'],
    accent: '#2DD4BF',
    targetSkill: 'PhantomOrbit',
    statSummary: 'Phantom Orbit +16% DMG · +5% Crit',
    description: 'Hones circling spectral saw-blades to shred melee rushers.',
    effect: { skillDmgPct: { PhantomOrbit: 16 }, critChance: 5 },
  },

  // Tier 3 (5 amplifiers)
  {
    id: 'arc_t3_prism_focus',
    name: 'Prism Lens',
    branch: 'arcane',
    tier: 3,
    col: 0,
    spCost: 1,
    requires: ['arc_t2_bolt_cadence'],
    accent: '#E879F9',
    targetSkill: 'GlitchBolt',
    statSummary: 'Glitch Bolt +16% DMG · +6% Crit',
    description: 'Refracts Glitch Bolt beams through fractured CRT glass for lethal crits.',
    effect: { skillDmgPct: { GlitchBolt: 16 }, critChance: 6 },
  },
  {
    id: 'arc_t3_overclock_cap',
    name: 'Overclocked Tube',
    branch: 'arcane',
    tier: 3,
    col: 1,
    spCost: 1,
    requires: ['arc_t2_rift_swell'],
    accent: '#22E5FF',
    statSummary: '+28 Max MP · +1.6 MP/s · -6% Magic CD',
    description: 'Overdrives all six arcane channels with relentless mana recovery.',
    effect: { maxMp: 28, mpRegenPerSec: 1.6, magicCdrPct: 6 },
  },
  {
    id: 'arc_t3_arc_overload',
    name: 'High-Voltage Bus',
    branch: 'arcane',
    tier: 3,
    col: 2,
    spCost: 1,
    requires: ['arc_t2_spark_chain'],
    accent: '#38BDF8',
    targetSkill: 'VoidSpark',
    statSummary: 'Void Spark +18% DMG · +6 ATK',
    description: 'Routes raw belfry lightning directly into your Void Spark coils.',
    effect: { skillDmgPct: { VoidSpark: 18 }, attackPower: 6 },
  },
  {
    id: 'arc_t3_pyre_crucible',
    name: 'Belfry Crucible',
    branch: 'arcane',
    tier: 3,
    col: 3,
    spCost: 1,
    requires: ['arc_t2_ember_scorch'],
    accent: '#FB923C',
    targetSkill: 'EmberHex',
    statSummary: 'Ember Hex +18% DMG · +10% Crit',
    description: 'Superheats Ember Hex cores to ignite elites and mini-boss packs.',
    effect: { skillDmgPct: { EmberHex: 18 }, critChance: 10 },
  },
  {
    id: 'arc_t3_plague_orbit',
    name: 'Venom Halo',
    branch: 'arcane',
    tier: 3,
    col: 4,
    spCost: 1,
    requires: ['arc_t2_orbit_blades'],
    accent: '#4ADE80',
    targetSkill: 'BlightOrb',
    statSummary: 'Blight & Orbit +16% DMG · -8% CD',
    description: 'Coats both Blight Orbs and Phantom Orbit blades in corrosive static.',
    effect: {
      skillDmgPct: { BlightOrb: 16, PhantomOrbit: 16 },
      skillCdrPct: { BlightOrb: 8, PhantomOrbit: 8 },
    },
  },

  // Tier 4 (5 Arcane Apex Capstones)
  {
    id: 'arc_t4_astral_crown',
    name: 'Astral Broadcast',
    branch: 'arcane',
    tier: 4,
    col: 0,
    spCost: 1,
    requires: ['arc_t3_prism_focus'],
    accent: '#F59E0B',
    targetSkill: 'GlitchBolt',
    statSummary: 'CAPSTONE: Glitch Bolt +24% DMG · -12% CD · +10 MP',
    description: 'Turns Glitch Bolt into an unyielding violet cannon fit for boss melts.',
    effect: { skillDmgPct: { GlitchBolt: 24 }, skillCdrPct: { GlitchBolt: 12 }, maxMp: 10 },
  },
  {
    id: 'arc_t4_singularity_core',
    name: 'Singularity Capacitor',
    branch: 'arcane',
    tier: 4,
    col: 1,
    spCost: 1,
    requires: ['arc_t3_overclock_cap'],
    accent: '#F59E0B',
    targetSkill: 'RiftPulse',
    statSummary: 'CAPSTONE: Rift Pulse +25% DMG · +32 MP · +2.0 MP/s',
    description: 'Anchors an endless arcane gravity battery inside the GlitchBorn husk.',
    effect: { skillDmgPct: { RiftPulse: 25 }, maxMp: 32, mpRegenPerSec: 2.0 },
  },
  {
    id: 'arc_t4_storm_sovereign',
    name: 'Cathode Storm',
    branch: 'arcane',
    tier: 4,
    col: 2,
    spCost: 1,
    requires: ['arc_t3_arc_overload'],
    accent: '#F59E0B',
    targetSkill: 'VoidSpark',
    statSummary: 'CAPSTONE: Void Spark +26% DMG · +10% Crit · -10% CD',
    description: 'Unleashes sovereign storm-grade discharges across every bridge lane.',
    effect: { skillDmgPct: { VoidSpark: 26 }, critChance: 10, skillCdrPct: { VoidSpark: 10 } },
  },
  {
    id: 'arc_t4_cinder_monarch',
    name: 'Cinder Monarch',
    branch: 'arcane',
    tier: 4,
    col: 3,
    spCost: 1,
    requires: ['arc_t3_pyre_crucible'],
    accent: '#F59E0B',
    targetSkill: 'EmberHex',
    statSummary: 'CAPSTONE: Ember Hex +26% DMG · +10 ATK · +8% Crit',
    description: 'Crowning Ember Hex devastation tuned to incinerate the Feed King.',
    effect: { skillDmgPct: { EmberHex: 26 }, attackPower: 10, critChance: 8 },
  },
  {
    id: 'arc_t4_spectral_vortex',
    name: 'Plague Vortex',
    branch: 'arcane',
    tier: 4,
    col: 4,
    spCost: 1,
    requires: ['arc_t3_plague_orbit'],
    accent: '#F59E0B',
    targetSkill: 'PhantomOrbit',
    statSummary: 'CAPSTONE: Blight & Orbit +24% DMG · -10% CD · +12 MP',
    description: 'Merges orbital saw-glaives and venom orbs into a relentless shredding halo.',
    effect: {
      skillDmgPct: { BlightOrb: 24, PhantomOrbit: 24 },
      skillCdrPct: { BlightOrb: 10, PhantomOrbit: 10 },
      maxMp: 12,
    },
  },

  // =========================================================================
  // BRANCH 2: IRON SIPHON (18 NODES — T1:5, T2:5, T3:4, T4:4)
  // =========================================================================
  // Tier 1 (5 roots)
  {
    id: 'sip_t1_edge_honing',
    name: 'Serrated Razor',
    branch: 'siphon',
    tier: 1,
    col: 0,
    spCost: 1,
    requires: [],
    accent: '#F43F5E',
    targetSkill: 'PhysicalStab',
    statSummary: 'Glitch Edge +12% DMG · +2 MP Siphon',
    description: 'Grinds coarse static teeth onto Glitch Edge for stronger 0-MP mana recovery.',
    effect: { skillDmgPct: { PhysicalStab: 12 }, siphonPerHit: 2 },
  },
  {
    id: 'sip_t1_iron_plating',
    name: 'Riveted Coat',
    branch: 'siphon',
    tier: 1,
    col: 1,
    spCost: 1,
    requires: [],
    accent: '#A855F7',
    statSummary: '+18 Max HP · +4% Armor',
    description: 'Bolts salvaged iron scrap inside your trenchcoat against frontline hits.',
    effect: { maxHp: 18, armorPct: 4 },
  },
  {
    id: 'sip_t1_rivet_bore',
    name: 'Heavy Rivet',
    branch: 'siphon',
    tier: 1,
    col: 2,
    spCost: 1,
    requires: [],
    accent: '#FB923C',
    targetSkill: 'RivetShot',
    statSummary: 'Rivet Shot +12% DMG · +2 MP Siphon',
    description: 'Packs dense iron slugs into Rivet Shot to skewer lines and draw charge.',
    effect: { skillDmgPct: { RivetShot: 12 }, siphonPerHit: 2 },
  },
  {
    id: 'sip_t1_siphon_draw',
    name: 'Static Tap',
    branch: 'siphon',
    tier: 1,
    col: 3,
    spCost: 1,
    requires: [],
    accent: '#F43F5E',
    statSummary: '+3 MP Siphon · +4 ATK',
    description: 'Every 0-MP Physical strike rips extra carrier charge straight into your MP bar.',
    effect: { siphonPerHit: 3, attackPower: 4 },
  },
  {
    id: 'sip_t1_cable_braid',
    name: 'Coaxial Braid',
    branch: 'siphon',
    tier: 1,
    col: 4,
    spCost: 1,
    requires: [],
    accent: '#34D399',
    targetSkill: 'CableLash',
    statSummary: 'Cable Lash +12% DMG · +2 MP Siphon',
    description: 'Reinforces Cable Lash copper braids for heavier sweeping knockback.',
    effect: { skillDmgPct: { CableLash: 12 }, siphonPerHit: 2 },
  },

  // Tier 2 (5 specializations)
  {
    id: 'sip_t2_edge_flurry',
    name: 'Sawtooth Rhythm',
    branch: 'siphon',
    tier: 2,
    col: 0,
    spCost: 1,
    requires: ['sip_t1_edge_honing'],
    accent: '#F43F5E',
    targetSkill: 'PhysicalStab',
    statSummary: 'Glitch Edge -12% CD · +10% DMG',
    description: 'Cuts Glitch Edge recovery time so crescent slashes chain rapidly.',
    effect: { skillCdrPct: { PhysicalStab: 12 }, skillDmgPct: { PhysicalStab: 10 } },
  },
  {
    id: 'sip_t2_blood_iron',
    name: 'Obsidian Mail',
    branch: 'siphon',
    tier: 2,
    col: 1,
    spCost: 1,
    requires: ['sip_t1_iron_plating'],
    accent: '#C084FC',
    statSummary: '+26 Max HP · +6% Armor',
    description: 'Quenches obsidian trenchplates in Lager Bot’s hearth for brutal durability.',
    effect: { maxHp: 26, armorPct: 6 },
  },
  {
    id: 'sip_t2_rail_barrel',
    name: 'Tungsten Rifling',
    branch: 'siphon',
    tier: 2,
    col: 2,
    spCost: 1,
    requires: ['sip_t1_rivet_bore'],
    accent: '#FB923C',
    targetSkill: 'RivetShot',
    statSummary: 'Rivet Shot -10% CD · +14% DMG',
    description: 'Accelerates Rivet Shot launch rails for high-cadence corridor piercing.',
    effect: { skillCdrPct: { RivetShot: 10 }, skillDmgPct: { RivetShot: 14 } },
  },
  {
    id: 'sip_t2_brutal_crit',
    name: 'Cracked CRT Edge',
    branch: 'siphon',
    tier: 2,
    col: 3,
    spCost: 1,
    requires: ['sip_t1_siphon_draw'],
    accent: '#FBBF24',
    statSummary: '+8% Crit Chance · +6 ATK',
    description: 'Jagged phosphor shards turn physical cleaves into armor-cracking crits.',
    effect: { critChance: 8, attackPower: 6 },
  },
  {
    id: 'sip_t2_lash_snap',
    name: 'High-Tension Whip',
    branch: 'siphon',
    tier: 2,
    col: 4,
    spCost: 1,
    requires: ['sip_t1_cable_braid'],
    accent: '#34D399',
    targetSkill: 'CableLash',
    statSummary: 'Cable Lash -12% CD · +14% DMG',
    description: 'Snaps Cable Lash back faster to keep brawlers pinned outside melee range.',
    effect: { skillCdrPct: { CableLash: 12 }, skillDmgPct: { CableLash: 14 } },
  },

  // Tier 3 (4 amplifiers — cols 0, 1, 3, 4)
  {
    id: 'sip_t3_crimson_leech',
    name: 'Crimson Drain',
    branch: 'siphon',
    tier: 3,
    col: 0,
    spCost: 1,
    requires: ['sip_t2_edge_flurry'],
    accent: '#FB7185',
    targetSkill: 'PhysicalStab',
    statSummary: 'Glitch Edge +18% DMG · +4 MP Siphon',
    description: 'Every Glitch Edge arc floods your mana reserves to fuel nonstop magic.',
    effect: { skillDmgPct: { PhysicalStab: 18 }, siphonPerHit: 4 },
  },
  {
    id: 'sip_t3_juggernaut_hull',
    name: 'Forgeplate Bastion',
    branch: 'siphon',
    tier: 3,
    col: 1,
    spCost: 1,
    requires: ['sip_t2_blood_iron'],
    accent: '#A855F7',
    statSummary: '+34 Max HP · +8% Armor · +6 ATK',
    description: 'Heavy dark-iron pauldrons let you hold bridge choke points fearlessly.',
    effect: { maxHp: 34, armorPct: 8, attackPower: 6 },
  },
  {
    id: 'sip_t3_rail_impale',
    name: 'Executioner Bore',
    branch: 'siphon',
    tier: 3,
    col: 3,
    spCost: 1,
    requires: ['sip_t2_rail_barrel', 'sip_t2_brutal_crit'],
    accent: '#FB923C',
    targetSkill: 'RivetShot',
    statSummary: 'Rivet Shot +20% DMG · +8% Crit',
    description: 'Calibrates tungsten rivets to punch critical holes straight through bosses.',
    effect: { skillDmgPct: { RivetShot: 20 }, critChance: 8 },
  },
  {
    id: 'sip_t3_voltaic_coil',
    name: 'Arc Harness',
    branch: 'siphon',
    tier: 3,
    col: 4,
    spCost: 1,
    requires: ['sip_t2_lash_snap'],
    accent: '#34D399',
    targetSkill: 'CableLash',
    statSummary: 'Cable Lash +20% DMG · +4 MP Siphon',
    description: 'Electrifies coaxial sweeps to drain massive mana from clustered foes.',
    effect: { skillDmgPct: { CableLash: 20 }, siphonPerHit: 4 },
  },

  // Tier 4 (4 Siphon Butcher Capstones — cols 0, 1, 3, 4)
  {
    id: 'sip_t4_butcher_ch01',
    name: 'Butcher of Channel 01',
    branch: 'siphon',
    tier: 4,
    col: 0,
    spCost: 1,
    requires: ['sip_t3_crimson_leech'],
    accent: '#F59E0B',
    targetSkill: 'PhysicalStab',
    statSummary: 'CAPSTONE: Glitch Edge +26% DMG · +6 MP Siphon · +10% Crit',
    description: 'Apex dual-blade brutality that turns close-quarters kiting into infinite MP.',
    effect: { skillDmgPct: { PhysicalStab: 26 }, siphonPerHit: 6, critChance: 10 },
  },
  {
    id: 'sip_t4_unbreakable_husk',
    name: 'Unbreakable Husk',
    branch: 'siphon',
    tier: 4,
    col: 1,
    spCost: 1,
    requires: ['sip_t3_juggernaut_hull'],
    accent: '#F59E0B',
    statSummary: 'CAPSTONE: +48 Max HP · +10% Armor · +8 ATK',
    description: 'Lager Bot’s finest wrought-iron shell built to weather D4 Risk Seal runs.',
    effect: { maxHp: 48, armorPct: 10, attackPower: 8 },
  },
  {
    id: 'sip_t4_siphon_cannon',
    name: 'Overclocked Rail',
    branch: 'siphon',
    tier: 4,
    col: 3,
    spCost: 1,
    requires: ['sip_t3_rail_impale'],
    accent: '#F59E0B',
    targetSkill: 'RivetShot',
    statSummary: 'CAPSTONE: Rivet Shot +28% DMG · -12% CD · +5 MP Siphon',
    description: 'Fires whistling armor-piercing rivets that recharge your entire arcane kit.',
    effect: { skillDmgPct: { RivetShot: 28 }, skillCdrPct: { RivetShot: 12 }, siphonPerHit: 5 },
  },
  {
    id: 'sip_t4_dead_wire_whip',
    name: 'Dead-Wire Sovereign',
    branch: 'siphon',
    tier: 4,
    col: 4,
    spCost: 1,
    requires: ['sip_t3_voltaic_coil'],
    accent: '#F59E0B',
    targetSkill: 'CableLash',
    statSummary: 'CAPSTONE: Cable Lash +28% DMG · -12% CD · +6 MP Siphon',
    description: 'Commands full-arc broadcast cables to sweep arenas clean and brim MP.',
    effect: { skillDmgPct: { CableLash: 28 }, skillCdrPct: { CableLash: 12 }, siphonPerHit: 6 },
  },

  // =========================================================================
  // BRANCH 3: BROADCAST CONDUIT (15 NODES — T1:4, T2:4, T3:4, T4:3)
  // =========================================================================
  // Tier 1 (4 roots)
  {
    id: 'con_t1_static_stride',
    name: 'Static Stride',
    branch: 'conduit',
    tier: 1,
    col: 0,
    spCost: 1,
    requires: [],
    accent: '#38BDF8',
    statSummary: '+6% Move Speed · +8% Pickup Radius',
    description: 'Greases combat boots with telemetry static for cleaner bridge kiting.',
    effect: { moveSpeedPct: 6, pickupRadiusPct: 8 },
  },
  {
    id: 'con_t1_magnet_tether',
    name: 'Lilbot Tether',
    branch: 'conduit',
    tier: 1,
    col: 1,
    spCost: 1,
    requires: [],
    accent: '#22E5FF',
    statSummary: '+22% Pickup Radius · +10 Max MP',
    description: 'Extends Lilbot’s magnetic sweep so XP motes and Glitch Shards snap in faster.',
    effect: { pickupRadiusPct: 22, maxMp: 10 },
  },
  {
    id: 'con_t1_beat_sync',
    name: 'Downbeat Sync',
    branch: 'conduit',
    tier: 1,
    col: 2,
    spCost: 1,
    requires: [],
    accent: '#C084FC',
    statSummary: '-8% Boost CD · +4% Crit',
    description: 'Tightens your rhythm link to the active tape’s BPM for frequent Beat-Boosts.',
    effect: { boostCdrPct: 8, critChance: 4 },
  },
  {
    id: 'con_t1_grid_tuning',
    name: 'Resonance Tuning',
    branch: 'conduit',
    tier: 1,
    col: 3,
    spCost: 1,
    requires: [],
    accent: '#F59E0B',
    statSummary: '+5 ATK · +12 Max HP',
    description: 'Stabilizes 6×5 Glitch-Grid relic harmonies across your entire loadout.',
    effect: { attackPower: 5, maxHp: 12 },
  },

  // Tier 2 (4 specializations)
  {
    id: 'con_t2_phantom_step',
    name: 'Phase Boots',
    branch: 'conduit',
    tier: 2,
    col: 0,
    spCost: 1,
    requires: ['con_t1_static_stride'],
    accent: '#38BDF8',
    statSummary: '+8% Move Speed · +4% Armor',
    description: 'Skims across fractured ossuary flagstones while shrugging off stray hits.',
    effect: { moveSpeedPct: 8, armorPct: 4 },
  },
  {
    id: 'con_t2_shard_radar',
    name: 'Signal Harvester',
    branch: 'conduit',
    tier: 2,
    col: 1,
    spCost: 1,
    requires: ['con_t1_magnet_tether'],
    accent: '#22E5FF',
    statSummary: '+28% Pickup Radius · +14 Max HP',
    description: 'Pulls distant soul motes through thick swarms without breaking formation.',
    effect: { pickupRadiusPct: 28, maxHp: 14 },
  },
  {
    id: 'con_t2_tempo_surge',
    name: 'BPM Overdrive',
    branch: 'conduit',
    tier: 2,
    col: 2,
    spCost: 1,
    requires: ['con_t1_beat_sync'],
    accent: '#C084FC',
    statSummary: '-12% Boost CD · +6% All Skill DMG',
    description: 'Channels tape percussion directly into higher output across all 5 active slots.',
    effect: { boostCdrPct: 12, allSkillDmgPct: 6 },
  },
  {
    id: 'con_t2_shrine_pact',
    name: 'Blood-Obsidian Pact',
    branch: 'conduit',
    tier: 2,
    col: 3,
    spCost: 1,
    requires: ['con_t1_grid_tuning'],
    accent: '#F43F5E',
    statSummary: '+8 ATK · +6% Crit',
    description: 'Attunes your vessel to Risk Shrines and stacked Risk Seals for sharper kills.',
    effect: { attackPower: 8, critChance: 6 },
  },

  // Tier 3 (4 Tactical Ability Amplifiers — matching story.ts TACTICAL_ABILITIES)
  {
    id: 'con_t3_exec_mark',
    name: 'Executioner’s Mark',
    branch: 'conduit',
    tier: 3,
    col: 0,
    spCost: 1,
    requires: ['con_t2_phantom_step'],
    accent: '#F43F5E',
    statSummary: 'TACTICAL: +10% Crit · +10% All Skill DMG',
    description: 'Amplifies Executioner’s Mark pressure so weakened elites collapse instantly.',
    effect: { critChance: 10, allSkillDmgPct: 10 },
  },
  {
    id: 'con_t3_void_echo',
    name: 'Void Echo Pulse',
    branch: 'conduit',
    tier: 3,
    col: 1,
    spCost: 1,
    requires: ['con_t2_shard_radar'],
    accent: '#22E5FF',
    statSummary: 'TACTICAL: -8% All Skill CD · +18 Max MP',
    description: 'Echoes every cast through Void static, cutting cooldowns across your bar.',
    effect: { allSkillCdrPct: 8, maxMp: 18 },
  },
  {
    id: 'con_t3_sanguine_harvest',
    name: 'Sanguine Harvest',
    branch: 'conduit',
    tier: 3,
    col: 2,
    spCost: 1,
    requires: ['con_t2_tempo_surge'],
    accent: '#EF4444',
    statSummary: 'TACTICAL: +30 Max HP · +4 MP Siphon',
    description: 'Turns every bridge skirmish into fresh vitality and deeper mana siphon.',
    effect: { maxHp: 30, siphonPerHit: 4 },
  },
  {
    id: 'con_t3_overclock_reflex',
    name: 'Overclock Reflex',
    branch: 'conduit',
    tier: 3,
    col: 3,
    spCost: 1,
    requires: ['con_t2_shrine_pact'],
    accent: '#F59E0B',
    statSummary: 'TACTICAL: +9% Move Speed · -10% Boost CD · +6 ATK',
    description: 'Sharpens Beat-Boost reflexes so you dance through boss slams on tempo.',
    effect: { moveSpeedPct: 9, boostCdrPct: 10, attackPower: 6 },
  },

  // Tier 4 (3 Sovereign Capstones — cols 0, 1, 3)
  {
    id: 'con_t4_dead_signal_lord',
    name: 'Dead Signal Sovereign',
    branch: 'conduit',
    tier: 4,
    col: 0,
    spCost: 1,
    requires: ['con_t3_exec_mark', 'con_t3_void_echo'],
    accent: '#F59E0B',
    statSummary: 'CAPSTONE: +14% All Skill DMG · -8% All Skill CD · +8% Crit',
    description: 'Total broadcast mastery uniting all Magic and Physical skills into one cadence.',
    effect: { allSkillDmgPct: 14, allSkillCdrPct: 8, critChance: 8 },
  },
  {
    id: 'con_t4_vhs_immortal',
    name: 'Tape Rewind Vessel',
    branch: 'conduit',
    tier: 4,
    col: 1,
    spCost: 1,
    requires: ['con_t3_void_echo', 'con_t3_sanguine_harvest'],
    accent: '#F59E0B',
    statSummary: 'CAPSTONE: +42 Max HP · +24 Max MP · +6% Armor',
    description: 'Hardens the nameless husk against full-seal Feed King and encore gauntlets.',
    effect: { maxHp: 42, maxMp: 24, armorPct: 6 },
  },
  {
    id: 'con_t4_frequency_apex',
    name: 'Broadcast Apex',
    branch: 'conduit',
    tier: 4,
    col: 3,
    spCost: 1,
    requires: ['con_t3_sanguine_harvest', 'con_t3_overclock_reflex'],
    accent: '#F59E0B',
    statSummary: 'CAPSTONE: +12 ATK · +10% Speed · +5 MP Siphon · +35% Magnet',
    description: 'Peak VCR-900 overdrive—maximum momentum, magnet reach, and strike power.',
    effect: { attackPower: 12, moveSpeedPct: 10, siphonPerHit: 5, pickupRadiusPct: 35 },
  },
];

export const SKILL_TREE_NODE_MAP: Record<string, SkillTreeNodeDef> = Object.fromEntries(
  SKILL_TREE_NODES.map((n) => [n.id, n]),
);

export interface SkillTreeBonusSummary {
  unlockedCount: number;
  totalNodes: number;
  spentSp: number;
  attackPower: number;
  critChance: number;
  maxHp: number;
  maxMp: number;
  mpRegenPerSec: number;
  moveSpeedPct: number;
  siphonPerHit: number;
  armorPct: number;
  pickupRadiusPct: number;
  boostCdrPct: number;
  allSkillDmgPct: number;
  allSkillCdrPct: number;
  magicCdrPct: number;
  skillDmgPct: Record<CoreSkillId, number>;
  skillCdrPct: Record<CoreSkillId, number>;
  branchCounts: Record<SkillTreeBranchId, number>;
}

export function canUnlockSkillTreeNode(
  nodeId: string,
  unlockedIds: string[],
  availableSp: number,
): { ok: boolean; reason: 'unlocked' | 'ok' | 'missing_req' | 'no_sp' | 'invalid' } {
  const node = SKILL_TREE_NODE_MAP[nodeId];
  if (!node) return { ok: false, reason: 'invalid' };
  const unlockedSet = new Set(unlockedIds);
  if (unlockedSet.has(nodeId)) return { ok: false, reason: 'unlocked' };
  const reqsMet = node.requires.every((reqId) => unlockedSet.has(reqId));
  if (!reqsMet) return { ok: false, reason: 'missing_req' };
  if (availableSp < node.spCost) return { ok: false, reason: 'no_sp' };
  return { ok: true, reason: 'ok' };
}

export function evaluateSkillTreeBonuses(unlockedIds: string[]): SkillTreeBonusSummary {
  const skillDmgPct = {} as Record<CoreSkillId, number>;
  const skillCdrPct = {} as Record<CoreSkillId, number>;
  for (const sid of ALL_CORE_SKILL_IDS) {
    skillDmgPct[sid] = 0;
    skillCdrPct[sid] = 0;
  }

  const out: SkillTreeBonusSummary = {
    unlockedCount: 0,
    totalNodes: SKILL_TREE_NODES.length,
    spentSp: 0,
    attackPower: 0,
    critChance: 0,
    maxHp: 0,
    maxMp: 0,
    mpRegenPerSec: 0,
    moveSpeedPct: 0,
    siphonPerHit: 0,
    armorPct: 0,
    pickupRadiusPct: 0,
    boostCdrPct: 0,
    allSkillDmgPct: 0,
    allSkillCdrPct: 0,
    magicCdrPct: 0,
    skillDmgPct,
    skillCdrPct,
    branchCounts: { arcane: 0, siphon: 0, conduit: 0 },
  };

  const seen = new Set<string>();
  for (const id of unlockedIds) {
    if (seen.has(id)) continue;
    const node = SKILL_TREE_NODE_MAP[id];
    if (!node) continue;
    seen.add(id);
    out.unlockedCount += 1;
    out.spentSp += node.spCost;
    out.branchCounts[node.branch] += 1;

    const e = node.effect;
    if (e.attackPower) out.attackPower += e.attackPower;
    if (e.critChance) out.critChance += e.critChance;
    if (e.maxHp) out.maxHp += e.maxHp;
    if (e.maxMp) out.maxMp += e.maxMp;
    if (e.mpRegenPerSec) out.mpRegenPerSec += e.mpRegenPerSec;
    if (e.moveSpeedPct) out.moveSpeedPct += e.moveSpeedPct;
    if (e.siphonPerHit) out.siphonPerHit += e.siphonPerHit;
    if (e.armorPct) out.armorPct += e.armorPct;
    if (e.pickupRadiusPct) out.pickupRadiusPct += e.pickupRadiusPct;
    if (e.boostCdrPct) out.boostCdrPct += e.boostCdrPct;
    if (e.allSkillDmgPct) out.allSkillDmgPct += e.allSkillDmgPct;
    if (e.allSkillCdrPct) out.allSkillCdrPct += e.allSkillCdrPct;
    if (e.magicCdrPct) out.magicCdrPct += e.magicCdrPct;

    if (e.skillDmgPct) {
      for (const [sid, val] of Object.entries(e.skillDmgPct)) {
        if (val) out.skillDmgPct[sid as CoreSkillId] += val;
      }
    }
    if (e.skillCdrPct) {
      for (const [sid, val] of Object.entries(e.skillCdrPct)) {
        if (val) out.skillCdrPct[sid as CoreSkillId] += val;
      }
    }
  }

  return out;
}
