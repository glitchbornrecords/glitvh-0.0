import {
  ActiveBoostKind,
  CoreSkillId,
  LevelUpDraftMode,
  MAX_ACTIVE_SKILLS,
  MAX_SYNERGIES_PER_SKILL,
  RARITY_META,
  RARITY_ORDER,
  RarityTier,
  RolledSynergyCard,
  SYNERGY_RARITY_CAPS,
  StarterRuneType,
  SynergyDef,
  SynergyEffectSpec,
} from './types';

/** Dedicated milestone levels that offer New Skill Unlock cards while below MAX_ACTIVE_SKILLS (5). Level 2 always upgrades your starter skill first. */
export const SKILL_UNLOCK_MILESTONE_LEVELS = [3, 5, 7, 9] as const;

function makeSkillSynergy(
  skill: CoreSkillId,
  category: 'Starter' | 'Magic' | 'Physical',
  id: string,
  title: string,
  description: string,
  synergyEffect: SynergyEffectSpec,
  opts?: {
    fixedRarity?: RarityTier;
    minLevel?: number;
    isMythicCapstone?: boolean;
  },
): SynergyDef {
  return {
    id,
    title,
    description,
    category,
    requiresSkill: skill,
    forbidsFlag: id,
    skillTag: skill,
    fixedRarity: opts?.isMythicCapstone ? 'Mythic' : opts?.fixedRarity,
    minLevel: opts?.isMythicCapstone ? (opts?.minLevel ?? 5) : opts?.minLevel,
    isMythicCapstone: opts?.isMythicCapstone,
    synergyEffect,
  };
}

/**
 * Expanded Glitchverse Synergy Catalog:
 * - Exclusive Starter Rune Lock: NO unlock cards for GlitchBolt or PhysicalStab (chosen once at run start!)
 * - 7 Unlockable Non-Starter Skills (subject to hard 5-skill run cap)
 * - 15 Distinct Synergies per Core Skill x 9 Skills = 135 Core-Skill Synergies
 *   (12 varied mechanical/tactical synergies + 3 unique Mythic capstones per skill)
 * - 4 Owned-Pair Cross-Skill Combos
 * - 42 Active Boost Cards (6 boosts x 7)
 * - 6 Core Stat Overflow Cards (fallback only when owned skills are maxed at 10/10)
 */
