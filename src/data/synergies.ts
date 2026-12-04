import { RarityTier } from './items';
import { CORE_SKILLS, CoreSkillId } from './skills';

export interface SynergyEffectSpec {
  dmgPct?: number;
  cdrPct?: number;
  extraProj?: number;
  pierce?: number;
  siphonBonus?: number;
  critChance?: number;
  critDamage?: number;
  slowSec?: number;
  lifeSteal?: number;
  splitOnHit?: boolean;
  explodeOnKill?: boolean;
  guaranteeCrit?: boolean;
  extraOrbitalBlades?: number;
}

export interface SynergyDef {
  id: string;
  title: string;
  description: string;
  skillId: CoreSkillId;
  rarity: RarityTier;
  minLevel?: number;
  isSkillUnlock?: boolean;
  isMythicCapstone?: boolean;
  tags: string[];
  effect: SynergyEffectSpec;
}

export const SYNERGY_CATALOG: SynergyDef[] = [
  // === 7 UNLOCKABLE SKILLS (Subject to MAX_ACTIVE_SKILLS = 5) ===
  ...(
    [
      'VoidSpark',
      'EmberHex',
      'BlightOrb',
      'RiftPulse',
      'PhantomOrbit',
      'RivetShot',
      'CableLash',
    ] as CoreSkillId[]
  ).map((sid) => {
    const sk = CORE_SKILLS[sid];
    return {
      id: `unlock_${sid}`,
      title: `Unlock ${sk.name}`,
      description: sk.summary,
      skillId: sid,
      rarity: 'Epic' as RarityTier,
      isSkillUnlock: true,
      tags: ['NEW SKILL', sk.school.toUpperCase()],
      effect: {},
    };
  }),

  // === GLITCH BOLT SYNERGIES ===
  {
    id: 'gb_twin_stream',
    title: 'Twin Glitch Bolts',
    description: 'Glitch Bolt fires +1 additional parallel arc bolt (+8% DMG).',
    skillId: 'GlitchBolt',
    rarity: 'Rare',
    tags: ['+1 PROJ', '+8% DMG'],
    effect: { extraProj: 1, dmgPct: 8 },
  },
  {
    id: 'gb_phase_needle',
    title: 'Phase Needle',
    description: 'Glitch Bolt gains +1 pierce and +14% damage.',
    skillId: 'GlitchBolt',
    rarity: 'Uncommon',
    tags: ['+1 PIERCE', '+14% DMG'],
    effect: { pierce: 1, dmgPct: 14 },
  },
  {
    id: 'gb_fork_splinter',
    title: 'Forked Splinters',
    description: 'Glitch Bolt splits into 2 mini-bolts on impact (+10% DMG).',
    skillId: 'GlitchBolt',
    rarity: 'Epic',
    minLevel: 2,
    tags: ['SPLIT ON HIT', '+10% DMG'],
    effect: { splitOnHit: true, dmgPct: 10 },
  },
  {
    id: 'gb_cryo_static',
    title: 'Cryo Static Trail',
    description: 'Glitch Bolt chills hit targets for 1.8s (-35% move speed) and +15% DMG.',
    skillId: 'GlitchBolt',
    rarity: 'Uncommon',
    tags: ['CHILL 1.8s', '+15% DMG'],
    effect: { slowSec: 1.8, dmgPct: 15 },
  },
  {
    id: 'gb_mythic_prism',
    title: 'Prismatic Annihilation',
    description: 'MYTHIC CAPSTONE: +2 projectiles, +2 pierce, +25% DMG, guaranteed crits.',
    skillId: 'GlitchBolt',
    rarity: 'Mythic',
    minLevel: 4,
    isMythicCapstone: true,
    tags: ['MYTHIC CAPSTONE', 'GUARANTEED CRIT'],
    effect: { extraProj: 2, pierce: 2, dmgPct: 25, guaranteeCrit: true },
  },

  // === PHYSICAL STAB (GLITCH EDGE) SYNERGIES ===
  {
    id: 'ps_siphon_leech',
    title: 'Crimson Static Leech',
    description: 'Glitch Edge restores +6 bonus MP on hit and +2 HP lifesteal.',
    skillId: 'PhysicalStab',
    rarity: 'Rare',
    tags: ['+6 SIPHON', '+2 LIFESTEAL'],
    effect: { siphonBonus: 6, lifeSteal: 2, dmgPct: 10 },
  },
  {
    id: 'ps_overclock_cleave',
    title: 'Sawtooth Cadence',
    description: 'Glitch Edge strikes 22% faster and deals +18% damage.',
    skillId: 'PhysicalStab',
    rarity: 'Uncommon',
    tags: ['22% FASTER', '+18% DMG'],
    effect: { cdrPct: 22, dmgPct: 18 },
  },
  {
    id: 'ps_mythic_reaper',
    title: 'Butcher of Channel 01',
    description: 'MYTHIC CAPSTONE: Slain foes erupt into static explosions (+32% DMG, +40% Crit).',
    skillId: 'PhysicalStab',
    rarity: 'Mythic',
    minLevel: 4,
    isMythicCapstone: true,
    tags: ['MYTHIC CAPSTONE', 'EXPLODE ON KILL'],
    effect: { explodeOnKill: true, dmgPct: 32, critChance: 40 },
  },

  // === VOID SPARK SYNERGIES ===
  {
    id: 'vs_arc_cascade',
    title: 'Voltage Cascade',
    description: 'Void Spark chains faster (-18% CD) and detonates slain foes in a blast.',
    skillId: 'VoidSpark',
    rarity: 'Rare',
    tags: ['EXPLODE ON KILL', '-18% CD'],
    effect: { explodeOnKill: true, cdrPct: 18, dmgPct: 14 },
  },
  {
    id: 'vs_mythic_tesla',
    title: 'Tesla Singularity',
    description: 'MYTHIC CAPSTONE: Void Spark gains +35% Crit Chance and +38% DMG.',
    skillId: 'VoidSpark',
    rarity: 'Mythic',
    minLevel: 4,
    isMythicCapstone: true,
    tags: ['MYTHIC CAPSTONE', '+38% DMG'],
    effect: { dmgPct: 38, critChance: 35 },
  },

  // === EMBER HEX SYNERGIES ===
  {
    id: 'eh_cinder_burst',
    title: 'Pyre Amplification',
    description: 'Ember Hex blasts deal +26% damage and chill survivors.',
    skillId: 'EmberHex',
    rarity: 'Rare',
    tags: ['+26% DMG', 'CHILL'],
    effect: { dmgPct: 26, slowSec: 1.5 },
  },
  {
    id: 'eh_mythic_cinder_crown',
    title: 'Cinder Crown Nova',
    description: 'MYTHIC CAPSTONE: Ember Hex detonates slain foes (+34% DMG, +25% Crit).',
    skillId: 'EmberHex',
    rarity: 'Mythic',
    minLevel: 4,
    isMythicCapstone: true,
    tags: ['MYTHIC CAPSTONE', 'EXPLODE ON KILL'],
    effect: { explodeOnKill: true, dmgPct: 34, critChance: 25 },
  },

  // === BLIGHT ORB SYNERGIES ===
  {
    id: 'bo_spore_plague',
    title: 'Spore Diffusion',
    description: 'Blight Orb fires +1 orb and gains +3 pierce through enemies.',
    skillId: 'BlightOrb',
    rarity: 'Rare',
    tags: ['+1 ORB', '+3 PIERCE'],
    effect: { extraProj: 1, pierce: 3, dmgPct: 12 },
  },
  {
    id: 'bo_mythic_plague_sovereign',
    title: 'Plague Sovereign',
    description: 'MYTHIC CAPSTONE: Blight Orb splits on impact, chills 2s, +28% DMG.',
    skillId: 'BlightOrb',
    rarity: 'Mythic',
    minLevel: 4,
    isMythicCapstone: true,
    tags: ['MYTHIC CAPSTONE', 'SPLIT ON HIT'],
    effect: { splitOnHit: true, slowSec: 2.0, dmgPct: 28 },
  },

  // === RIFT PULSE SYNERGIES ===
  {
    id: 'rp_event_horizon',
    title: 'Event Horizon Gravity',
    description: 'Rift Pulse hits 24% faster, chills foes for 2s, and +22% DMG.',
    skillId: 'RiftPulse',
    rarity: 'Epic',
    tags: ['-24% CD', 'CHILL 2s'],
    effect: { cdrPct: 24, slowSec: 2.0, dmgPct: 22 },
  },
  {
    id: 'rp_mythic_horizon',
    title: 'Singularity Collapse',
    description: 'MYTHIC CAPSTONE: Rift Pulse detonates slain targets (+36% DMG, +30% Crit).',
    skillId: 'RiftPulse',
    rarity: 'Mythic',
    minLevel: 4,
    isMythicCapstone: true,
    tags: ['MYTHIC CAPSTONE', 'EXPLODE ON KILL'],
    effect: { explodeOnKill: true, dmgPct: 36, critChance: 30 },
  },

  // === PHANTOM ORBIT SYNERGIES ===
  {
    id: 'po_extra_blades',
    title: 'Sawblade Halo',
    description: 'Summons +2 additional orbital spectral blades (+16% DMG).',
    skillId: 'PhantomOrbit',
    rarity: 'Rare',
    tags: ['+2 BLADES', '+16% DMG'],
    effect: { extraOrbitalBlades: 2, dmgPct: 16 },
  },
  {
    id: 'po_mythic_halo',
    title: 'Phantom Halo Overdrive',
    description: 'MYTHIC CAPSTONE: +2 more orbital blades, +24% DMG, +25% Crit Chance.',
    skillId: 'PhantomOrbit',
    rarity: 'Mythic',
    minLevel: 4,
    isMythicCapstone: true,
    tags: ['MYTHIC CAPSTONE', '+2 BLADES'],
    effect: { extraOrbitalBlades: 2, dmgPct: 24, critChance: 25 },
  },

  // === RIVET SHOT SYNERGIES ===
  {
    id: 'rs_rail_slug',
    title: 'Tungsten Rail Slug',
    description: 'Rivet Shot gains +3 pierce, +24% DMG, and +4 MP Siphon per hit.',
    skillId: 'RivetShot',
    rarity: 'Rare',
    tags: ['+3 PIERCE', '+4 SIPHON'],
    effect: { pierce: 3, dmgPct: 24, siphonBonus: 4 },
  },
  {
    id: 'rs_mythic_executioner',
    title: 'Executioner Railgun',
    description: 'MYTHIC CAPSTONE: +1 slug, +6 MP Siphon, guaranteed crits on pierced targets.',
    skillId: 'RivetShot',
    rarity: 'Mythic',
    minLevel: 4,
    isMythicCapstone: true,
    tags: ['MYTHIC CAPSTONE', '+6 SIPHON'],
    effect: { extraProj: 1, siphonBonus: 6, dmgPct: 28, guaranteeCrit: true },
  },

  // === CABLE LASH SYNERGIES ===
  {
    id: 'cl_voltaic_whip',
    title: 'Voltaic Harness Whip',
    description: 'Cable Lash steals +3 HP per sweep and hits 20% faster.',
    skillId: 'CableLash',
    rarity: 'Rare',
    tags: ['+3 LIFESTEAL', '-20% CD'],
    effect: { lifeSteal: 3, cdrPct: 20, dmgPct: 18 },
  },
  {
    id: 'cl_mythic_voltaic',
    title: 'Overclocked Arc Whip',
    description: 'MYTHIC CAPSTONE: +8 MP Siphon, +4 Lifesteal, +30% DMG, -15% CD.',
    skillId: 'CableLash',
    rarity: 'Mythic',
    minLevel: 4,
    isMythicCapstone: true,
    tags: ['MYTHIC CAPSTONE', '+8 SIPHON'],
    effect: { siphonBonus: 8, lifeSteal: 4, dmgPct: 30, cdrPct: 15 },
  },
];