export const SYNERGY_CATALOG: SynergyDef[] = [
  // === 7 UNLOCKABLE NON-STARTER SKILLS (Max 5 active skills total including starter) ===
  {
    id: 'unlock_voidspark',
    title: 'Void Spark',
    description: 'Unlock chain lightning leaping across nearby foes with violet static.',
    category: 'Magic',
    forbidsFlag: 'has_VoidSpark',
    skillTag: 'VoidSpark',
    isSkillUnlock: true,
  },
  {
    id: 'unlock_emberhex',
    title: 'Ember Hex',
    description: 'Unlock delayed volatile fire runes detonating under dense clusters.',
    category: 'Magic',
    forbidsFlag: 'has_EmberHex',
    skillTag: 'EmberHex',
    isSkillUnlock: true,
  },
  {
    id: 'unlock_blight',
    title: 'Blight Orb',
    description: 'Unlock slow drifting corrosive orbs pulsing toxic waves through packs.',
    category: 'Magic',
    forbidsFlag: 'has_BlightOrb',
    skillTag: 'BlightOrb',
    isSkillUnlock: true,
  },
  {
    id: 'unlock_rift',
    title: 'Rift Pulse',
    description: 'Unlock expanding void shockwaves pushing back surrounding threats.',
    category: 'Magic',
    forbidsFlag: 'has_RiftPulse',
    skillTag: 'RiftPulse',
    isSkillUnlock: true,
  },
  {
    id: 'unlock_phantom_orbit',
    title: 'Phantom Orbit',
    description: 'Unlock spectral blades orbiting your GlitchBorn to shred close foes.',
    category: 'Magic',
    forbidsFlag: 'has_PhantomOrbit',
    skillTag: 'PhantomOrbit',
    isSkillUnlock: true,
  },
  {
    id: 'unlock_rivet',
    title: 'Rivet Shot',
    description: 'Unlock 0 MP piercing tungsten rivets with Mana Siphon on contact.',
    category: 'Physical',
    forbidsFlag: 'has_RivetShot',
    skillTag: 'RivetShot',
    isSkillUnlock: true,
  },
  {
    id: 'unlock_cable',
    title: 'Cable Lash',
    description: 'Unlock 0 MP wide industrial whip arcs with heavy knockback & Siphon.',
    category: 'Physical',
    forbidsFlag: 'has_CableLash',
    skillTag: 'CableLash',
    isSkillUnlock: true,
  },

  // =========================================================================
  // 1. GLITCH BOLT — 12 Varied Synergies + 3 Mythic Capstones (15 Total)
  // =========================================================================
  makeSkillSynergy('GlitchBolt', 'Starter', 'gb_overclock_bolt', 'Overclocked Capacitor', 'Glitch Bolt deals +16% damage and casts 10% faster.', { dmgPct: 16, cdrPct: 10 }),
  makeSkillSynergy('GlitchBolt', 'Starter', 'gb_twin_stream', 'Twin Glitch Bolts', 'Glitch Bolt fires +1 additional parallel arc bolt.', { extraProj: 1, dmgPct: 6 }, { fixedRarity: 'Rare', minLevel: 2 }),
  makeSkillSynergy('GlitchBolt', 'Starter', 'gb_phase_needle', 'Phase Needle', 'Glitch Bolt gains +1 pierce and +12% damage.', { pierce: 1, dmgPct: 12 }),
  makeSkillSynergy('GlitchBolt', 'Starter', 'gb_siphon_tap', 'Deep Siphon Tap', 'Glitch Bolt restores +1.4 bonus MP on hit and +10% damage.', { siphonBonus: 1.4, dmgPct: 10 }),
  makeSkillSynergy('GlitchBolt', 'Starter', 'gb_frost_static', 'Cryo Static Trail', 'Glitch Bolt chills foes for 1.6s (-30% move speed) and +14% DMG.', { slowSec: 1.6, dmgPct: 14 }),
  makeSkillSynergy('GlitchBolt', 'Starter', 'gb_precision_lens', 'Precision Lens', 'Glitch Bolt gains +14% Crit Chance and +22% Crit Damage.', { critChance: 14, critDamage: 22 }),
  makeSkillSynergy('GlitchBolt', 'Starter', 'gb_corrosive_arc', 'Corrosive Arc Coating', 'Glitch Bolt melts enemy armor and deals +15% damage.', { armorMelt: true, dmgPct: 15 }),
  makeSkillSynergy('GlitchBolt', 'Starter', 'gb_rapid_pulse', 'Rapid Pulse Trigger', 'Glitch Bolt fires 16% faster with +8% Crit Chance.', { cdrPct: 16, critChance: 8 }),
  makeSkillSynergy('GlitchBolt', 'Starter', 'gb_fork_splinter', 'Forked Splinters', 'Glitch Bolt splits into 2 mini-bolts on impact (+8% DMG).', { splitOnHit: true, dmgPct: 8 }, { fixedRarity: 'Epic', minLevel: 3 }),
  makeSkillSynergy('GlitchBolt', 'Starter', 'gb_shock_burst', 'Static Shockwave', 'Glitch Bolt kills detonate in a small electric blast (+12% DMG).', { explodeOnKill: true, dmgPct: 12 }, { fixedRarity: 'Rare' }),
  makeSkillSynergy('GlitchBolt', 'Starter', 'gb_stun_flicker', 'Neural Flicker', 'Glitch Bolt micro-stuns hit targets for 0.25s and +14% DMG.', { stunSec: 0.25, dmgPct: 14 }),
  makeSkillSynergy('GlitchBolt', 'Starter', 'gb_crimson_leech', 'Soul Siphon Beam', 'Glitch Bolt leeches +1.2 HP per hit and +12% damage.', { lifeSteal: 1.2, dmgPct: 12 }),
  // 3 Mythic Capstones for Glitch Bolt
  makeSkillSynergy('GlitchBolt', 'Starter', 'gb_mythic_prism_pierce', 'Prismatic Annihilation', 'MYTHIC: Glitch Bolt gains +3 pierce, +24% DMG, and guaranteed crits (70% base Lv1 Crit DMG; 100% gear/synergy Crit DMG).', { pierce: 3, guaranteeCrit: true, dmgPct: 24 }, { isMythicCapstone: true, minLevel: 5 }),
  makeSkillSynergy('GlitchBolt', 'Starter', 'gb_mythic_triple_cascade', 'Tri-Void Barrage', 'MYTHIC: Glitch Bolt fires +2 extra bolts, splits on hit, and +20% haste.', { extraProj: 2, splitOnHit: true, cdrPct: 20, dmgPct: 15 }, { isMythicCapstone: true, minLevel: 5 }),
  makeSkillSynergy('GlitchBolt', 'Starter', 'gb_mythic_echo_cannon', 'Resonance Rail-Bolt', 'MYTHIC: Glitch Bolt triggers echoing shock novas on hit and executes foes <14% HP.', { echoNova: true, executePct: 14, dmgPct: 28 }, { isMythicCapstone: true, minLevel: 6 }),

  // =========================================================================
  // 2. PHYSICAL STAB — 12 Varied Synergies + 3 Mythic Capstones (15 Total)
  // =========================================================================
  makeSkillSynergy('PhysicalStab', 'Starter', 'ps_honed_edge', 'Honed Obsidian Edge', 'Physical Stab deals +18% damage and +10% Crit Chance.', { dmgPct: 18, critChance: 10 }),
  makeSkillSynergy('PhysicalStab', 'Starter', 'ps_scrap_slash', 'Scrap Slash', 'Physical Stab widens into a 180-degree sweeping cleave (+18% DMG).', { wideArc: true, areaPct: 20, dmgPct: 18 }, { fixedRarity: 'Epic', minLevel: 2 }),
  makeSkillSynergy('PhysicalStab', 'Starter', 'ps_serrated_bleed', 'Serrated Gut-Ripper', 'Physical Stab inflicts deep bleed (45% DPS) and +12% damage.', { bleedDpsPct: 45, dmgPct: 12 }),
  makeSkillSynergy('PhysicalStab', 'Starter', 'ps_swift_wrist', 'Quicksilver Strikes', 'Physical Stab swings 16% faster with +10% Crit Damage.', { cdrPct: 16, critDamage: 10 }),
  makeSkillSynergy('PhysicalStab', 'Starter', 'ps_armor_rend', 'Iron-Breaker Thrust', 'Physical Stab shatters enemy armor and deals +16% damage.', { armorMelt: true, dmgPct: 16 }),
  makeSkillSynergy('PhysicalStab', 'Starter', 'ps_blood_thirst', 'Sanguine Cleave', 'Physical Stab restores +1.8 HP per hit and +12% damage.', { lifeSteal: 1.8, dmgPct: 12 }),
  makeSkillSynergy('PhysicalStab', 'Starter', 'ps_mana_reap', 'Rune-Drink Blade', 'Physical Stab siphons +1.8 bonus MP per target struck (+10% DMG).', { siphonBonus: 1.8, dmgPct: 10 }),
  makeSkillSynergy('PhysicalStab', 'Starter', 'ps_long_reach', 'Glaive Extension', 'Physical Stab gains +24% cleave reach and +14% damage.', { areaPct: 24, dmgPct: 14 }),
  makeSkillSynergy('PhysicalStab', 'Starter', 'ps_concussive_pommel', 'Pommel Shock', 'Physical Stab stuns struck enemies for 0.35s and +12% DMG.', { stunSec: 0.35, dmgPct: 12 }),
  makeSkillSynergy('PhysicalStab', 'Starter', 'ps_cull_weak', 'Mercy Finisher', 'Physical Stab executes non-boss foes below 12% HP (+14% DMG).', { executePct: 12, dmgPct: 14 }, { fixedRarity: 'Rare' }),
  makeSkillSynergy('PhysicalStab', 'Starter', 'ps_crimson_burst', 'Rupture Nova', 'Enemies slain by Physical Stab burst in a crimson shockwave (+12% DMG).', { explodeOnKill: true, dmgPct: 12 }, { fixedRarity: 'Rare' }),
  makeSkillSynergy('PhysicalStab', 'Starter', 'ps_twin_feint', 'Double-Strike Riposte', 'Physical Stab gains +18% Crit Chance and +26% Crit Damage.', { critChance: 18, critDamage: 26 }),
  // 3 Mythic Capstones for Physical Stab
  makeSkillSynergy('PhysicalStab', 'Starter', 'ps_mythic_whirlwind', 'Scrap Whirlwind', 'MYTHIC: Physical Stab cleaves 360 degrees (+22% DMG) with guaranteed crits (70% base Lv1 Crit DMG; scales 100% with Crit gear).', { whirlwind: true, guaranteeCrit: true, areaPct: 25, dmgPct: 22 }, { isMythicCapstone: true, minLevel: 5 }),
  makeSkillSynergy('PhysicalStab', 'Starter', 'ps_mythic_phantom_cleave', 'Phantom Twin-Blade', 'MYTHIC: Physical Stab strikes twice per swing and fires echoing shock novas.', { doubleCast: true, echoNova: true, dmgPct: 22 }, { isMythicCapstone: true, minLevel: 5 }),
  makeSkillSynergy('PhysicalStab', 'Starter', 'ps_mythic_soul_reaper', 'Abyssal Executioner', 'MYTHIC: Physical Stab executes foes <20% HP, leeches +4 HP, and +35% bleed DMG.', { executePct: 20, lifeSteal: 4, bleedDpsPct: 75, dmgPct: 26 }, { isMythicCapstone: true, minLevel: 6 }),

  // =========================================================================
  // 3. VOID SPARK — 12 Varied Synergies + 3 Mythic Capstones (15 Total)
  // =========================================================================
  makeSkillSynergy('VoidSpark', 'Magic', 'vs_arc_conductors', 'Arc Conductors', 'Void Spark gains +1 chain bounce and +14% damage.', { bounces: 1, dmgPct: 14 }),
  makeSkillSynergy('VoidSpark', 'Magic', 'vs_high_voltage', 'High-Voltage Coils', 'Void Spark deals +18% damage and +10% Crit Chance.', { dmgPct: 18, critChance: 10 }),
  makeSkillSynergy('VoidSpark', 'Magic', 'vs_static_jolt', 'Static Paralysis', 'Void Spark stuns struck foes for 0.4s and +12% damage.', { stunSec: 0.4, dmgPct: 12 }),
  makeSkillSynergy('VoidSpark', 'Magic', 'vs_rapid_discharge', 'Capacitor Cycle', 'Void Spark recharges 16% faster and +10% damage.', { cdrPct: 16, dmgPct: 10 }),
  makeSkillSynergy('VoidSpark', 'Magic', 'vs_wide_reach', 'Tesla Lattice', 'Void Spark jump range increases +25% and +1 bounce.', { areaPct: 25, bounces: 1 }),
  makeSkillSynergy('VoidSpark', 'Magic', 'vs_ion_melt', 'Ionized Armor Melt', 'Void Spark strips enemy resistance and deals +15% damage.', { armorMelt: true, dmgPct: 15 }),
  makeSkillSynergy('VoidSpark', 'Magic', 'vs_mana_feedback', 'Inductive Feedback', 'Void Spark refunds +1.2 MP per target shocked (+10% DMG).', { siphonBonus: 1.2, dmgPct: 10 }),
  makeSkillSynergy('VoidSpark', 'Magic', 'vs_forked_bolt', 'Forked Lightning', 'Void Spark splits an arc shard on impact and +12% DMG.', { splitOnHit: true, dmgPct: 12 }, { fixedRarity: 'Rare' }),
  makeSkillSynergy('VoidSpark', 'Magic', 'vs_crit_surge', 'Critical Arc Surge', 'Void Spark gains +16% Crit Chance and +28% Crit Damage.', { critChance: 16, critDamage: 28 }),
  makeSkillSynergy('VoidSpark', 'Magic', 'vs_chill_static', 'Sub-Zero Static', 'Void Spark slows shocked foes for 1.8s and +14% DMG.', { slowSec: 1.8, dmgPct: 14 }),
  makeSkillSynergy('VoidSpark', 'Magic', 'vs_overcharge_pop', 'Discharge Detonation', 'Foes slain by Void Spark erupt in an electric shockwave (+12% DMG).', { explodeOnKill: true, dmgPct: 12 }, { fixedRarity: 'Rare' }),
  makeSkillSynergy('VoidSpark', 'Magic', 'vs_static_overload', 'Static Overload', 'Void Spark jumps +2 extra times and stuns for 0.45s.', { bounces: 2, stunSec: 0.45, dmgPct: 12 }, { fixedRarity: 'Epic', minLevel: 3 }),
  // 3 Mythic Capstones for Void Spark
  makeSkillSynergy('VoidSpark', 'Magic', 'vs_mythic_solo_loop', 'Solo Loop Singularity', 'MYTHIC: Unused Void Spark jumps loop back onto solo bosses (+24% escalating DMG).', { soloLoop: true, bounces: 2, dmgPct: 26 }, { isMythicCapstone: true, minLevel: 5 }),
  makeSkillSynergy('VoidSpark', 'Magic', 'vs_mythic_storm_crown', 'Tempest Twin-Storm', 'MYTHIC: Void Spark fires twin chains (+18% DMG) with guaranteed crits (70% base Lv1 Crit DMG; scales 100% with Crit gear).', { doubleCast: true, guaranteeCrit: true, dmgPct: 18 }, { isMythicCapstone: true, minLevel: 5 }),
  makeSkillSynergy('VoidSpark', 'Magic', 'vs_mythic_nova_conduit', 'Thunderhead Collapse', 'MYTHIC: Every Void Spark strike triggers an echoing arc nova and executes <15% HP foes.', { echoNova: true, executePct: 15, dmgPct: 25 }, { isMythicCapstone: true, minLevel: 6 }),

  // =========================================================================
  // 4. EMBER HEX — 12 Varied Synergies + 3 Mythic Capstones (15 Total)
  // =========================================================================
  makeSkillSynergy('EmberHex', 'Magic', 'eh_volatile_cinders', 'Volatile Cinders', 'Ember Hex deals +18% blast damage and ignites 12% faster.', { dmgPct: 18, cdrPct: 12 }),
  makeSkillSynergy('EmberHex', 'Magic', 'eh_magma_bomb', 'Magma Bomb', 'Ember Hex widens +22% radius and melts enemy armor.', { areaPct: 22, armorMelt: true, dmgPct: 14 }, { fixedRarity: 'Epic', minLevel: 3 }),
  makeSkillSynergy('EmberHex', 'Magic', 'eh_searing_burn', 'Searing Pyre', 'Ember Hex applies a heavy scorch burn (55% DPS) and +12% DMG.', { bleedDpsPct: 55, dmgPct: 12 }),
  makeSkillSynergy('EmberHex', 'Magic', 'eh_quick_sigil', 'Hasty Ignition', 'Ember Hex recharges 18% faster and +10% Crit Chance.', { cdrPct: 18, critChance: 10 }),
  makeSkillSynergy('EmberHex', 'Magic', 'eh_ember_shrapnel', 'Molten Shrapnel', 'Ember Hex blasts fire radial cinder shards on detonation (+10% DMG).', { splitOnHit: true, dmgPct: 10 }, { fixedRarity: 'Rare' }),
  makeSkillSynergy('EmberHex', 'Magic', 'eh_concussive_blast', 'Tremor Hex', 'Ember Hex stuns blasted enemies for 0.45s and +14% DMG.', { stunSec: 0.45, dmgPct: 14 }),
  makeSkillSynergy('EmberHex', 'Magic', 'eh_solar_crit', 'Solar Flare Focus', 'Ember Hex gains +16% Crit Chance and +30% Crit Damage.', { critChance: 16, critDamage: 30 }),
  makeSkillSynergy('EmberHex', 'Magic', 'eh_ash_mire', 'Choking Ash Mire', 'Ember Hex slows survivors for 2.0s and expands +18% radius.', { slowSec: 2.0, areaPct: 18 }),
  makeSkillSynergy('EmberHex', 'Magic', 'eh_pyre_harvest', 'Cinder Siphon', 'Ember Hex refunds +1.5 MP per target blasted (+12% DMG).', { siphonBonus: 1.5, dmgPct: 12 }),
  makeSkillSynergy('EmberHex', 'Magic', 'eh_chain_cremation', 'Chain Cremation', 'Enemies slain by Ember Hex detonate in secondary fire blasts (+12% DMG).', { explodeOnKill: true, dmgPct: 12 }, { fixedRarity: 'Rare' }),
  makeSkillSynergy('EmberHex', 'Magic', 'eh_cauterize_heat', 'Cauterize Warmth', 'Ember Hex restores +2.0 HP per blast cast and +14% DMG.', { lifeSteal: 2.0, dmgPct: 14 }),
  makeSkillSynergy('EmberHex', 'Magic', 'eh_cinder_cull', 'Ashen Verdict', 'Ember Hex executes non-boss targets below 13% HP (+14% DMG).', { executePct: 13, dmgPct: 14 }),
  // 3 Mythic Capstones for Ember Hex
  makeSkillSynergy('EmberHex', 'Magic', 'eh_mythic_supernova', 'Supernova Core', 'MYTHIC: Ember Hex solar nova (+38% radius, +24% DMG) with guaranteed crits (70% base Lv1 Crit DMG; +35% Crit DMG).', { areaPct: 38, guaranteeCrit: true, critDamage: 35, dmgPct: 24 }, { isMythicCapstone: true, minLevel: 5 }),
  makeSkillSynergy('EmberHex', 'Magic', 'eh_mythic_twin_meteor', 'Twin Cataclysm', 'MYTHIC: Ember Hex drops a staggered secondary rune 0.6s later at a scattered offset (45% DMG) with echoing fire shockwaves.', { doubleCast: true, echoNova: true, dmgPct: 22 }, { isMythicCapstone: true, minLevel: 5 }),
  makeSkillSynergy('EmberHex', 'Magic', 'eh_mythic_hellfire_melt', 'Cremation Sovereign', 'MYTHIC: Ember Hex melts armor, scorches for 90% DPS, and chains explosions on every kill.', { armorMelt: true, bleedDpsPct: 90, explodeOnKill: true, dmgPct: 28 }, { isMythicCapstone: true, minLevel: 6 }),

  // =========================================================================
  // 5. BLIGHT ORB — 12 Varied Synergies + 3 Mythic Capstones (15 Total)
  // =========================================================================
  makeSkillSynergy('BlightOrb', 'Magic', 'bo_virulent_strain', 'Virulent Strain', 'Blight Orb deals +18% tick damage and expands +16% aura.', { dmgPct: 18, areaPct: 16 }),
  makeSkillSynergy('BlightOrb', 'Magic', 'bo_corrosive_blight', 'Corrosive Blight', 'Blight Orb melts enemy armor and deals +16% tick damage.', { armorMelt: true, dmgPct: 16 }, { fixedRarity: 'Epic', minLevel: 3 }),
  makeSkillSynergy('BlightOrb', 'Magic', 'bo_sludge_drag', 'Necrotic Mire', 'Blight Orb slows enemies inside by 35% for 2.2s (+12% DMG).', { slowSec: 2.2, dmgPct: 12 }),
  makeSkillSynergy('BlightOrb', 'Magic', 'bo_plague_spores', 'Spore Burst', 'Enemies slain near Blight Orb burst into toxic novas (+14% DMG).', { explodeOnKill: true, dmgPct: 14 }, { fixedRarity: 'Rare' }),
  makeSkillSynergy('BlightOrb', 'Magic', 'bo_rapid_culture', 'Accelerant Culture', 'Blight Orb launches 16% faster and pulses +12% harder.', { cdrPct: 16, dmgPct: 12 }),
  makeSkillSynergy('BlightOrb', 'Magic', 'bo_venom_bleed', 'Flesh-Eating Toxin', 'Blight Orb stacks lingering venom (50% DPS) and +10% DMG.', { bleedDpsPct: 50, dmgPct: 10 }),
  makeSkillSynergy('BlightOrb', 'Magic', 'bo_leech_mist', 'Parasitic Mist', 'Blight Orb siphons +1.0 HP per toxic pulse (+12% DMG).', { lifeSteal: 1.0, dmgPct: 12 }),
  makeSkillSynergy('BlightOrb', 'Magic', 'bo_acid_crit', 'Caustic Precision', 'Blight Orb gains +15% Crit Chance and +24% Crit Damage.', { critChance: 15, critDamage: 24 }),
  makeSkillSynergy('BlightOrb', 'Magic', 'bo_mana_rot', 'Essence Decay', 'Blight Orb siphons +1.0 MP per pulse hit (+12% DMG).', { siphonBonus: 1.0, dmgPct: 12 }),
  makeSkillSynergy('BlightOrb', 'Magic', 'bo_wide_cloud', 'Bloated Miasma', 'Blight Orb aura expands +26% and +12% tick damage.', { areaPct: 26, dmgPct: 12 }),
  makeSkillSynergy('BlightOrb', 'Magic', 'bo_nerve_toxin', 'Neurotoxin Haze', 'Blight Orb pulses micro-stun foes for 0.25s and +14% DMG.', { stunSec: 0.25, dmgPct: 14 }),
  makeSkillSynergy('BlightOrb', 'Magic', 'bo_spore_shards', 'Drifting Spores', 'Blight Orb releases homing spore splinters on tick (+10% DMG).', { splitOnHit: true, dmgPct: 10 }, { fixedRarity: 'Rare' }),
  // 3 Mythic Capstones for Blight Orb
  makeSkillSynergy('BlightOrb', 'Magic', 'bo_mythic_plague_cloud', 'Twin Plague Clouds', 'MYTHIC: Blight Orb launches twin massive toxic orbs (+35% aura, +26% tick DMG).', { extraProj: 1, areaPct: 35, dmgPct: 26 }, { isMythicCapstone: true, minLevel: 5 }),
  makeSkillSynergy('BlightOrb', 'Magic', 'bo_mythic_pandemic_nova', 'Pandemic Cascade', 'MYTHIC: Blight Orb kills erupt in huge spore explosions and execute foes <16% HP.', { explodeOnKill: true, echoNova: true, executePct: 16, dmgPct: 24 }, { isMythicCapstone: true, minLevel: 5 }),
  makeSkillSynergy('BlightOrb', 'Magic', 'bo_mythic_blight_lord', 'Sovereign Miasma', 'MYTHIC: Blight Orb melts armor, siphons HP/MP, and always crits (70% base Lv1 Crit DMG; scales 100% with Crit gear).', { guaranteeCrit: true, armorMelt: true, lifeSteal: 2.0, siphonBonus: 1.6, dmgPct: 18 }, { isMythicCapstone: true, minLevel: 6 }),

  // =========================================================================
  // 6. RIFT PULSE — 12 Varied Synergies + 3 Mythic Capstones (15 Total)
  // =========================================================================
  makeSkillSynergy('RiftPulse', 'Magic', 'rp_expanding_rift', 'Expanding Rift', 'Rift Pulse gains +22% blast radius and +16% damage.', { areaPct: 22, dmgPct: 16 }),
  makeSkillSynergy('RiftPulse', 'Magic', 'rp_singularity_pull', 'Singularity Gravity', 'Rift Pulse pulls enemies inward and stuns them for 0.55s.', { pullInward: true, stunSec: 0.55, dmgPct: 14 }, { fixedRarity: 'Epic', minLevel: 3 }),
  makeSkillSynergy('RiftPulse', 'Magic', 'rp_harmonic_cd', 'Harmonic Compression', 'Rift Pulse recharges 18% faster and deals +12% damage.', { cdrPct: 18, dmgPct: 12 }),
  makeSkillSynergy('RiftPulse', 'Magic', 'rp_void_shatter', 'Void Shatter', 'Rift Pulse melts enemy armor and deals +16% damage.', { armorMelt: true, dmgPct: 16 }),
  makeSkillSynergy('RiftPulse', 'Magic', 'rp_time_dilation', 'Time Dilation Field', 'Rift Pulse slows caught enemies for 2.4s and +14% DMG.', { slowSec: 2.4, dmgPct: 14 }),
  makeSkillSynergy('RiftPulse', 'Magic', 'rp_crit_fracture', 'Dimensional Fracture', 'Rift Pulse gains +16% Crit Chance and +28% Crit Damage.', { critChance: 16, critDamage: 28 }),
  makeSkillSynergy('RiftPulse', 'Magic', 'rp_rift_siphon', 'Rift Vacuum', 'Rift Pulse restores +1.6 MP per target caught (+10% DMG).', { siphonBonus: 1.6, dmgPct: 10 }),
  makeSkillSynergy('RiftPulse', 'Magic', 'rp_gravity_shards', 'Orbiting Debris', 'Rift Pulse fires radial void splinters outward (+12% DMG).', { splitOnHit: true, dmgPct: 12 }, { fixedRarity: 'Rare' }),
  makeSkillSynergy('RiftPulse', 'Magic', 'rp_implosion_pop', 'Collapsed Echo', 'Enemies slain by Rift Pulse implode in a shockwave (+14% DMG).', { explodeOnKill: true, dmgPct: 14 }, { fixedRarity: 'Rare' }),
  makeSkillSynergy('RiftPulse', 'Magic', 'rp_void_bleed', 'Spatial Shear', 'Rift Pulse shears foes for 50% bleed DPS and +12% DMG.', { bleedDpsPct: 50, dmgPct: 12 }),
  makeSkillSynergy('RiftPulse', 'Magic', 'rp_aegis_wave', 'Barrier Pulse', 'Rift Pulse restores +2.2 HP on cast and +14% damage.', { lifeSteal: 2.2, dmgPct: 14 }),
  makeSkillSynergy('RiftPulse', 'Magic', 'rp_void_cull', 'Null-Space Erasure', 'Rift Pulse executes non-boss targets below 14% HP (+12% DMG).', { executePct: 14, dmgPct: 12 }),
  // 3 Mythic Capstones for Rift Pulse
  makeSkillSynergy('RiftPulse', 'Magic', 'rp_mythic_twin_collapse', 'Event Horizon Twin', 'MYTHIC: Rift Pulse pulls foes inward then fires a second inverted nova (+28% DMG).', { pullInward: true, doubleCast: true, echoNova: true, dmgPct: 28 }, { isMythicCapstone: true, minLevel: 5 }),
  makeSkillSynergy('RiftPulse', 'Magic', 'rp_mythic_abyssal_ring', 'Abyssal Super-Ring', 'MYTHIC: Rift Pulse expands +42% radius, stuns 0.75s, and always crits (70% base Lv1 Crit DMG; scales 100% with Crit gear).', { areaPct: 42, guaranteeCrit: true, stunSec: 0.75, dmgPct: 20 }, { isMythicCapstone: true, minLevel: 5 }),
  makeSkillSynergy('RiftPulse', 'Magic', 'rp_mythic_void_eraser', 'Zero-Point Erasure', 'MYTHIC: Rift Pulse executes foes <18% HP, melts armor, and shaves 22% cooldown.', { executePct: 18, armorMelt: true, cdrPct: 22, dmgPct: 28 }, { isMythicCapstone: true, minLevel: 6 }),

  // =========================================================================
  // 7. PHANTOM ORBIT — 12 Varied Synergies + 3 Mythic Capstones (15 Total)
  // =========================================================================
  makeSkillSynergy('PhantomOrbit', 'Magic', 'po_extra_blade', 'Spectral Forging', 'Phantom Orbit summons +1 orbiting blade and +12% damage.', { extraBlades: 1, dmgPct: 12 }),
  makeSkillSynergy('PhantomOrbit', 'Magic', 'po_orbit_surge', 'Orbit Surge', 'Phantom Orbit summons +2 blades and +28% spin speed.', { extraBlades: 2, spinSpeedPct: 28, dmgPct: 10 }, { fixedRarity: 'Epic', minLevel: 3 }),
  makeSkillSynergy('PhantomOrbit', 'Magic', 'po_razor_spin', 'Turbo Gyro-Ring', 'Phantom Orbit spins +32% faster and deals +16% damage.', { spinSpeedPct: 32, dmgPct: 16 }),
  makeSkillSynergy('PhantomOrbit', 'Magic', 'po_wide_halo', 'Expanded Halo', 'Phantom Orbit radius expands +24% and +14% damage.', { areaPct: 24, dmgPct: 14 }),
  makeSkillSynergy('PhantomOrbit', 'Magic', 'po_spectral_bleed', 'Ghost-Steel Edge', 'Phantom Orbit blades apply 45% bleed DPS and +12% DMG.', { bleedDpsPct: 45, dmgPct: 12 }),
  makeSkillSynergy('PhantomOrbit', 'Magic', 'po_chill_ring', 'Frostbound Blades', 'Phantom Orbit chills struck enemies for 1.8s and +14% DMG.', { slowSec: 1.8, dmgPct: 14 }),
  makeSkillSynergy('PhantomOrbit', 'Magic', 'po_crit_halo', 'Precision Halo', 'Phantom Orbit gains +15% Crit Chance and +26% Crit Damage.', { critChance: 15, critDamage: 26 }),
  makeSkillSynergy('PhantomOrbit', 'Magic', 'po_armor_shred', 'Shredding Orbit', 'Phantom Orbit melts enemy armor and deals +15% damage.', { armorMelt: true, dmgPct: 15 }),
  makeSkillSynergy('PhantomOrbit', 'Magic', 'po_mana_halo', 'Siphoning Ring', 'Phantom Orbit restores +1.0 MP per blade contact (+10% DMG).', { siphonBonus: 1.0, dmgPct: 10 }),
  makeSkillSynergy('PhantomOrbit', 'Magic', 'po_vampiric_ring', 'Soul-Feeder Ring', 'Phantom Orbit leeches +1.2 HP per blade hit (+12% DMG).', { lifeSteal: 1.2, dmgPct: 12 }),
  makeSkillSynergy('PhantomOrbit', 'Magic', 'po_shatter_kill', 'Phantom Shatter', 'Foes slain by Phantom Orbit burst in a spectral ring (+12% DMG).', { explodeOnKill: true, dmgPct: 12 }, { fixedRarity: 'Rare' }),
  makeSkillSynergy('PhantomOrbit', 'Magic', 'po_stagger_blades', 'Impact Blades', 'Phantom Orbit blades micro-stun foes for 0.25s and +14% DMG.', { stunSec: 0.25, dmgPct: 14 }),
  // 3 Mythic Capstones for Phantom Orbit
  makeSkillSynergy('PhantomOrbit', 'Magic', 'po_mythic_spectral_nova', 'Spectral Nova Ring', 'MYTHIC: Phantom Orbit adds +2 blades and periodically unleashes piercing spectral novas.', { extraBlades: 2, echoNova: true, spinSpeedPct: 35, dmgPct: 26 }, { isMythicCapstone: true, minLevel: 5 }),
  makeSkillSynergy('PhantomOrbit', 'Magic', 'po_mythic_sawstorm', 'Infinite Guillotine', 'MYTHIC: Phantom Orbit melts armor, spins +45% faster, and always crits (70% base Lv1 Crit DMG; scales 100% with Crit gear).', { guaranteeCrit: true, armorMelt: true, spinSpeedPct: 45, dmgPct: 18 }, { isMythicCapstone: true, minLevel: 5 }),
  makeSkillSynergy('PhantomOrbit', 'Magic', 'po_mythic_wraith_reap', 'Wraith Sovereign Halo', 'MYTHIC: Phantom Orbit executes foes <16% HP, leeches +2.5 HP, and fires splinters on hit.', { executePct: 16, lifeSteal: 2.5, splitOnHit: true, dmgPct: 26 }, { isMythicCapstone: true, minLevel: 6 }),

  // =========================================================================
  // 8. RIVET SHOT — 12 Varied Synergies + 3 Mythic Capstones (15 Total)
  // =========================================================================
  makeSkillSynergy('RivetShot', 'Physical', 'rs_tungsten_pierce', 'Tungsten Rivets', 'Rivet Shot gains +1 pierce and +16% damage.', { pierce: 1, dmgPct: 16 }),
  makeSkillSynergy('RivetShot', 'Physical', 'rs_twin_barrels', 'Twin Rivet Loader', 'Rivet Shot fires +1 additional parallel rivet (+6% DMG).', { extraProj: 1, dmgPct: 6 }, { fixedRarity: 'Rare', minLevel: 2 }),
  makeSkillSynergy('RivetShot', 'Physical', 'rs_railgun_crit', 'Railgun Rivets', 'Rivet Shot gains +22% Crit Chance and +30% Crit Damage.', { critChance: 22, critDamage: 30 }, { fixedRarity: 'Epic', minLevel: 3 }),
  makeSkillSynergy('RivetShot', 'Physical', 'rs_rapid_feed', 'Pneumatic Feeder', 'Rivet Shot fires 16% faster and deals +12% damage.', { cdrPct: 16, dmgPct: 12 }),
  makeSkillSynergy('RivetShot', 'Physical', 'rs_barbed_spike', 'Barbed Spikes', 'Rivet Shot inflicts 50% bleed DPS and +12% damage.', { bleedDpsPct: 50, dmgPct: 12 }),
  makeSkillSynergy('RivetShot', 'Physical', 'rs_armor_piercer', 'Depleted Iron Core', 'Rivet Shot melts enemy armor and gains +1 pierce.', { armorMelt: true, pierce: 1, dmgPct: 10 }),
  makeSkillSynergy('RivetShot', 'Physical', 'rs_shrapnel_split', 'Fragmentation Tip', 'Rivet Shot splits into shrapnel spikes on impact (+10% DMG).', { splitOnHit: true, dmgPct: 10 }, { fixedRarity: 'Rare' }),
  makeSkillSynergy('RivetShot', 'Physical', 'rs_siphon_bolt', 'Magnetic Siphon', 'Rivet Shot siphons +1.6 bonus MP per hit (+10% DMG).', { siphonBonus: 1.6, dmgPct: 10 }),
  makeSkillSynergy('RivetShot', 'Physical', 'rs_heavy_slug', 'Stopping Power', 'Rivet Shot stuns pierced targets for 0.35s and +16% DMG.', { stunSec: 0.35, dmgPct: 16 }),
  makeSkillSynergy('RivetShot', 'Physical', 'rs_crippling_nail', 'Crippling Nail', 'Rivet Shot slows struck enemies for 2.0s and +14% DMG.', { slowSec: 2.0, dmgPct: 14 }),
  makeSkillSynergy('RivetShot', 'Physical', 'rs_detonator_pin', 'Explosive Rivet', 'Foes slain by Rivet Shot explode in metallic shrapnel (+12% DMG).', { explodeOnKill: true, dmgPct: 12 }, { fixedRarity: 'Rare' }),
  makeSkillSynergy('RivetShot', 'Physical', 'rs_cull_spike', 'Kill-Confirm Bolt', 'Rivet Shot executes non-boss targets below 13% HP (+14% DMG).', { executePct: 13, dmgPct: 14 }),
  // 3 Mythic Capstones for Rivet Shot
  makeSkillSynergy('RivetShot', 'Physical', 'rs_mythic_hypersonic', 'Hypersonic Rail-Volley', 'MYTHIC: Rivet Shot gains +3 pierce, armor melt, +22% DMG, and guaranteed crits (70% base Lv1 Crit DMG; scales 100% with Crit gear).', { pierce: 3, guaranteeCrit: true, armorMelt: true, dmgPct: 22 }, { isMythicCapstone: true, minLevel: 5 }),
  makeSkillSynergy('RivetShot', 'Physical', 'rs_mythic_gatling_spread', 'Tri-Spike Barrage', 'MYTHIC: Rivet Shot fires +2 extra spikes, splits on hit, and fires 20% faster.', { extraProj: 2, splitOnHit: true, cdrPct: 20, dmgPct: 18 }, { isMythicCapstone: true, minLevel: 5 }),
  makeSkillSynergy('RivetShot', 'Physical', 'rs_mythic_rail_nova', 'Shock-Rail Execution', 'MYTHIC: Rivet Shot triggers shock novas on hit and executes foes <18% HP.', { echoNova: true, executePct: 18, dmgPct: 26 }, { isMythicCapstone: true, minLevel: 6 }),

  // =========================================================================
  // 9. CABLE LASH — 12 Varied Synergies + 3 Mythic Capstones (15 Total)
  // =========================================================================
  makeSkillSynergy('CableLash', 'Physical', 'cl_braided_copper', 'Braided Copper', 'Cable Lash gains +22% whip reach and +16% damage.', { areaPct: 22, dmgPct: 16 }),
  makeSkillSynergy('CableLash', 'Physical', 'cl_high_voltage', 'High-Voltage Lash', 'Cable Lash stuns whipped foes for 0.65s and deals +18% DMG.', { stunSec: 0.65, dmgPct: 18 }, { fixedRarity: 'Epic', minLevel: 3 }),
  makeSkillSynergy('CableLash', 'Physical', 'cl_arc_tether', 'Arc Tether', 'Cable Lash arcs lightning to +2 nearby foes (+12% DMG).', { arcChain: 2, dmgPct: 12 }, { fixedRarity: 'Rare', minLevel: 2 }),
  makeSkillSynergy('CableLash', 'Physical', 'cl_snap_recoil', 'Snap-Back Coil', 'Cable Lash lashes 16% faster and deals +14% damage.', { cdrPct: 16, dmgPct: 14 }),
  makeSkillSynergy('CableLash', 'Physical', 'cl_razor_wire', 'Barbed Wire Core', 'Cable Lash inflicts 50% bleed DPS and +12% damage.', { bleedDpsPct: 50, dmgPct: 12 }),
  makeSkillSynergy('CableLash', 'Physical', 'cl_armor_strip', 'Wire-Stripper Snap', 'Cable Lash melts enemy armor and deals +15% damage.', { armorMelt: true, dmgPct: 15 }),
  makeSkillSynergy('CableLash', 'Physical', 'cl_crit_crack', 'Sonic Crack', 'Cable Lash gains +16% Crit Chance and +28% Crit Damage.', { critChance: 16, critDamage: 28 }),
  makeSkillSynergy('CableLash', 'Physical', 'cl_snare_coil', 'Snaring Coil', 'Cable Lash slows lashed foes for 2.2s and +14% DMG.', { slowSec: 2.2, dmgPct: 14 }),
  makeSkillSynergy('CableLash', 'Physical', 'cl_mana_draw', 'Live-Wire Siphon', 'Cable Lash siphons +1.8 bonus MP per struck foe (+10% DMG).', { siphonBonus: 1.8, dmgPct: 10 }),
  makeSkillSynergy('CableLash', 'Physical', 'cl_blood_whip', 'Vampiric Coil', 'Cable Lash restores +1.8 HP per target hit (+12% DMG).', { lifeSteal: 1.8, dmgPct: 12 }),
  makeSkillSynergy('CableLash', 'Physical', 'cl_short_circuit', 'Short-Circuit Pop', 'Enemies slain by Cable Lash detonate in a shock blast (+14% DMG).', { explodeOnKill: true, dmgPct: 14 }, { fixedRarity: 'Rare' }),
  makeSkillSynergy('CableLash', 'Physical', 'cl_cull_snap', 'Execution Snap', 'Cable Lash executes non-boss targets below 13% HP (+14% DMG).', { executePct: 13, dmgPct: 14 }),
  // 3 Mythic Capstones for Cable Lash
  makeSkillSynergy('CableLash', 'Physical', 'cl_mythic_twin_whip', 'Twin-Coil Storm', 'MYTHIC: Cable Lash snaps twice in rapid succession and chains to +3 nearby foes.', { doubleCast: true, arcChain: 3, dmgPct: 24 }, { isMythicCapstone: true, minLevel: 5 }),
  makeSkillSynergy('CableLash', 'Physical', 'cl_mythic_360_cyclone', 'Cataclysmic Cyclone', 'MYTHIC: Cable Lash sweeps 360 degrees (+32% reach, +22% DMG) with guaranteed crits (70% base Lv1 Crit DMG; scales 100% with Crit gear).', { whirlwind: true, guaranteeCrit: true, areaPct: 32, dmgPct: 22 }, { isMythicCapstone: true, minLevel: 5 }),
  makeSkillSynergy('CableLash', 'Physical', 'cl_mythic_thunder_reap', 'Voltaic Executioner', 'MYTHIC: Cable Lash unleashes echoing shock novas, melts armor, and executes <18% HP foes.', { echoNova: true, armorMelt: true, executePct: 18, dmgPct: 26 }, { isMythicCapstone: true, minLevel: 6 }),

  // === 12 OWNED-PAIR CROSS-SKILL COMBOS (Hybrid & Multi-School Build-Craft) ===
  {
    id: 'combo_thermal_shock',
    title: 'Thermal Shock',
    description: 'COMBO: Ember Hex blasts automatically discharge a free echoing Void Spark.',
    category: 'Combo',
    fixedRarity: 'Epic',
    requiresSkill: 'EmberHex',
    requiresSecondSkill: 'VoidSpark',
    forbidsFlag: 'combo_thermal_shock',
  },
  {
    id: 'combo_blight_ignition',
    title: 'Blight Ignition',
    description: 'COMBO: Ember Hex ignites Blight fumes for +35% damage and armor melt.',
    category: 'Combo',
    fixedRarity: 'Epic',
    requiresSkill: 'EmberHex',
    requiresSecondSkill: 'BlightOrb',
    forbidsFlag: 'combo_blight_ignition',
  },
  {
    id: 'combo_static_orbit',
    title: 'Static Orbit',
    description: 'COMBO: Void Spark gains +2 bounces and Phantom Orbit deals +25% damage.',
    category: 'Combo',
    fixedRarity: 'Epic',
    requiresSkill: 'VoidSpark',
    requiresSecondSkill: 'PhantomOrbit',
    forbidsFlag: 'combo_static_orbit',
  },
  {
    id: 'combo_siphon_conduit',
    title: 'Siphon Conduit',
    description: 'COMBO: Physical Stab siphons +50% MP and shaves 0.25s off Active Boost CD.',
    category: 'Combo',
    fixedRarity: 'Rare',
    requiresSkill: 'PhysicalStab',
    forbidsFlag: 'combo_siphon_conduit',
  },
  {
    id: 'combo_voltaic_rivets',
    title: 'Voltaic Rivets',
    description: 'COMBO: Rivet Shot arcs Void Spark lightning (46% DMG) on pierce (+16% Rivet & Void Spark DMG).',
    category: 'Combo',
    fixedRarity: 'Epic',
    requiresSkill: 'RivetShot',
    requiresSecondSkill: 'VoidSpark',
    forbidsFlag: 'combo_voltaic_rivets',
  },
  {
    id: 'combo_searing_lash',
    title: 'Searing Lash',
    description: 'COMBO: Cable Lash melts armor (+20% base & +24% hit DMG) and scorches lashed foes for 2.8s.',
    category: 'Combo',
    fixedRarity: 'Epic',
    requiresSkill: 'CableLash',
    requiresSecondSkill: 'EmberHex',
    forbidsFlag: 'combo_searing_lash',
  },
  {
    id: 'combo_venom_blades',
    title: 'Venomous Halo',
    description: 'COMBO: Phantom Orbit blades melt armor and inflict +26% venom bleed DPS (+18% Blight Orb DMG).',
    category: 'Combo',
    fixedRarity: 'Epic',
    requiresSkill: 'PhantomOrbit',
    requiresSecondSkill: 'BlightOrb',
    forbidsFlag: 'combo_venom_blades',
  },
  {
    id: 'combo_gravity_shatter',
    title: 'Gravity Shatter',
    description: 'COMBO: Rift Pulse exposes nearby foes so Physical Stab deals +32% Crit cleave DMG.',
    category: 'Combo',
    fixedRarity: 'Epic',
    requiresSkill: 'RiftPulse',
    requiresSecondSkill: 'PhysicalStab',
    forbidsFlag: 'combo_gravity_shatter',
  },
  {
    id: 'combo_corrosive_bolts',
    title: 'Corrosive Bolts',
    description: 'COMBO: Glitch Bolt melts armor (+18% Bolt DMG) and bursts a corrosive acid splash (45% DMG) on crit.',
    category: 'Combo',
    fixedRarity: 'Epic',
    requiresSkill: 'GlitchBolt',
    requiresSecondSkill: 'BlightOrb',
    forbidsFlag: 'combo_corrosive_bolts',
  },
  {
    id: 'combo_arcane_guillotine',
    title: 'Arcane Guillotine',
    description: 'COMBO: Cable Lash accelerates Phantom Orbit spin +40% and adds +22% Lash DMG.',
    category: 'Combo',
    fixedRarity: 'Epic',
    requiresSkill: 'PhantomOrbit',
    requiresSecondSkill: 'CableLash',
    forbidsFlag: 'combo_arcane_guillotine',
  },
  {
    id: 'combo_plague_rail',
    title: 'Plague Rail',
    description: 'COMBO: Rivet Shot melts armor (+18% Rivet DMG) and bursts corrosive shrapnel (36% DMG) around pierced foes.',
    category: 'Combo',
    fixedRarity: 'Epic',
    requiresSkill: 'RivetShot',
    requiresSecondSkill: 'BlightOrb',
    forbidsFlag: 'combo_plague_rail',
  },
  {
    id: 'combo_singularity_surge',
    title: 'Singularity Surge',
    description: 'COMBO: Rift Pulse discharges cascading Void Spark chains (+20% Pulse DMG & +1 Void Spark bounce).',
    category: 'Combo',
    fixedRarity: 'Epic',
    requiresSkill: 'RiftPulse',
    requiresSecondSkill: 'VoidSpark',
    forbidsFlag: 'combo_singularity_surge',
  },

  // === 6 CORE STAT OVERFLOW CARDS (Fallback when owned skills are maxed) ===
  {
    id: 'boost_starter',
    title: 'Runic Resonance',
    description: 'Boosts your Starter Rune damage by +{PCT}%.',
    category: 'CoreStat',
    repeatable: true,
  },
  {
    id: 'boost_mana_regen',
    title: 'Mana Reservoir',
    description: '+{MP_REG} MP/s Regen and +{FLAT} Max MP.',
    category: 'CoreStat',
    repeatable: true,
  },
  {
    id: 'boost_atk_power',
    title: 'Glitch Amplifier',
    description: '+{ATK} Physical and Magic Attack Power.',
    category: 'CoreStat',
    repeatable: true,
  },
  {
    id: 'boost_vitality',
    title: 'Obsidian Plating',
    description: '+{HP} Max HP and heal 25% HP immediately.',
    category: 'CoreStat',
    repeatable: true,
  },
  {
    id: 'boost_haste',
    title: 'Clock-Cycle Haste',
    description: '+{PCT_SMALL}% Attack Speed and +5% Move Speed.',
    category: 'CoreStat',
    repeatable: true,
  },
  {
    id: 'boost_crit_matrix',
    title: 'Precision Matrix',
    description: '+{CRIT}% Crit Chance and +{PCT_SMALL}% Crit Damage.',
    category: 'CoreStat',
    repeatable: true,
  },

  // === 42 ACTIVE BOOST SYNERGIES (6 boosts x 7) ===
  { id: 'ab_crimson_common', title: 'Sharpened Shards', description: 'Crimson Bolt: +20% DMG & +2 bolts.', category: 'ActiveBoost', fixedRarity: 'Common', requiresBoost: 'CrimsonBolt', forbidsFlag: 'ab_crimson_common', skillTag: 'CrimsonBolt' },
  { id: 'ab_crimson_uncommon', title: 'Quick Draw Chamber', description: 'Crimson Bolt: -1.0s CD & +12% crit burst.', category: 'ActiveBoost', fixedRarity: 'Uncommon', requiresBoost: 'CrimsonBolt', forbidsFlag: 'ab_crimson_uncommon', skillTag: 'CrimsonBolt' },
  { id: 'ab_crimson_rare', title: 'Hemorrhage Bolts', description: 'Crimson Bolt: applies armor melt and +25% boss DMG.', category: 'ActiveBoost', fixedRarity: 'Rare', requiresBoost: 'CrimsonBolt', forbidsFlag: 'ab_crimson_rare', skillTag: 'CrimsonBolt' },
  { id: 'ab_crimson_epic', title: 'Ricochet Volley', description: 'Crimson Bolt: splits +2 extra shards on volley.', category: 'ActiveBoost', fixedRarity: 'Epic', requiresBoost: 'CrimsonBolt', forbidsFlag: 'ab_crimson_epic', skillTag: 'CrimsonBolt' },
  { id: 'mastery_crimson_storm', title: 'Crimson Storm Mastery', description: 'Crimson Bolt: +30% DMG & -25% MP/CD.', category: 'ActiveBoost', fixedRarity: 'Epic', minLevel: 4, requiresBoost: 'CrimsonBolt', forbidsFlag: 'mastery_crimson_storm', skillTag: 'CrimsonBolt' },
  { id: 'ab_crimson_legendary', title: 'Sanguine Barrage', description: 'Crimson Bolt: fires a second staggered fan 0.35s later.', category: 'ActiveBoost', fixedRarity: 'Legendary', minLevel: 5, requiresBoost: 'CrimsonBolt', forbidsFlag: 'ab_crimson_legendary', skillTag: 'CrimsonBolt' },
  { id: 'ab_crimson_mythic', title: 'Blood Moon Execution', description: 'Tethered 190% burst, executes <18% HP chaff, -30% CD on boss hit.', category: 'ActiveBoost', fixedRarity: 'Mythic', minLevel: 6, requiresBoost: 'CrimsonBolt', forbidsFlag: 'ab_crimson_mythic', skillTag: 'CrimsonBolt' },

  { id: 'ab_arc_common', title: 'High-Amp Arc', description: 'Glitch Arc: +20% DMG & +2 chain jumps.', category: 'ActiveBoost', fixedRarity: 'Common', requiresBoost: 'GlitchArc', forbidsFlag: 'ab_arc_common', skillTag: 'GlitchArc' },
  { id: 'ab_arc_uncommon', title: 'Capacitor Discharge', description: 'Glitch Arc: -1.2s CD & +0.3s stun duration.', category: 'ActiveBoost', fixedRarity: 'Uncommon', requiresBoost: 'GlitchArc', forbidsFlag: 'ab_arc_uncommon', skillTag: 'GlitchArc' },
  { id: 'ab_arc_rare', title: 'Conductive Field', description: 'Glitch Arc: +45% jump range & applies armor melt.', category: 'ActiveBoost', fixedRarity: 'Rare', requiresBoost: 'GlitchArc', forbidsFlag: 'ab_arc_rare', skillTag: 'GlitchArc' },
  { id: 'ab_arc_epic', title: 'Forked Surge', description: 'Glitch Arc: splits every 3rd jump & triggers a free Void Spark.', category: 'ActiveBoost', fixedRarity: 'Epic', requiresBoost: 'GlitchArc', forbidsFlag: 'ab_arc_epic', skillTag: 'GlitchArc' },
  { id: 'mastery_glitch_surge', title: 'Glitch Surge Mastery', description: 'Glitch Arc: +30% DMG & -25% MP/CD.', category: 'ActiveBoost', fixedRarity: 'Epic', minLevel: 4, requiresBoost: 'GlitchArc', forbidsFlag: 'mastery_glitch_surge', skillTag: 'GlitchArc' },
  { id: 'ab_arc_legendary', title: 'Storm Pylon', description: 'Glitch Arc: leaves a 4s pulsing obelisk zapping nearby foes.', category: 'ActiveBoost', fixedRarity: 'Legendary', minLevel: 5, requiresBoost: 'GlitchArc', forbidsFlag: 'ab_arc_legendary', skillTag: 'GlitchArc' },
  { id: 'ab_arc_mythic', title: 'Singularity Arc', description: 'Unused jumps repeatedly slam solo bosses (+10% escalating/hit).', category: 'ActiveBoost', fixedRarity: 'Mythic', minLevel: 6, requiresBoost: 'GlitchArc', forbidsFlag: 'ab_arc_mythic', skillTag: 'GlitchArc' },

  { id: 'ab_saw_common', title: 'Serrated Teeth', description: 'Orbital Saw: +20% blade DMG & +1.0s duration.', category: 'ActiveBoost', fixedRarity: 'Common', requiresBoost: 'OrbitalSaw', forbidsFlag: 'ab_saw_common', skillTag: 'OrbitalSaw' },
  { id: 'ab_saw_uncommon', title: 'High-RPM Motor', description: 'Orbital Saw: +35% spin speed & -1.2s CD.', category: 'ActiveBoost', fixedRarity: 'Uncommon', requiresBoost: 'OrbitalSaw', forbidsFlag: 'ab_saw_uncommon', skillTag: 'OrbitalSaw' },
  { id: 'ab_saw_rare', title: 'Twin Buzz Ring', description: 'Orbital Saw: +2 saws & +0.8m ring radius.', category: 'ActiveBoost', fixedRarity: 'Rare', requiresBoost: 'OrbitalSaw', forbidsFlag: 'ab_saw_rare', skillTag: 'OrbitalSaw' },
  { id: 'ab_saw_epic', title: 'Shredder Sparks', description: 'Orbital Saw: crits melt armor and siphon +2 MP per kill.', category: 'ActiveBoost', fixedRarity: 'Epic', requiresBoost: 'OrbitalSaw', forbidsFlag: 'ab_saw_epic', skillTag: 'OrbitalSaw' },
  { id: 'mastery_saw_overdrive', title: 'Saw Overdrive Mastery', description: 'Orbital Saw: +30% DMG, +0.5m radius & -25% MP/CD.', category: 'ActiveBoost', fixedRarity: 'Epic', minLevel: 4, requiresBoost: 'OrbitalSaw', forbidsFlag: 'mastery_saw_overdrive', skillTag: 'OrbitalSaw' },
  { id: 'ab_saw_legendary', title: 'Boomerang Blades', description: 'Orbital Saw: launches 6 piercing boomerang saws on expiry.', category: 'ActiveBoost', fixedRarity: 'Legendary', minLevel: 5, requiresBoost: 'OrbitalSaw', forbidsFlag: 'ab_saw_legendary', skillTag: 'OrbitalSaw' },
  { id: 'ab_saw_mythic', title: 'Sawstorm Guillotine', description: 'Double counter-rotating saw rings dealing 1.75x DMG to bosses.', category: 'ActiveBoost', fixedRarity: 'Mythic', minLevel: 6, requiresBoost: 'OrbitalSaw', forbidsFlag: 'ab_saw_mythic', skillTag: 'OrbitalSaw' },

  { id: 'ab_acid_common', title: 'Concentrated Bile', description: 'Acid Mist: +25% tick DMG & +1.0s duration.', category: 'ActiveBoost', fixedRarity: 'Common', requiresBoost: 'AcidMist', forbidsFlag: 'ab_acid_common', skillTag: 'AcidMist' },
  { id: 'ab_acid_uncommon', title: 'Pressurized Vent', description: 'Acid Mist: +25% radius & -5 MP cost.', category: 'ActiveBoost', fixedRarity: 'Uncommon', requiresBoost: 'AcidMist', forbidsFlag: 'ab_acid_uncommon', skillTag: 'AcidMist' },
  { id: 'ab_acid_rare', title: 'Sludge Mire', description: 'Acid Mist: slows enemies by 35% and melts armor.', category: 'ActiveBoost', fixedRarity: 'Rare', requiresBoost: 'AcidMist', forbidsFlag: 'ab_acid_rare', skillTag: 'AcidMist' },
  { id: 'ab_acid_epic', title: 'Volatile Vapors', description: 'Acid Mist: ignites zone for 110% MATK burst & +0.5s duration.', category: 'ActiveBoost', fixedRarity: 'Epic', requiresBoost: 'AcidMist', forbidsFlag: 'ab_acid_epic', skillTag: 'AcidMist' },
  { id: 'mastery_acid_deluge', title: 'Acid Deluge Mastery', description: 'Acid Mist: +30% tick, +20% radius & -25% MP/CD.', category: 'ActiveBoost', fixedRarity: 'Epic', minLevel: 4, requiresBoost: 'AcidMist', forbidsFlag: 'mastery_acid_deluge', skillTag: 'AcidMist' },
  { id: 'ab_acid_legendary', title: 'Caustic Bloom', description: 'Enemies dying in Acid Mist explode for 125% corrosive AoE.', category: 'ActiveBoost', fixedRarity: 'Legendary', minLevel: 5, requiresBoost: 'AcidMist', forbidsFlag: 'ab_acid_legendary', skillTag: 'AcidMist' },
  { id: 'ab_acid_mythic', title: 'Plague Reactor', description: 'Spawns 3 linked mist zones siphoning HP/MP + guaranteed crits.', category: 'ActiveBoost', fixedRarity: 'Mythic', minLevel: 6, requiresBoost: 'AcidMist', forbidsFlag: 'ab_acid_mythic', skillTag: 'AcidMist' },

  { id: 'ab_shard_common', title: 'Jagged Obsidian', description: 'Feed Shard: +22% spike DMG & +1.0m shrapnel radius.', category: 'ActiveBoost', fixedRarity: 'Common', requiresBoost: 'FeedShard', forbidsFlag: 'ab_shard_common', skillTag: 'FeedShard' },
  { id: 'ab_shard_uncommon', title: 'Quick Impale', description: 'Feed Shard: -1.5s CD & -6 MP cost.', category: 'ActiveBoost', fixedRarity: 'Uncommon', requiresBoost: 'FeedShard', forbidsFlag: 'ab_shard_uncommon', skillTag: 'FeedShard' },
  { id: 'ab_shard_rare', title: 'Shatter Armor', description: 'Feed Shard: 5s armor melt & 4 piercing radial shrapnel spikes.', category: 'ActiveBoost', fixedRarity: 'Rare', requiresBoost: 'FeedShard', forbidsFlag: 'ab_shard_rare', skillTag: 'FeedShard' },
  { id: 'ab_shard_epic', title: 'Twin Monoliths', description: 'Feed Shard: 2nd shard (65% DMG) hits #2 foe or double-taps solo boss.', category: 'ActiveBoost', fixedRarity: 'Epic', requiresBoost: 'FeedShard', forbidsFlag: 'ab_shard_epic', skillTag: 'FeedShard' },
  { id: 'mastery_shard_execution', title: 'Shard Execution Mastery', description: 'Feed Shard: +35% DMG vs Bosses & -25% MP/CD.', category: 'ActiveBoost', fixedRarity: 'Epic', minLevel: 4, requiresBoost: 'FeedShard', forbidsFlag: 'mastery_shard_execution', skillTag: 'FeedShard' },
  { id: 'ab_shard_legendary', title: "Reaper's Toll", description: 'Feed Shard: killing target refunds 50% CD & +15 MP.', category: 'ActiveBoost', fixedRarity: 'Legendary', minLevel: 5, requiresBoost: 'FeedShard', forbidsFlag: 'ab_shard_legendary', skillTag: 'FeedShard' },
  { id: 'ab_shard_mythic', title: 'Resonance Crystal', description: '4s crystal stores 25% damage dealt then detonates for 140% crit nova.', category: 'ActiveBoost', fixedRarity: 'Mythic', minLevel: 6, requiresBoost: 'FeedShard', forbidsFlag: 'ab_shard_mythic', skillTag: 'FeedShard' },

  { id: 'ab_overclock_common', title: 'Overvolt Bus', description: 'Overclock Surge: +1.5s duration & +18% crit chance during surge.', category: 'ActiveBoost', fixedRarity: 'Common', requiresBoost: 'OverclockSurge', forbidsFlag: 'ab_overclock_common', skillTag: 'OverclockSurge' },
  { id: 'ab_overclock_uncommon', title: 'Coolant Flush', description: 'Overclock Surge: -2.0s CD & -6 MP cost.', category: 'ActiveBoost', fixedRarity: 'Uncommon', requiresBoost: 'OverclockSurge', forbidsFlag: 'ab_overclock_uncommon', skillTag: 'OverclockSurge' },
  { id: 'ab_overclock_rare', title: 'Turbo Clock', description: 'Overclock Surge: +60% cast speed during overdrive.', category: 'ActiveBoost', fixedRarity: 'Rare', requiresBoost: 'OverclockSurge', forbidsFlag: 'ab_overclock_rare', skillTag: 'OverclockSurge' },
  { id: 'ab_overclock_epic', title: 'Phase Step', description: 'Overclock Surge: +28% move speed & 30% damage reduction while active.', category: 'ActiveBoost', fixedRarity: 'Epic', requiresBoost: 'OverclockSurge', forbidsFlag: 'ab_overclock_epic', skillTag: 'OverclockSurge' },
  { id: 'mastery_overclock_eternal', title: 'Overclock Eternal Mastery', description: 'Overclock Surge: +2.0s duration & -25% MP/CD.', category: 'ActiveBoost', fixedRarity: 'Epic', minLevel: 4, requiresBoost: 'OverclockSurge', forbidsFlag: 'mastery_overclock_eternal', skillTag: 'OverclockSurge' },
  { id: 'ab_overclock_legendary', title: 'Holo-Clone Echo', description: 'Overclock Surge: 5s holo-clone echoing auto-casts at 50% DMG.', category: 'ActiveBoost', fixedRarity: 'Legendary', minLevel: 5, requiresBoost: 'OverclockSurge', forbidsFlag: 'ab_overclock_legendary', skillTag: 'OverclockSurge' },
  { id: 'ab_overclock_mythic', title: 'Zero-Latency Godmode', description: 'Overclock Surge: 0 MP skill costs & guaranteed crits during surge.', category: 'ActiveBoost', fixedRarity: 'Mythic', minLevel: 6, requiresBoost: 'OverclockSurge', forbidsFlag: 'ab_overclock_mythic', skillTag: 'OverclockSurge' },
];

export function rollSynergyRarity(level: number, riskTier: number, fortuneRank: number): RarityTier {
  const boost = level * 0.02 + riskTier * 0.07 + fortuneRank * 0.05;
  const r = Math.random();
  if (r < Math.min(0.08, 0.01 + boost * 0.06)) return 'Legendary';
  if (r < Math.min(0.22, 0.05 + boost * 0.16)) return 'Epic';
  if (r < Math.min(0.5, 0.18 + boost * 0.28)) return 'Rare';
  if (r < 0.8) return 'Uncommon';
  return 'Common';
}

export function scaleSynergyEffect(eff: SynergyEffectSpec, scale: number): SynergyEffectSpec {
  if (Math.abs(scale - 1) < 0.001) return { ...eff };
  const scaled: SynergyEffectSpec = { ...eff };
  if (eff.dmgPct !== undefined) scaled.dmgPct = Math.round(eff.dmgPct * scale);
  if (eff.cdrPct !== undefined) scaled.cdrPct = Math.round(eff.cdrPct * scale);
  if (eff.areaPct !== undefined) scaled.areaPct = Math.round(eff.areaPct * scale);
  if (eff.critChance !== undefined) scaled.critChance = Math.round(eff.critChance * scale);
  if (eff.critDamage !== undefined) scaled.critDamage = Math.round(eff.critDamage * scale);
  if (eff.bleedDpsPct !== undefined) scaled.bleedDpsPct = Math.round(eff.bleedDpsPct * scale);
  if (eff.executePct !== undefined) scaled.executePct = Math.round(eff.executePct * scale);
  if (eff.spinSpeedPct !== undefined) scaled.spinSpeedPct = Math.round(eff.spinSpeedPct * scale);
  if (eff.siphonBonus !== undefined) scaled.siphonBonus = Number((eff.siphonBonus * scale).toFixed(1));
  if (eff.lifeSteal !== undefined) scaled.lifeSteal = Number((eff.lifeSteal * scale).toFixed(1));
  if (eff.slowSec !== undefined) scaled.slowSec = Number((eff.slowSec * scale).toFixed(1));
  if (eff.stunSec !== undefined) scaled.stunSec = Number((eff.stunSec * scale).toFixed(2));
  if (eff.extraProj !== undefined) scaled.extraProj = Math.max(1, Math.round(eff.extraProj * scale));
  if (eff.pierce !== undefined) scaled.pierce = Math.max(1, Math.round(eff.pierce * scale));
  if (eff.bounces !== undefined) scaled.bounces = Math.max(1, Math.round(eff.bounces * scale));
  if (eff.extraBlades !== undefined) scaled.extraBlades = Math.max(1, Math.round(eff.extraBlades * scale));
  if (eff.arcChain !== undefined) scaled.arcChain = Math.max(1, Math.round(eff.arcChain * scale));
  return scaled;
}

function interpolateScaledDescription(
  baseDesc: string,
  baseEff: SynergyEffectSpec,
  scaledEff: SynergyEffectSpec,
): string {
  const pctMap = new Map<number, number>();
  const pctKeys = [
    'dmgPct',
    'cdrPct',
    'areaPct',
    'critChance',
    'critDamage',
    'bleedDpsPct',
    'executePct',
    'spinSpeedPct',
  ] as const;
  for (const k of pctKeys) {
    const bv = baseEff[k];
    const sv = scaledEff[k];
    if (bv !== undefined && sv !== undefined && bv !== sv) {
      pctMap.set(bv, sv);
    }
  }

  const secMap = new Map<number, string>();
  if (baseEff.slowSec !== undefined && scaledEff.slowSec !== undefined && baseEff.slowSec !== scaledEff.slowSec) {
    secMap.set(baseEff.slowSec, scaledEff.slowSec.toFixed(1));
  }
  if (baseEff.stunSec !== undefined && scaledEff.stunSec !== undefined && baseEff.stunSec !== scaledEff.stunSec) {
    secMap.set(baseEff.stunSec, String(scaledEff.stunSec));
  }

  const flatResourceMap = new Map<number, string>();
  if (baseEff.siphonBonus !== undefined && scaledEff.siphonBonus !== undefined && baseEff.siphonBonus !== scaledEff.siphonBonus) {
    flatResourceMap.set(baseEff.siphonBonus, scaledEff.siphonBonus.toFixed(1));
  }
  if (baseEff.lifeSteal !== undefined && scaledEff.lifeSteal !== undefined && baseEff.lifeSteal !== scaledEff.lifeSteal) {
    flatResourceMap.set(baseEff.lifeSteal, scaledEff.lifeSteal.toFixed(1));
  }

  const countMap = new Map<number, number>();
  const countKeys = ['pierce', 'bounces', 'extraBlades', 'extraProj', 'arcChain'] as const;
  for (const k of countKeys) {
    const bv = baseEff[k];
    const sv = scaledEff[k];
    if (bv !== undefined && sv !== undefined && bv !== sv) {
      countMap.set(bv, sv);
    }
  }

  return baseDesc.replace(
    /(\d+(?:\.\d+)?)%|(\d+(?:\.\d+)?)s\b|\+(\d+(?:\.\d+)?)(?=\s+(?:bonus\s+)?(?:MP|HP)\b)|\+(\d+)(\s+(?:pierce|chain\s+bounce|bounce|orbiting\s+blade|blade)s?\b)/g,
    (
      match: string,
      pctNum?: string,
      secNum?: string,
      resNum?: string,
      cntNum?: string,
      cntSuffix?: string,
    ) => {
      if (pctNum !== undefined) {
        const mapped = pctMap.get(Number(pctNum));
        return mapped !== undefined ? `${mapped}%` : match;
      }
      if (secNum !== undefined) {
        const mapped = secMap.get(Number(secNum));
        return mapped !== undefined ? `${mapped}s` : match;
      }
      if (resNum !== undefined) {
        const mapped = flatResourceMap.get(Number(resNum));
        return mapped !== undefined ? `+${mapped}` : match;
      }
      if (cntNum !== undefined && cntSuffix !== undefined) {
        const mapped = countMap.get(Number(cntNum));
        if (mapped === undefined) return match;
        let suffix = cntSuffix;
        if (mapped > 1 && /\b(bounce|blade)$/.test(suffix)) {
          suffix = `${suffix}s`;
        }
        return `+${mapped}${suffix}`;
      }
      return match;
    },
  );
}

function pickWeighted(pool: Array<{ def: SynergyDef; w: number }>): SynergyDef | null {
  if (pool.length === 0) return null;
  const totalW = pool.reduce((s, x) => s + x.w, 0);
  if (totalW <= 0) return pool.splice(0, 1)[0].def;
  let roll = Math.random() * totalW;
  let idx = 0;
  for (let i = 0; i < pool.length; i += 1) {
    roll -= pool[i].w;
    if (roll <= 0) {
      idx = i;
      break;
    }
  }
  return pool.splice(idx, 1)[0].def;
}

export interface LevelUpDraftRoll {
  draftMode: LevelUpDraftMode;
  cards: RolledSynergyCard[];
}

export function rollLevelUpDraft(params: {
  level: number;
  riskTier: number;
  fortuneRank: number;
  unlockedSkills: Set<CoreSkillId>;
  equippedBoost: ActiveBoostKind;
  pickedFlags: Set<string>;
  skillSynergyCounts?: Partial<Record<CoreSkillId, number>>;
  skillSynergyRarityCounts?: Partial<Record<CoreSkillId, Partial<Record<RarityTier, number>>>>;
  hasTwinMythicKeystone?: boolean;
  dualMythicSkillId?: CoreSkillId | null;
  lockedOutStarter?: StarterRuneType;
  forceOwnedSynergies?: boolean;
}): LevelUpDraftRoll {
  const {
    level,
    riskTier,
    fortuneRank,
    unlockedSkills,
    equippedBoost,
    pickedFlags,
    skillSynergyCounts = {},
    skillSynergyRarityCounts = {},
    hasTwinMythicKeystone = false,
    dualMythicSkillId = null,
    lockedOutStarter,
    forceOwnedSynergies = false,
  } = params;

  const atSkillCap = unlockedSkills.size >= MAX_ACTIVE_SKILLS;

  const getMaxAllowedForSkillRarity = (skillId: CoreSkillId, rarity: RarityTier): number => {
    if (rarity === 'Mythic') {
      if (hasTwinMythicKeystone) {
        if (dualMythicSkillId === null || dualMythicSkillId === skillId) return 2;
      }
      return 1;
    }
    return SYNERGY_RARITY_CAPS[rarity];
  };

  const getOwnedRarityCount = (skillId: CoreSkillId, rarity: RarityTier): number =>
    skillSynergyRarityCounts[skillId]?.[rarity] ?? 0;

  const canSkillTakeRarity = (skillId: CoreSkillId, rarity: RarityTier): boolean =>
    getOwnedRarityCount(skillId, rarity) < getMaxAllowedForSkillRarity(skillId, rarity);

  const pickAllowedRarityForSkill = (
    skillId: CoreSkillId,
    rolled: RarityTier,
  ): RarityTier | null => {
    const startIdx = Math.max(0, RARITY_ORDER.indexOf(rolled));
    // First search downward from rolled rarity so caps never inflate rarity
    for (let i = startIdx; i >= 0; i -= 1) {
      const candidate = RARITY_ORDER[i];
      if (canSkillTakeRarity(skillId, candidate)) return candidate;
    }
    // If all lower tiers are full, check upward excluding Mythic (Mythic is reserved for fixed capstones)
    for (let i = startIdx + 1; i < RARITY_ORDER.length - 1; i += 1) {
      const candidate = RARITY_ORDER[i];
      if (canSkillTakeRarity(skillId, candidate)) return candidate;
    }
    return null;
  };

  const isEligible = (def: SynergyDef): boolean => {
    if (def.minLevel && level < def.minLevel) return false;
    if (
      lockedOutStarter &&
      (def.requiresSkill === lockedOutStarter ||
        def.requiresSecondSkill === lockedOutStarter ||
        def.skillTag === lockedOutStarter)
    ) {
      return false;
    }
    if (def.isSkillUnlock) {
      if (atSkillCap) return false;
      const sk = def.skillTag as CoreSkillId;
      if (!sk || unlockedSkills.has(sk)) return false;
      return true;
    }
    if (def.category === 'ActiveBoost') {
      if (!def.requiresBoost || def.requiresBoost !== equippedBoost) return false;
    } else if (def.category !== 'CoreStat') {
      // HARD OWNED-SKILL GATE: every non-CoreStat, non-ActiveBoost synergy or combo MUST require an already-owned skill
      if (!def.requiresSkill || !unlockedSkills.has(def.requiresSkill)) return false;
      if (
        def.skillTag &&
        def.requiresSkill &&
        def.skillTag !== def.requiresSkill &&
        !unlockedSkills.has(def.skillTag as CoreSkillId)
      ) {
        return false;
      }
      // Enforce overall 10-synergy cap AND per-skill rarity caps (1 Mythic, 2 Leg, 3 Epic, 4 Rare, 5 Common/Uncommon)
      if (def.category !== 'Combo') {
        const count = skillSynergyCounts[def.requiresSkill] ?? 0;
        if (count >= MAX_SYNERGIES_PER_SKILL) return false;

        if (def.isMythicCapstone || def.fixedRarity === 'Mythic') {
          if (!canSkillTakeRarity(def.requiresSkill, 'Mythic')) return false;
        } else if (def.fixedRarity) {
          if (!canSkillTakeRarity(def.requiresSkill, def.fixedRarity)) return false;
        } else {
          // Ensure at least one non-Mythic rarity slot remains open on this skill
          const hasAnySlot = (['Legendary', 'Epic', 'Rare', 'Uncommon', 'Common'] as RarityTier[]).some(
            (r) => canSkillTakeRarity(def.requiresSkill!, r),
          );
          if (!hasAnySlot) return false;
        }
      }
      // Strict dual-skill gate for two-skill cross-combos
      if (def.requiresSecondSkill && !unlockedSkills.has(def.requiresSecondSkill)) return false;
    }

    if (def.requiresBoost && def.requiresBoost !== equippedBoost) return false;
    if (def.requiresFlag && !pickedFlags.has(def.requiresFlag)) return false;
    if (def.forbidsFlag) {
      if (def.forbidsFlag.startsWith('has_')) {
        const sk = def.forbidsFlag.slice(4) as CoreSkillId;
        if (unlockedSkills.has(sk)) return false;
      } else if (pickedFlags.has(def.forbidsFlag)) {
        return false;
      }
    }
    return true;
  };

  const unlockPool = SYNERGY_CATALOG.filter((d) => d.isSkillUnlock && isEligible(d)).map((def) => ({
    def,
    w: 1.0,
  }));

  const ownedSkillSynergyPool = SYNERGY_CATALOG.filter(
    (d) =>
      !d.isSkillUnlock &&
      d.category !== 'CoreStat' &&
      (d.category === 'ActiveBoost'
        ? d.requiresBoost === equippedBoost
        : Boolean(d.requiresSkill && unlockedSkills.has(d.requiresSkill)) &&
          (!d.requiresSecondSkill || unlockedSkills.has(d.requiresSecondSkill))) &&
      isEligible(d),
  ).map((def) => {
    let w = 1.0;
    if (def.category === 'ActiveBoost') {
      if (def.fixedRarity === 'Mythic') {
        w = 0.34 + riskTier * 0.1 + fortuneRank * 0.06;
      } else if (def.fixedRarity === 'Legendary') {
        w = 0.48 + riskTier * 0.08 + fortuneRank * 0.05;
      } else if (def.fixedRarity === 'Epic') {
        w = 0.64 + fortuneRank * 0.05;
      } else {
        w = 0.78;
      }
    } else if (def.isMythicCapstone) {
      w = 0.34 + riskTier * 0.12 + fortuneRank * 0.07 + Math.max(0, level - 5) * 0.04;
    } else if (def.category === 'Combo') {
      w = 1.35;
    } else if (def.fixedRarity === 'Epic') {
      w = 0.85 + fortuneRank * 0.06;
    } else if (def.fixedRarity === 'Rare') {
      w = 0.95;
    }
    return { def, w };
  });

  const coreStatFallbackPool = SYNERGY_CATALOG.filter(
    (d) => d.category === 'CoreStat' && isEligible(d),
  ).map((def) => ({ def, w: 1.0 }));

  const chosen: SynergyDef[] = [];
  const chosenIds = new Set<string>();

  const pushCard = (c: SynergyDef | null) => {
    if (!c || chosenIds.has(c.id)) return false;
    if (!c.isSkillUnlock && c.category !== 'CoreStat') {
      if (c.category === 'ActiveBoost') {
        if (c.requiresBoost !== equippedBoost) return false;
      } else {
        if (!c.requiresSkill || !unlockedSkills.has(c.requiresSkill)) return false;
        if (c.requiresSecondSkill && !unlockedSkills.has(c.requiresSecondSkill)) return false;
      }
    }
    chosen.push(c);
    chosenIds.add(c.id);
    return true;
  };

  const isDedicatedUnlockLevel =
    !forceOwnedSynergies &&
    !atSkillCap &&
    unlockPool.length > 0 &&
    (SKILL_UNLOCK_MILESTONE_LEVELS as readonly number[]).includes(level);

  // First level-up boost: 75% chance to include a brand-new active skill choice on Level 2
  const offerFirstExtraSkillOnLv2 =
    !isDedicatedUnlockLevel &&
    !forceOwnedSynergies &&
    !atSkillCap &&
    level === 2 &&
    unlockedSkills.size === 1 &&
    unlockPool.length > 0 &&
    Math.random() < 0.75;

  let draftMode: LevelUpDraftMode = 'synergy';

  if (isDedicatedUnlockLevel) {
    draftMode = 'skill_unlock';
    while (chosen.length < 3 && unlockPool.length > 0) {
      pushCard(pickWeighted(unlockPool));
    }
    while (chosen.length < 3 && coreStatFallbackPool.length > 0) {
      pushCard(pickWeighted(coreStatFallbackPool));
    }
  } else {
    if (offerFirstExtraSkillOnLv2) {
      // Offer 1 fresh active skill unlock alongside 2 owned-skill synergies
      pushCard(pickWeighted(unlockPool));
    }
    while (chosen.length < 3 && ownedSkillSynergyPool.length > 0) {
      pushCard(pickWeighted(ownedSkillSynergyPool));
    }
    const ownedSynergiesPicked = chosen.length;

    while (chosen.length < 3 && coreStatFallbackPool.length > 0) {
      pushCard(pickWeighted(coreStatFallbackPool));
    }

    draftMode = ownedSynergiesPicked > 0 ? 'synergy' : 'fallback_stat';
  }

  const cards = chosen.map((def) => {
    let rarity: RarityTier;
    if (def.fixedRarity) {
      rarity = def.fixedRarity;
    } else if (def.isSkillUnlock) {
      rarity = 'Rare';
    } else {
      const rolled = rollSynergyRarity(level, riskTier, fortuneRank);
      if (def.requiresSkill && def.category !== 'Combo' && def.category !== 'CoreStat') {
        rarity = pickAllowedRarityForSkill(def.requiresSkill, rolled) ?? 'Common';
      } else {
        rarity = rolled;
      }
    }

    const scale = RARITY_META[rarity].rollMult;
    const pct = Math.round(13 * scale);
    const pctSmall = Math.round(5.5 * scale);
    const atk = Math.round(2.2 * scale);
    const hp = Math.round(16 * scale);
    const flatMp = Math.round(12 * scale);
    const mpReg = (0.38 * scale).toFixed(1);
    const crit = Math.round(2.8 * scale);

    const shouldScaleEffect =
      Boolean(def.synergyEffect) && !def.fixedRarity && !def.isMythicCapstone && Math.abs(scale - 1) >= 0.001;
    const scaledEffect =
      shouldScaleEffect && def.synergyEffect ? scaleSynergyEffect(def.synergyEffect, scale) : def.synergyEffect;
    const rolledDef: SynergyDef =
      shouldScaleEffect && scaledEffect ? { ...def, synergyEffect: scaledEffect } : def;

    const baseDescription =
      shouldScaleEffect && def.synergyEffect && scaledEffect
        ? interpolateScaledDescription(def.description, def.synergyEffect, scaledEffect)
        : def.description;

    const displayDescription = baseDescription
      .replace('{PCT}', String(pct))
      .replace('{PCT_SMALL}', String(pctSmall))
      .replace('{ATK}', String(atk))
      .replace('{HP}', String(hp))
      .replace('{FLAT}', String(flatMp))
      .replace('{MP_REG}', mpReg)
      .replace('{CRIT}', String(crit));

    return {
      def: rolledDef,
      rarity,
      displayTitle: def.title,
      displayDescription,
      scale,
    };
  });

  return { draftMode, cards };
}
