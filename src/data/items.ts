import {
  AffixStatKey,
  BackpackItemDef,
  BackpackItemInstance,
  CoreSkillId,
  ItemTag,
  MythicPowerId,
  RARITY_META,
  RARITY_ORDER,
  RarityTier,
  RolledAffix,
} from './types';
import { ALL_CORE_SKILL_IDS, CORE_SKILLS } from './skills';

export const ITEM_TAG_COLORS: Record<ItemTag, string> = {
  Weapon: '#F43F5E',
  Armor: '#F59E0B',
  Relic: '#C084FC',
  Scroll: '#38BDF8',
  Phial: '#4ADE80',
};

export interface MythicPowerMeta {
  id: MythicPowerId;
  name: string;
  targetSkill: CoreSkillId | 'ActiveBoost';
  description: string;
  accent: string;
}

export const MYTHIC_POWERS: Record<MythicPowerId, MythicPowerMeta> = {
  PrismFracture: {
    id: 'PrismFracture',
    name: 'Prism Fracture',
    targetSkill: 'GlitchBolt',
    description: 'Glitch Bolt splits into 3 ricocheting shards on hit and scorches a brief glitch trail.',
    accent: '#38BDF8',
  },
  TeslaSingularity: {
    id: 'TeslaSingularity',
    name: 'Tesla Singularity',
    targetSkill: 'VoidSpark',
    description: 'Void Spark loops back to the first target every 4th jump for a 155% overload blast.',
    accent: '#A855F7',
  },
  CinderCrown: {
    id: 'CinderCrown',
    name: 'Cinder Crown',
    targetSkill: 'EmberHex',
    description: 'Ember Hex explosions leave 4s burning magma fissures that armor-melt enemies inside.',
    accent: '#F97316',
  },
  PlagueSovereign: {
    id: 'PlagueSovereign',
    name: 'Plague Sovereign',
    targetSkill: 'BlightOrb',
    description: 'Blight Orbs emit toxic shockwaves mid-flight and burst slain foes into homing spores.',
    accent: '#4ADE80',
  },
  EventHorizon: {
    id: 'EventHorizon',
    name: 'Event Horizon',
    targetSkill: 'RiftPulse',
    description: 'Rift Pulse pulls enemies inward before detonating a second inverted compression nova.',
    accent: '#C084FC',
  },
  PhantomHalo: {
    id: 'PhantomHalo',
    name: 'Phantom Halo',
    targetSkill: 'PhantomOrbit',
    description: 'Activating your Boost fires all Phantom Orbit blades outward in a piercing spiral volley.',
    accent: '#60A5FA',
  },
  ExecutionerRail: {
    id: 'ExecutionerRail',
    name: 'Executioner Rail',
    targetSkill: 'RivetShot',
    description: 'Every 3rd Rivet Shot becomes a hyper-piercing rail slug that knocks back and bleeds.',
    accent: '#FBBF24',
  },
  VoltaicHarness: {
    id: 'VoltaicHarness',
    name: 'Voltaic Harness',
    targetSkill: 'CableLash',
    description: 'Cable Lash links struck enemies with voltaic tethers that share 35% of all damage taken.',
    accent: '#34D399',
  },
  ReaperButcher: {
    id: 'ReaperButcher',
    name: 'Reaper Butcher',
    targetSkill: 'PhysicalStab',
    description: 'Physical Stab launches a forward crescent shockwave and executes non-boss foes under 16% HP.',
    accent: '#F43F5E',
  },
  OverclockHeart: {
    id: 'OverclockHeart',
    name: 'Overclock Heart',
    targetSkill: 'ActiveBoost',
    description: 'Triggering any Active Boost grants 3s overdrive speed and shaves 0.55s cooldown per kill.',
    accent: '#FF4D94',
  },
};

/**
 * Full Gothic Glitchverse Gear Set (34 Items)
 * Every item maps directly onto our 6 newly generated 2x2 Gothic Icon Plates
 * (24 distinct dark-inked obsidian, violet-rune, crimson phial, parchment scroll, and void relic icons).
 */
export const BACKPACK_ITEMS: BackpackItemDef[] = [
  // === 17 CORE GOTHIC GLITCHVERSE DROPS ===
  {
    itemId: 'ObsidianDagger',
    displayName: 'Obsidian Void Dagger',
    tag: 'Weapon',
    iconSheet: 'weapons',
    iconQuadrant: 0,
    accentHex: '#F43F5E',
    cells: [{ x: 0, y: 0 }],
    baseStats: { physAtk: 4, critChance: 3 },
    skillBonusId: 'PhysicalStab',
    baseSkillLevels: 1,
    adjacencyTargetTag: 'Phial',
    adjacencyDesc: '+2.5 Phys ATK per adjacent Phial',
    adjacencyStats: { physAtk: 2.5 },
    mergePartnerId: 'RunicGreatsword',
    hybridResultId: 'ReaperCleaver',
    flavor: 'Knapped from dead CRT obsidian; siphons stray carrier voltage on every close-range incision.',
  },
  {
    itemId: 'RunicGreatsword',
    displayName: 'Runic Greatsword',
    tag: 'Weapon',
    iconSheet: 'weapons',
    iconQuadrant: 1,
    accentHex: '#E11D48',
    cells: [{ x: 0, y: 0 }, { x: 0, y: 1 }],
    baseStats: { physAtk: 6, critDamage: 10 },
    skillBonusId: 'PhysicalStab',
    baseSkillLevels: 1,
    adjacencyTargetTag: 'Armor',
    adjacencyDesc: '+3.5 Phys ATK per adjacent Armor',
    adjacencyStats: { physAtk: 3.5 },
    mergePartnerId: 'ObsidianDagger',
    hybridResultId: 'ReaperCleaver',
    flavor: 'Broadcast-sigil blade whose fuller hums with occult UHF static before every cleaving arc.',
  },
  {
    itemId: 'VioletBattleaxe',
    displayName: 'Void-Cleaver Axe',
    tag: 'Weapon',
    iconSheet: 'weapons',
    iconQuadrant: 2,
    accentHex: '#A855F7',
    cells: [{ x: 0, y: 0 }, { x: 0, y: 1 }],
    baseStats: { physAtk: 5, areaScale: 6 },
    skillBonusId: 'CableLash',
    baseSkillLevels: 1,
    adjacencyTargetTag: 'Relic',
    adjacencyDesc: '+1 Cable Lash Lv per adjacent Relic',
    adjacencySkillId: 'CableLash',
    adjacencySkillLevels: 1,
    mergePartnerId: 'GothicCrossbow',
    hybridResultId: 'RailWhipRig',
    flavor: 'Crescent transmitter axe that tears hijacked signal filaments straight through surrounding foes.',
  },
  {
    itemId: 'AmethystWarMace',
    displayName: 'Amethyst War Mace',
    tag: 'Weapon',
    iconSheet: 'weapons',
    iconQuadrant: 3,
    accentHex: '#F43F5E',
    cells: [{ x: 0, y: 0 }, { x: 0, y: 1 }],
    baseStats: { physAtk: 4.5, magicAtk: 4.5, critChance: 4 },
    adjacencyTargetTag: 'Relic',
    adjacencyDesc: '+3 Phys & +3 Magic ATK per adjacent Relic',
    adjacencyStats: { physAtk: 3, magicAtk: 3 },
    flavor: 'Flanged black-iron emitter tuned to shatter occult shielding with raw sub-bass percussion.',
  },
  {
    itemId: 'VoidCrystalStaff',
    displayName: 'Void Crystal Staff',
    tag: 'Weapon',
    iconSheet: 'staves',
    iconQuadrant: 0,
    accentHex: '#A855F7',
    cells: [{ x: 0, y: 0 }, { x: 0, y: 1 }],
    baseStats: { magicAtk: 5, mpRegen: 0.4 },
    skillBonusId: 'VoidSpark',
    baseSkillLevels: 1,
    adjacencyTargetTag: 'Scroll',
    adjacencyDesc: '+3 Magic ATK per adjacent Scroll',
    adjacencyStats: { magicAtk: 3 },
    mergePartnerId: 'RiftScroll',
    hybridResultId: 'VoidCapacitor',
    flavor: 'Crowned with an uncut violet quartz oscillator that chains dead-channel arcs across targets.',
  },
  {
    itemId: 'ConduitWand',
    displayName: 'Obsidian Conduit Wand',
    tag: 'Weapon',
    iconSheet: 'staves',
    iconQuadrant: 1,
    accentHex: '#38BDF8',
    cells: [{ x: 0, y: 0 }],
    baseStats: { magicAtk: 4, attackSpeed: 4 },
    skillBonusId: 'GlitchBolt',
    baseSkillLevels: 1,
    adjacencyTargetTag: 'Scroll',
    adjacencyDesc: '+2.5 Magic ATK per adjacent Scroll',
    adjacencyStats: { magicAtk: 2.5 },
    flavor: 'Slender ferrite tuning rod calibrated to pulse razor-clean Glitch Bolts on every beat.',
  },
  {
    itemId: 'SpectralLongbow',
    displayName: 'Spectral Longbow',
    tag: 'Weapon',
    iconSheet: 'staves',
    iconQuadrant: 2,
    accentHex: '#60A5FA',
    cells: [{ x: 0, y: 0 }, { x: 1, y: 0 }],
    baseStats: { magicAtk: 4, maxMp: 12 },
    skillBonusId: 'PhantomOrbit',
    baseSkillLevels: 1,
    adjacencyTargetTag: 'Phial',
    adjacencyDesc: '+4% Attack Speed per adjacent Phial',
    adjacencyStats: { attackSpeed: 4 },
    mergePartnerId: 'CobaltPhial',
    hybridResultId: 'ChronoRelic',
    flavor: 'Strung with ghost-signal filament that locks orbiting phantom blades into tighter scanline rings.',
  },
  {
    itemId: 'GothicCrossbow',
    displayName: 'Gothic Iron Crossbow',
    tag: 'Weapon',
    iconSheet: 'staves',
    iconQuadrant: 3,
    accentHex: '#FBBF24',
    cells: [{ x: 0, y: 0 }, { x: 1, y: 0 }],
    baseStats: { physAtk: 5.5, attackSpeed: 5 },
    skillBonusId: 'RivetShot',
    baseSkillLevels: 1,
    adjacencyTargetTag: 'Armor',
    adjacencyDesc: '+3 Phys ATK per adjacent Armor',
    adjacencyStats: { physAtk: 3 },
    mergePartnerId: 'VioletBattleaxe',
    hybridResultId: 'RailWhipRig',
    flavor: 'Coil-wound gothic prod driving tungsten grounding rivets straight through corrupted broadcast ranks.',
  },
  {
    itemId: 'SentinelHelm',
    displayName: 'Arcane Sentinel Helm',
    tag: 'Armor',
    iconSheet: 'armor',
    iconQuadrant: 0,
    accentHex: '#38BDF8',
    cells: [{ x: 0, y: 0 }],
    baseStats: { maxHp: 20, moveSpeed: 6, resistance: 3 },
    adjacencyTargetTag: 'Weapon',
    adjacencyDesc: '+3% Attack Speed per adjacent Weapon',
    adjacencyStats: { attackSpeed: 3 },
    flavor: 'Slitted steel visor etched with cathode tracking reticles to cut through returning static fog.',
  },
  {
    itemId: 'ObsidianChestplate',
    displayName: 'Obsidian Rune Cuirass',
    tag: 'Armor',
    iconSheet: 'armor',
    iconQuadrant: 1,
    accentHex: '#F59E0B',
    cells: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }],
    baseStats: { maxHp: 34, resistance: 6 },
    mergePartnerId: 'RunicKiteShield',
    hybridResultId: 'AegisChassis',
    flavor: 'Ribbed obsidian-iron chassis inlaid with occult Faraday channels that ground hostile surges.',
  },
  {
    itemId: 'IronPauldrons',
    displayName: 'Spiked Iron Pauldrons',
    tag: 'Armor',
    iconSheet: 'armor',
    iconQuadrant: 2,
    accentHex: '#F59E0B',
    cells: [{ x: 0, y: 0 }, { x: 1, y: 0 }],
    baseStats: { maxHp: 24, resistance: 4, physAtk: 2.5 },
    adjacencyTargetTag: 'Phial',
    adjacencyDesc: '+3 Phys ATK per adjacent Phial',
    adjacencyStats: { physAtk: 3 },
    flavor: 'Riveted broadcast-tower iron bolted for brutal shock-absorption under heavy signal swarms.',
  },
  {
    itemId: 'RunicKiteShield',
    displayName: 'Runic Kite Shield',
    tag: 'Armor',
    iconSheet: 'armor',
    iconQuadrant: 3,
    accentHex: '#38BDF8',
    cells: [{ x: 0, y: 0 }, { x: 0, y: 1 }],
    baseStats: { maxHp: 28, resistance: 5, mpRegen: 0.3 },
    adjacencyTargetTag: 'Relic',
    adjacencyDesc: '+3% Resist per adjacent Relic',
    adjacencyStats: { resistance: 3 },
    mergePartnerId: 'ObsidianChestplate',
    hybridResultId: 'AegisChassis',
    flavor: 'Tall iron baffle engraved with phase-canceling sigils that deflect cursed telemetry back into MP.',
  },
  {
    itemId: 'CrimsonPhial',
    displayName: 'Crimson Vitality Phial',
    tag: 'Phial',
    iconSheet: 'phials',
    iconQuadrant: 0,
    accentHex: '#F43F5E',
    cells: [{ x: 0, y: 0 }],
    baseStats: { maxHp: 18, hpRegen: 0.45 },
    adjacencyTargetTag: 'Armor',
    adjacencyDesc: '+2.5 Phys ATK per adjacent Armor',
    adjacencyStats: { physAtk: 2.5 },
    flavor: 'Pressurized blood-ampoule salvaged from a glitched triage cart; hums with warm crimson pulse.',
  },
  {
    itemId: 'CobaltPhial',
    displayName: 'Cobalt Mana Phial',
    tag: 'Phial',
    iconSheet: 'phials',
    iconQuadrant: 1,
    accentHex: '#38BDF8',
    cells: [{ x: 0, y: 0 }],
    baseStats: { maxMp: 16, mpRegen: 0.55 },
    adjacencyTargetTag: 'Scroll',
    adjacencyDesc: '+0.4 MP/s per adjacent Scroll',
    adjacencyStats: { mpRegen: 0.4 },
    mergePartnerId: 'SpectralLongbow',
    hybridResultId: 'ChronoRelic',
    flavor: 'Phosphorescent liquid coolant that recharges occult casting capacitors mid-transmission.',
  },
  {
    itemId: 'EmeraldVenomPhial',
    displayName: 'Emerald Venom Phial',
    tag: 'Phial',
    iconSheet: 'phials',
    iconQuadrant: 3,
    accentHex: '#4ADE80',
    cells: [{ x: 0, y: 0 }],
    baseStats: { magicAtk: 3.5, hpRegen: 0.3 },
    skillBonusId: 'BlightOrb',
    baseSkillLevels: 1,
    adjacencyTargetTag: 'Weapon',
    adjacencyDesc: '+2.5 Magic ATK per adjacent Weapon',
    adjacencyStats: { magicAtk: 2.5 },
    mergePartnerId: 'LichPhylactery',
    hybridResultId: 'BlightReactor',
    flavor: 'Pressurized phosphor-green toxin distilled from Archive 02 quarantine fog.',
  },
  {
    itemId: 'IdentifyScroll',
    displayName: 'Scroll of Identify',
    tag: 'Scroll',
    iconSheet: 'scrolls',
    iconQuadrant: 0,
    accentHex: '#FBBF24',
    cells: [{ x: 0, y: 0 }],
    baseStats: { magicAtk: 3.5, critChance: 3.5 },
    adjacencyTargetTag: 'Phial',
    adjacencyDesc: '+2.5 Magic ATK & +0.25 MP/s per adjacent Phial',
    adjacencyStats: { magicAtk: 2.5, mpRegen: 0.25 },
    mergePartnerId: 'VoidCrystalCore',
    hybridResultId: 'OverclockCell',
    flavor: 'Wax-sealed diagnostic parchment stamped with an occult checksum glyph that exposes weak points.',
  },
  {
    itemId: 'RiftScroll',
    displayName: 'Violet Rift Scroll',
    tag: 'Scroll',
    iconSheet: 'scrolls',
    iconQuadrant: 1,
    accentHex: '#C084FC',
    cells: [{ x: 0, y: 0 }],
    baseStats: { maxMp: 14, areaScale: 5 },
    skillBonusId: 'RiftPulse',
    baseSkillLevels: 1,
    adjacencyTargetTag: 'Relic',
    adjacencyDesc: '+0.35 MP/s per adjacent Relic',
    adjacencyStats: { mpRegen: 0.35 },
    mergePartnerId: 'VoidCrystalStaff',
    hybridResultId: 'VoidCapacitor',
    flavor: 'Unfurls into violet scanline folds that stretch every shockwave across fractured bandwidth.',
  },
  {
    itemId: 'NecroGrimoire',
    displayName: 'Grimoire of the Glitch',
    tag: 'Scroll',
    iconSheet: 'scrolls',
    iconQuadrant: 2,
    accentHex: '#C084FC',
    cells: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }],
    baseStats: { magicAtk: 6.5, maxMp: 18, critChance: 4 },
    allMagicSkillBonus: true,
    adjacencyTargetTag: 'Phial',
    adjacencyDesc: '+4% CDR per adjacent Phial · Links unlock +1/+2 All Magic',
    adjacencyStats: { cooldownReduction: 4 },
    flavor: 'Hex-bound broadcast manual that awakens +All Magic ranks when wired to adjacent relics.',
  },
  {
    itemId: 'GildedCryptKey',
    displayName: 'Gilded Crypt Key',
    tag: 'Scroll',
    iconSheet: 'scrolls',
    iconQuadrant: 3,
    accentHex: '#F59E0B',
    cells: [{ x: 0, y: 0 }],
    baseStats: { boostPower: 10, cooldownReduction: 5 },
    adjacencyTargetTag: 'Relic',
    adjacencyDesc: '+5% Boost Power per adjacent Relic',
    adjacencyStats: { boostPower: 5 },
    flavor: 'Brass override key tuned to unlock forbidden voltage reservoirs inside your Active Boost.',
  },
  {
    itemId: 'LichPhylactery',
    displayName: 'Lich Phylactery',
    tag: 'Relic',
    iconSheet: 'relics',
    iconQuadrant: 1,
    accentHex: '#F97316',
    cells: [{ x: 0, y: 0 }, { x: 1, y: 0 }],
    baseStats: { magicAtk: 5.5, critDamage: 10 },
    skillBonusId: 'EmberHex',
    baseSkillLevels: 1,
    adjacencyTargetTag: 'Phial',
    adjacencyDesc: '+3.5 Magic ATK per adjacent Phial',
    adjacencyStats: { magicAtk: 3.5 },
    mergePartnerId: 'EmeraldVenomPhial',
    hybridResultId: 'BlightReactor',
    flavor: 'Iron-bound vacuum reliquary trapping a burnt-out cathode spirit that superheats every hex.',
  },
  {
    itemId: 'VoidCrystalCore',
    displayName: 'Void Crystal Core',
    tag: 'Relic',
    iconSheet: 'relics',
    iconQuadrant: 2,
    accentHex: '#A855F7',
    cells: [{ x: 0, y: 0 }, { x: 0, y: 1 }],
    baseStats: { maxMp: 16, mpRegen: 0.45 },
    adjacencyTargetTag: 'Weapon',
    adjacencyDesc: '+3 Magic ATK per adjacent Weapon',
    adjacencyStats: { magicAtk: 3 },
    mergePartnerId: 'IdentifyScroll',
    hybridResultId: 'OverclockCell',
    flavor: 'Floating obsidian-amethyst transceiver pulsing in dead-lock with the archive soundtrack.',
  },

  // === 7 HYBRID FORGE ARTIFACTS ===
  {
    itemId: 'OverclockCell',
    displayName: 'Void Chronometer',
    tag: 'Relic',
    iconSheet: 'relics',
    iconQuadrant: 0,
    accentHex: '#A855F7',
    cells: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }],
    baseStats: { magicAtk: 9, maxMp: 24, mpRegen: 0.85, cooldownReduction: 7 },
    allMagicSkillBonus: true,
    adjacencyTargetTag: 'Weapon',
    adjacencyDesc: '+4.5 Magic ATK & +0.4 MP/s per adjacent Weapon · Links unlock +1/+2 All Magic',
    adjacencyStats: { magicAtk: 4.5, mpRegen: 0.4 },
    isHybridOnly: true,
    flavor: 'Hybrid Forge: Void Crystal Core + Scroll of Identify. Awakens +All Magic ranks when linked.',
  },
  {
    itemId: 'BlightReactor',
    displayName: 'Plague Phylactery',
    tag: 'Phial',
    iconSheet: 'phials',
    iconQuadrant: 2,
    accentHex: '#4ADE80',
    cells: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }],
    baseStats: { magicAtk: 9.5, maxHp: 26, areaScale: 8 },
    skillBonusId: 'BlightOrb',
    baseSkillLevels: 2,
    adjacencyTargetTag: 'Weapon',
    adjacencyDesc: '+4.5 Magic ATK per adjacent Weapon',
    adjacencyStats: { magicAtk: 4.5 },
    isHybridOnly: true,
    flavor: 'Hybrid Forge: Lich Phylactery + Emerald Venom Phial. Boils toxic spores into slag.',
  },
  {
    itemId: 'VoidCapacitor',
    displayName: 'Astral Rift Staff',
    tag: 'Relic',
    iconSheet: 'staves',
    iconQuadrant: 0,
    accentHex: '#C084FC',
    cells: [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 0 }],
    baseStats: { magicAtk: 9.5, maxMp: 22, mpRegen: 0.75 },
    skillBonusId: 'VoidSpark',
    baseSkillLevels: 2,
    adjacencyTargetTag: 'Scroll',
    adjacencyDesc: '+4.5 Magic ATK & +0.35 MP/s per adjacent Scroll',
    adjacencyStats: { magicAtk: 4.5, mpRegen: 0.35 },
    isHybridOnly: true,
    flavor: 'Hybrid Forge: Void Crystal Staff + Violet Rift Scroll. Bends arc storms inward.',
  },
  {
    itemId: 'ReaperCleaver',
    displayName: 'Reaper Rune Blade',
    tag: 'Weapon',
    iconSheet: 'weapons',
    iconQuadrant: 1,
    accentHex: '#E11D48',
    cells: [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 0 }],
    baseStats: { physAtk: 11, critChance: 7, critDamage: 16 },
    skillBonusId: 'PhysicalStab',
    baseSkillLevels: 2,
    adjacencyTargetTag: 'Armor',
    adjacencyDesc: '+4.5 Phys ATK per adjacent Armor',
    adjacencyStats: { physAtk: 4.5 },
    isHybridOnly: true,
    flavor: 'Hybrid Forge: Obsidian Void Dagger + Runic Greatsword. Cleaves straight through ward steel.',
  },
  {
    itemId: 'RailWhipRig',
    displayName: 'Harpoon Repeater',
    tag: 'Weapon',
    iconSheet: 'staves',
    iconQuadrant: 3,
    accentHex: '#FBBF24',
    cells: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }],
    baseStats: { physAtk: 10.5, attackSpeed: 8, areaScale: 8 },
    skillBonusId: 'RivetShot',
    baseSkillLevels: 2,
    adjacencyTargetTag: 'Relic',
    adjacencyDesc: '+4.5 Phys ATK per adjacent Relic',
    adjacencyStats: { physAtk: 4.5 },
    isHybridOnly: true,
    flavor: 'Hybrid Forge: Gothic Iron Crossbow + Void-Cleaver Axe. Fires electrified iron bolts.',
  },
  {
    itemId: 'ChronoRelic',
    displayName: 'Aether Soul Bow',
    tag: 'Relic',
    iconSheet: 'staves',
    iconQuadrant: 2,
    accentHex: '#38BDF8',
    cells: [{ x: 0, y: 0 }, { x: 1, y: 0 }],
    baseStats: { cooldownReduction: 10, mpRegen: 0.75, boostPower: 14 },
    skillBonusId: 'PhantomOrbit',
    baseSkillLevels: 2,
    adjacencyTargetTag: 'Phial',
    adjacencyDesc: '+6% Boost Power per adjacent Phial',
    adjacencyStats: { boostPower: 6 },
    isHybridOnly: true,
    flavor: 'Hybrid Forge: Spectral Longbow + Cobalt Mana Phial. Compresses Active Boost recharge.',
  },
  {
    itemId: 'AegisChassis',
    displayName: 'Aegis Sentinel Plate',
    tag: 'Armor',
    iconSheet: 'armor',
    iconQuadrant: 1,
    accentHex: '#F59E0B',
    cells: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }],
    baseStats: { maxHp: 68, hpRegen: 1.1, resistance: 11, physAtk: 6 },
    adjacencyTargetTag: 'Phial',
    adjacencyDesc: '+12 Max HP & +0.45 HP/s per adjacent Phial',
    adjacencyStats: { maxHp: 12, hpRegen: 0.45 },
    isHybridOnly: true,
    flavor: 'Hybrid Forge: Obsidian Rune Cuirass + Runic Kite Shield. Fortress plating for Encore runs.',
  },

  // === 10 SIGNATURE ATTACK-ALTERING MYTHIC RELICS ===
  {
    itemId: 'MythicPrismCore',
    displayName: 'Prism Fracture Amulet',
    tag: 'Relic',
    iconSheet: 'relics',
    iconQuadrant: 0,
    accentHex: '#FF4D94',
    cells: [{ x: 0, y: 0 }, { x: 1, y: 0 }],
    baseStats: { magicAtk: 10, attackSpeed: 9, critChance: 6 },
    skillBonusId: 'GlitchBolt',
    baseSkillLevels: 2,
    adjacencyTargetTag: 'Scroll',
    adjacencyDesc: '+4.5 Magic ATK per adjacent Scroll',
    adjacencyStats: { magicAtk: 4.5 },
    mythicPowerId: 'PrismFracture',
    mythicPowerName: MYTHIC_POWERS.PrismFracture.name,
    mythicPowerDesc: MYTHIC_POWERS.PrismFracture.description,
    mythicTargetSkill: 'GlitchBolt',
    flavor: 'Refracts raw glitch signals into lethal ricocheting splinters.',
  },
  {
    itemId: 'MythicTeslaCoil',
    displayName: 'Singularity Staff',
    tag: 'Relic',
    iconSheet: 'staves',
    iconQuadrant: 0,
    accentHex: '#FF4D94',
    cells: [{ x: 0, y: 0 }, { x: 0, y: 1 }],
    baseStats: { magicAtk: 11, mpRegen: 0.9, critDamage: 14 },
    skillBonusId: 'VoidSpark',
    baseSkillLevels: 2,
    adjacencyTargetTag: 'Relic',
    adjacencyDesc: '+4.5 Magic ATK per adjacent Relic',
    adjacencyStats: { magicAtk: 4.5 },
    mythicPowerId: 'TeslaSingularity',
    mythicPowerName: MYTHIC_POWERS.TeslaSingularity.name,
    mythicPowerDesc: MYTHIC_POWERS.TeslaSingularity.description,
    mythicTargetSkill: 'VoidSpark',
    flavor: 'Bends chain lightning into closed high-voltage singularity loops.',
  },
  {
    itemId: 'MythicCinderCrown',
    displayName: 'Cinder Crown Idol',
    tag: 'Relic',
    iconSheet: 'relics',
    iconQuadrant: 3,
    accentHex: '#FF4D94',
    cells: [{ x: 0, y: 0 }, { x: 1, y: 0 }],
    baseStats: { magicAtk: 12, areaScale: 10, critDamage: 15 },
    skillBonusId: 'EmberHex',
    baseSkillLevels: 2,
    adjacencyTargetTag: 'Phial',
    adjacencyDesc: '+4.5 Magic ATK per adjacent Phial',
    adjacencyStats: { magicAtk: 4.5 },
    mythicPowerId: 'CinderCrown',
    mythicPowerName: MYTHIC_POWERS.CinderCrown.name,
    mythicPowerDesc: MYTHIC_POWERS.CinderCrown.description,
    mythicTargetSkill: 'EmberHex',
    flavor: 'Leaves molten cracks across the crypt flagstones wherever hexes strike.',
  },
  {
    itemId: 'MythicPlagueVial',
    displayName: 'Plague Sovereign Phial',
    tag: 'Phial',
    iconSheet: 'phials',
    iconQuadrant: 2,
    accentHex: '#FF4D94',
    cells: [{ x: 0, y: 0 }, { x: 0, y: 1 }],
    baseStats: { magicAtk: 10, maxHp: 30, areaScale: 9 },
    skillBonusId: 'BlightOrb',
    baseSkillLevels: 2,
    adjacencyTargetTag: 'Weapon',
    adjacencyDesc: '+4.5 Magic ATK per adjacent Weapon',
    adjacencyStats: { magicAtk: 4.5 },
    mythicPowerId: 'PlagueSovereign',
    mythicPowerName: MYTHIC_POWERS.PlagueSovereign.name,
    mythicPowerDesc: MYTHIC_POWERS.PlagueSovereign.description,
    mythicTargetSkill: 'BlightOrb',
    flavor: 'Alive with virulent violet-green spores that detonate outward on every kill.',
  },
  {
    itemId: 'MythicEventHorizon',
    displayName: 'Event Horizon Codex',
    tag: 'Scroll',
    iconSheet: 'scrolls',
    iconQuadrant: 2,
    accentHex: '#FF4D94',
    cells: [{ x: 0, y: 0 }, { x: 1, y: 0 }],
    baseStats: { magicAtk: 11, maxMp: 26, areaScale: 12 },
    skillBonusId: 'RiftPulse',
    baseSkillLevels: 2,
    adjacencyTargetTag: 'Relic',
    adjacencyDesc: '+0.5 MP/s per adjacent Relic',
    adjacencyStats: { mpRegen: 0.5 },
    mythicPowerId: 'EventHorizon',
    mythicPowerName: MYTHIC_POWERS.EventHorizon.name,
    mythicPowerDesc: MYTHIC_POWERS.EventHorizon.description,
    mythicTargetSkill: 'RiftPulse',
    flavor: 'Collapses space inward before snapping enemies apart in twin shockwaves.',
  },
  {
    itemId: 'MythicPhantomHalo',
    displayName: 'Phantom Halo Bow',
    tag: 'Relic',
    iconSheet: 'staves',
    iconQuadrant: 2,
    accentHex: '#FF4D94',
    cells: [{ x: 0, y: 0 }, { x: 1, y: 0 }],
    baseStats: { magicAtk: 9.5, attackSpeed: 8, boostPower: 12 },
    skillBonusId: 'PhantomOrbit',
    baseSkillLevels: 2,
    adjacencyTargetTag: 'Weapon',
    adjacencyDesc: '+3.5 Magic & +3.5 Phys ATK per adjacent Weapon',
    adjacencyStats: { magicAtk: 3.5, physAtk: 3.5 },
    mythicPowerId: 'PhantomHalo',
    mythicPowerName: MYTHIC_POWERS.PhantomHalo.name,
    mythicPowerDesc: MYTHIC_POWERS.PhantomHalo.description,
    mythicTargetSkill: 'PhantomOrbit',
    flavor: 'Slings orbiting spectral blades into a lethal room-clearing spiral.',
  },
  {
    itemId: 'MythicExecRail',
    displayName: "Executioner's Arbalest",
    tag: 'Weapon',
    iconSheet: 'staves',
    iconQuadrant: 3,
    accentHex: '#FF4D94',
    cells: [{ x: 0, y: 0 }, { x: 1, y: 0 }],
    baseStats: { physAtk: 12, attackSpeed: 9, critChance: 7 },
    skillBonusId: 'RivetShot',
    baseSkillLevels: 2,
    adjacencyTargetTag: 'Armor',
    adjacencyDesc: '+4.5 Phys ATK per adjacent Armor',
    adjacencyStats: { physAtk: 4.5 },
    mythicPowerId: 'ExecutionerRail',
    mythicPowerName: MYTHIC_POWERS.ExecutionerRail.name,
    mythicPowerDesc: MYTHIC_POWERS.ExecutionerRail.description,
    mythicTargetSkill: 'RivetShot',
    flavor: 'Magnetic gothic arbalest punching hyper-velocity slugs through whole packs.',
  },
  {
    itemId: 'MythicVoltaicHarness',
    displayName: 'Voltaic Cleaver Axe',
    tag: 'Weapon',
    iconSheet: 'weapons',
    iconQuadrant: 2,
    accentHex: '#FF4D94',
    cells: [{ x: 0, y: 0 }, { x: 0, y: 1 }],
    baseStats: { physAtk: 11, areaScale: 10, critDamage: 14 },
    skillBonusId: 'CableLash',
    baseSkillLevels: 2,
    adjacencyTargetTag: 'Relic',
    adjacencyDesc: '+4.5 Phys ATK per adjacent Relic',
    adjacencyStats: { physAtk: 4.5 },
    mythicPowerId: 'VoltaicHarness',
    mythicPowerName: MYTHIC_POWERS.VoltaicHarness.name,
    mythicPowerDesc: MYTHIC_POWERS.VoltaicHarness.description,
    mythicTargetSkill: 'CableLash',
    flavor: 'Links lashed victims together with crackling damage-sharing arcs.',
  },
  {
    itemId: 'MythicReaperButcher',
    displayName: "Reaper's Obsidian Edge",
    tag: 'Weapon',
    iconSheet: 'weapons',
    iconQuadrant: 0,
    accentHex: '#FF4D94',
    cells: [{ x: 0, y: 0 }, { x: 0, y: 1 }],
    baseStats: { physAtk: 12.5, critChance: 8, critDamage: 18 },
    skillBonusId: 'PhysicalStab',
    baseSkillLevels: 2,
    adjacencyTargetTag: 'Phial',
    adjacencyDesc: '+5 Phys ATK per adjacent Phial',
    adjacencyStats: { physAtk: 5 },
    mythicPowerId: 'ReaperButcher',
    mythicPowerName: MYTHIC_POWERS.ReaperButcher.name,
    mythicPowerDesc: MYTHIC_POWERS.ReaperButcher.description,
    mythicTargetSkill: 'PhysicalStab',
    flavor: 'Every close cleave fires a razor shockwave that reaps weakened foes.',
  },
  {
    itemId: 'MythicOverclockHeart',
    displayName: 'Overclock Soul Heart',
    tag: 'Relic',
    iconSheet: 'relics',
    iconQuadrant: 2,
    accentHex: '#FF4D94',
    cells: [{ x: 0, y: 0 }, { x: 1, y: 0 }],
    baseStats: { boostPower: 18, cooldownReduction: 11, maxMp: 22, mpRegen: 0.75 },
    adjacencyTargetTag: 'Scroll',
    adjacencyDesc: '+6% Boost Power per adjacent Scroll',
    adjacencyStats: { boostPower: 6 },
    mythicPowerId: 'OverclockHeart',
    mythicPowerName: MYTHIC_POWERS.OverclockHeart.name,
    mythicPowerDesc: MYTHIC_POWERS.OverclockHeart.description,
    mythicTargetSkill: 'ActiveBoost',
    flavor: 'Beats in lockstep with the soundtrack, turning every Active Boost into hyper-overdrive.',
  },

  // =========================================================================
  // EXCLUSIVE UNLOCKABLE BESTIARY & BOUNTY WEAPONS / RELICS
  // Minted into Sanctuary Stash on claim & unlocked permanently in run drop pools!
  // =========================================================================
  {
    itemId: 'WraithboneScythe',
    displayName: 'Wraithbone Scythe',
    tag: 'Weapon',
    iconSheet: 'weapons',
    iconQuadrant: 0,
    accentHex: '#F43F5E',
    cells: [{ x: 0, y: 0 }, { x: 0, y: 1 }],
    baseStats: { physAtk: 9.5, magicAtk: 6.5, critChance: 6, attackSpeed: 8 },
    skillBonusId: 'PhysicalStab',
    baseSkillLevels: 2,
    adjacencyTargetTag: 'Relic',
    adjacencyDesc: '+4 Phys ATK & +3% Crit per adjacent Relic',
    adjacencyStats: { physAtk: 4, critChance: 3 },
    unlockRequired: true,
    flavor: 'Forged from purged glitch-marrow. Cleaves physical flesh and spectral code alike.',
  },
  {
    itemId: 'SovereignCrownLance',
    displayName: 'Sovereign Crown-Lance',
    tag: 'Weapon',
    iconSheet: 'weapons',
    iconQuadrant: 1,
    accentHex: '#F59E0B',
    cells: [{ x: 0, y: 0 }, { x: 1, y: 0 }],
    baseStats: { physAtk: 10.5, critDamage: 22, boostPower: 12 },
    skillBonusId: 'RivetShot',
    baseSkillLevels: 2,
    adjacencyTargetTag: 'Scroll',
    adjacencyDesc: '+5 Phys ATK per adjacent Scroll',
    adjacencyStats: { physAtk: 5 },
    unlockRequired: true,
    flavor: 'Claimed from The Feed King’s broadcast spire. Fires gilded armor-piercing spikes.',
  },
  {
    itemId: 'TidebreakerHarpoon',
    displayName: 'Tidebreaker Harpoon',
    tag: 'Weapon',
    iconSheet: 'weapons',
    iconQuadrant: 2,
    accentHex: '#38BDF8',
    cells: [{ x: 0, y: 0 }, { x: 1, y: 0 }],
    baseStats: { magicAtk: 10.5, areaScale: 14, cooldownReduction: 8 },
    skillBonusId: 'RiftPulse',
    baseSkillLevels: 2,
    adjacencyTargetTag: 'Phial',
    adjacencyDesc: '+5 Magic ATK & +4% Area per adjacent Phial',
    adjacencyStats: { magicAtk: 5, areaScale: 4 },
    unlockRequired: true,
    flavor: 'Recovered from the Moonlit Waiting Shore. Anchors tidal rifts in cold silver.',
  },
  {
    itemId: 'AbyssalResonator',
    displayName: 'Abyssal Resonator',
    tag: 'Relic',
    iconSheet: 'relics',
    iconQuadrant: 0,
    accentHex: '#C084FC',
    cells: [{ x: 0, y: 0 }],
    baseStats: { magicAtk: 7, maxMp: 24, mpRegen: 0.9, boostPower: 14 },
    allMagicSkillBonus: true,
    baseSkillLevels: 1,
    adjacencyTargetTag: 'Weapon',
    adjacencyDesc: '+4 Magic ATK & +4% Boost Power per adjacent Weapon · Links unlock +1/+2 All Magic',
    adjacencyStats: { magicAtk: 4, boostPower: 4 },
    unlockRequired: true,
    flavor: 'A compact 1x1 tactical prism that awakens +All Magic ranks when linked with Weapons.',
  },
];

export const ITEM_DEF_MAP: Record<string, BackpackItemDef> = Object.fromEntries(
  BACKPACK_ITEMS.map((item) => [item.itemId, item]),
);

export const STANDARD_DROP_POOL: BackpackItemDef[] = BACKPACK_ITEMS.filter(
  (i) => !i.isHybridOnly && !i.mythicPowerId && !i.unlockRequired,
);

export const UNLOCKABLE_REWARD_ITEMS: BackpackItemDef[] = BACKPACK_ITEMS.filter(
  (i) => Boolean(i.unlockRequired),
);

export const MYTHIC_DROP_POOL: BackpackItemDef[] = BACKPACK_ITEMS.filter(
  (i) => Boolean(i.mythicPowerId),
);

export function getItemLevel(item: Pick<BackpackItemInstance, 'itemLevel'>): number {
  return Math.max(1, Math.round(item.itemLevel ?? 1));
}

export function rollItemLevelForCharacter(
  characterLevel: number,
  minDelta = -3,
  maxDelta = 3,
): number {
  const baseLv = Math.max(1, Math.round(characterLevel || 1));
  const lo = Math.min(minDelta, maxDelta);
  const hi = Math.max(minDelta, maxDelta);
  const delta = lo + Math.floor(Math.random() * (hi - lo + 1));
  return Math.max(1, baseLv + delta);
}

/**
 * Item Level scaling curve:
 * - iLv 1 starts at 0.60x baseline power so early runs remain tense
 * - Each iLv adds +7.5% additive power (iLv 10 ≈ 1.005x, iLv 20 ≈ 1.455x)
 */
export function getItemLevelStatMultiplier(itemLevel: number): number {
  const lv = Math.max(1, Math.round(itemLevel || 1));
  return 0.60 * (1 + (lv - 1) * 0.075);
}

export function getItemLevelMaxSkillBonus(itemLevel: number): number {
  const lv = Math.max(1, Math.round(itemLevel || 1));
  if (lv >= 16) return 3;
  if (lv >= 8) return 2;
  return 1;
}

export function computeSalvageValue(item: BackpackItemInstance): { xp: number; shards: number } {
  const rarityIdx = Math.max(0, RARITY_ORDER.indexOf(item.rarity));
  const tier = Math.max(1, item.tier);
  const itemLv = getItemLevel(item);
  const xp = Math.round((20 + rarityIdx * 24) * tier * (1 + (itemLv - 1) * 0.04));
  const shards = Math.max(3, Math.round((3 + rarityIdx * 3.5) * (1 + (tier - 1) * 0.35)));
  return { xp, shards };
}

export interface HybridRecipeInfo {
  ingredientA: string;
  ingredientB: string;
  resultId: string;
}

export const HYBRID_RECIPES: HybridRecipeInfo[] = [
  { ingredientA: 'VoidCrystalCore', ingredientB: 'IdentifyScroll', resultId: 'OverclockCell' },
  { ingredientA: 'VoidCrystalStaff', ingredientB: 'RiftScroll', resultId: 'VoidCapacitor' },
  { ingredientA: 'LichPhylactery', ingredientB: 'EmeraldVenomPhial', resultId: 'BlightReactor' },
  { ingredientA: 'ObsidianDagger', ingredientB: 'RunicGreatsword', resultId: 'ReaperCleaver' },
  { ingredientA: 'GothicCrossbow', ingredientB: 'VioletBattleaxe', resultId: 'RailWhipRig' },
  { ingredientA: 'SpectralLongbow', ingredientB: 'CobaltPhial', resultId: 'ChronoRelic' },
  { ingredientA: 'ObsidianChestplate', ingredientB: 'RunicKiteShield', resultId: 'AegisChassis' },
];

export function getTierMultiplier(tier: number): number {
  const clamped = Math.max(1, Math.min(5, Math.round(tier)));
  return Math.pow(1.12, clamped - 1);
}

export interface AffixTemplate {
  id: string;
  label: string;
  statKey: AffixStatKey;
  baseMin: number;
  baseMax: number;
  isPercent?: boolean;
  decimals?: number;
}

export const STAT_DISPLAY_LABELS: Record<
  AffixStatKey,
  { label: string; isPercent?: boolean }
> = {
  maxHp: { label: 'Max HP' },
  hpRegen: { label: 'HP/s Regen' },
  maxMp: { label: 'Max MP' },
  mpRegen: { label: 'MP/s Siphon' },
  physAtk: { label: 'Physical ATK' },
  magicAtk: { label: 'Magic ATK' },
  critChance: { label: 'Crit Chance', isPercent: true },
  critDamage: { label: 'Crit Damage', isPercent: true },
  attackSpeed: { label: 'Attack Speed', isPercent: true },
  resistance: { label: 'Damage Resist', isPercent: true },
  areaScale: { label: 'Skill Area', isPercent: true },
  cooldownReduction: { label: 'Boost Cooldown', isPercent: true },
  boostPower: { label: 'Active Boost Power', isPercent: true },
  moveSpeed: { label: 'Move Speed', isPercent: true },
};

export const STAT_AFFIX_POOL: AffixTemplate[] = [
  { id: 'aff_hp', label: 'Max HP', statKey: 'maxHp', baseMin: 8, baseMax: 15 },
  { id: 'aff_hpreg', label: 'HP/s Regen', statKey: 'hpRegen', baseMin: 0.2, baseMax: 0.5, decimals: 1 },
  { id: 'aff_mp', label: 'Max MP', statKey: 'maxMp', baseMin: 7, baseMax: 15 },
  { id: 'aff_mpreg', label: 'MP/s Siphon', statKey: 'mpRegen', baseMin: 0.2, baseMax: 0.5, decimals: 2 },
  { id: 'aff_patk', label: 'Physical ATK', statKey: 'physAtk', baseMin: 1.2, baseMax: 3.1, decimals: 1 },
  { id: 'aff_matk', label: 'Magic ATK', statKey: 'magicAtk', baseMin: 1.2, baseMax: 3.1, decimals: 1 },
  { id: 'aff_critc', label: 'Crit Chance', statKey: 'critChance', baseMin: 1.5, baseMax: 4, isPercent: true },
  { id: 'aff_critd', label: 'Crit Damage', statKey: 'critDamage', baseMin: 5, baseMax: 11, isPercent: true },
  { id: 'aff_aspd', label: 'Attack Speed', statKey: 'attackSpeed', baseMin: 2.5, baseMax: 5.5, isPercent: true },
  { id: 'aff_res', label: 'Damage Resist', statKey: 'resistance', baseMin: 1.5, baseMax: 3.5, isPercent: true },
  { id: 'aff_area', label: 'Skill Area', statKey: 'areaScale', baseMin: 3, baseMax: 7.5, isPercent: true },
  { id: 'aff_cdr', label: 'Boost Cooldown', statKey: 'cooldownReduction', baseMin: 2, baseMax: 5, isPercent: true },
  { id: 'aff_boost', label: 'Active Boost Power', statKey: 'boostPower', baseMin: 4, baseMax: 9, isPercent: true },
  { id: 'aff_spd', label: 'Move Speed', statKey: 'moveSpeed', baseMin: 2.5, baseMax: 5, isPercent: true },
];

export interface RecipeBlueprintPreview {
  def: BackpackItemDef;
  previewItemLevel: number;
  maxSkillCap: number;
  cellSpanLabel: string;
  guaranteedBaseStats: Array<{
    statKey: AffixStatKey;
    label: string;
    isPercent?: boolean;
    tier1Value: number;
    tier5Value: number;
  }>;
  guaranteedSkillBonus?: {
    label: string;
    tier1Level: number;
    tier5Level: number;
  };
  allMagicBonus?: {
    tier1Level: number;
    tier5Level: number;
  };
  adjacencyDesc?: string;
  mythicPower?: MythicPowerMeta;
  affixSlotsLabel: string;
  skillAffixChanceLabel: string;
  skillAffixTargetLabel: string;
  possibleStatAffixes: Array<{
    statKey: AffixStatKey;
    label: string;
    minRoll: number;
    maxRoll: number;
    isPercent?: boolean;
  }>;
}

export function getStatAffixDecimals(statKey?: AffixStatKey, fallbackValue?: number): number {
  if (statKey) {
    const tpl = STAT_AFFIX_POOL.find((t) => t.statKey === statKey);
    if (tpl) return tpl.decimals ?? 0;
  }
  if (typeof fallbackValue === 'number' && !Number.isInteger(fallbackValue)) {
    return 1;
  }
  return 0;
}

export function getAffixHybridMultiplier(def: Pick<BackpackItemDef, 'isHybridOnly'>): number {
  return def.isHybridOnly ? 1.12 : 1;
}

export function getRecipeBlueprintPreview(
  itemId: string,
  previewRarity: RarityTier = 'Epic',
  previewTier = 1,
  characterLevel = 1,
): RecipeBlueprintPreview | null {
  const def = ITEM_DEF_MAP[itemId];
  if (!def) return null;

  const previewItemLevel = Math.max(1, Math.round(characterLevel || 1));
  const iLvMult = getItemLevelStatMultiplier(previewItemLevel);
  const maxSkillCap = getItemLevelMaxSkillBonus(previewItemLevel);

  let maxX = 0;
  let maxY = 0;
  for (const c of def.cells) {
    if (c.x > maxX) maxX = c.x;
    if (c.y > maxY) maxY = c.y;
  }
  const cellSpanLabel = `${maxX + 1}×${maxY + 1} (${def.cells.length} cell${def.cells.length === 1 ? '' : 's'})`;

  const t1Mult = getTierMultiplier(1);
  const t5Mult = getTierMultiplier(5);
  const guaranteedBaseStats = (
    Object.entries(def.baseStats) as Array<[AffixStatKey, number]>
  ).map(([statKey, raw]) => {
    const meta = STAT_DISPLAY_LABELS[statKey];
    const decimals = Number.isInteger(raw) ? 0 : 1;
    const t1Val =
      statKey === 'resistance'
        ? raw * Math.min(1.5, iLvMult)
        : raw * t1Mult * iLvMult;
    const t5Val =
      statKey === 'resistance'
        ? raw * Math.pow(1.14, 4) * Math.min(1.5, iLvMult)
        : raw * t5Mult * iLvMult;
    return {
      statKey,
      label: meta?.label ?? statKey,
      isPercent: meta?.isPercent,
      tier1Value: Number(t1Val.toFixed(decimals)),
      tier5Value: Number(t5Val.toFixed(1)),
    };
  });

  const guaranteedSkillBonus =
    def.skillBonusId && def.baseSkillLevels
      ? {
          label: CORE_SKILLS[def.skillBonusId].name,
          tier1Level: def.baseSkillLevels,
          // Matches BackpackEngine: Tier III grants +1, Tier V grants +2 skill levels
          tier5Level: def.baseSkillLevels + 2,
        }
      : undefined;

  const allMagicBonus = def.allMagicSkillBonus
    ? {
        tier1Level: 1,
        tier5Level: 2,
      }
    : undefined;

  const rMeta = RARITY_META[previewRarity];
  const scale =
    rMeta.rollMult *
    getTierMultiplier(previewTier) *
    iLvMult *
    getAffixHybridMultiplier(def);
  const affixSlotsLabel =
    rMeta.affixMin === rMeta.affixMax
      ? `${rMeta.affixMax} RNG Affixes`
      : `${rMeta.affixMin}–${rMeta.affixMax} RNG Affixes`;

  const skillAffixChanceLabel =
    previewRarity === 'Mythic'
      ? maxSkillCap >= 2
        ? '100% (+1–2 Skill Lv)'
        : '100% (+1 Skill Lv)'
      : previewRarity === 'Legendary'
        ? '100% (+1 Skill Lv)'
        : previewRarity === 'Epic'
          ? '65% (+1 Skill Lv)'
          : previewRarity === 'Rare'
            ? '35% (+1 Skill Lv)'
            : '0% (Upgrade Rarity)';

  const targetSkillId =
    def.skillBonusId ??
    (def.mythicTargetSkill && def.mythicTargetSkill !== 'ActiveBoost'
      ? def.mythicTargetSkill
      : null);
  const skillAffixTargetLabel = targetSkillId
    ? `Focused on ${CORE_SKILLS[targetSkillId].name}`
    : 'Random Core Skill';

  const possibleStatAffixes = STAT_AFFIX_POOL.map((tpl) => {
    const decimals = tpl.decimals ?? 0;
    const minFloor = decimals > 0 ? Number((1 / Math.pow(10, decimals)).toFixed(decimals)) : 1;
    return {
      statKey: tpl.statKey,
      label: tpl.label,
      minRoll: Math.max(minFloor, Number((tpl.baseMin * scale).toFixed(decimals))),
      maxRoll: Math.max(minFloor, Number((tpl.baseMax * scale).toFixed(decimals))),
      isPercent: tpl.isPercent,
    };
  });

  return {
    def,
    previewItemLevel,
    maxSkillCap,
    cellSpanLabel,
    guaranteedBaseStats,
    guaranteedSkillBonus,
    allMagicBonus,
    adjacencyDesc: def.adjacencyDesc,
    mythicPower: def.mythicPowerId ? MYTHIC_POWERS[def.mythicPowerId] : undefined,
    affixSlotsLabel,
    skillAffixChanceLabel,
    skillAffixTargetLabel,
    possibleStatAffixes,
  };
}

let uidCounter = 1000;
export function nextItemUid(): string {
  uidCounter += 1;
  return `itm_${Date.now().toString(36)}_${uidCounter.toString(36)}`;
}

export function rollRarity(
  riskTier: number,
  dropLuckRank: number,
  isBossChest: boolean,
  loopNumber: number,
): RarityTier {
  const encoreBonus = Math.max(0, loopNumber - 1) * 0.24;
  const luckBonus = dropLuckRank * 0.055 + riskTier * 0.11 + encoreBonus;
  const roll = Math.random();

  if (isBossChest) {
    // Boss & Risk-Shrine chests are the main path to Epic/Legendary/Mythic upgrades
    const mythicOdds = Math.min(0.18, 0.025 + luckBonus * 0.11);
    const legOdds = Math.min(0.32, 0.09 + luckBonus * 0.17);
    const epicOdds = Math.min(0.42, 0.26 + luckBonus * 0.12);
    const rareOdds = 0.34;
    if (roll < mythicOdds) return 'Mythic';
    if (roll < mythicOdds + legOdds) return 'Legendary';
    if (roll < mythicOdds + legOdds + epicOdds) return 'Epic';
    if (roll < mythicOdds + legOdds + epicOdds + rareOdds) return 'Rare';
    return 'Uncommon';
  }

  // Standard drops scale steadily: Loop 1 Risk 0 favors Common/Uncommon/Rare so upgrades feel earned
  const mythicOdds =
    riskTier >= 1 || loopNumber >= 2 || dropLuckRank >= 2
      ? Math.min(0.055, 0.004 + luckBonus * 0.032)
      : 0.002;
  const legOdds = Math.min(0.13, 0.015 + luckBonus * 0.068);
  const epicOdds = Math.min(0.22, 0.065 + luckBonus * 0.095);
  const rareOdds = Math.min(0.28, 0.18 + luckBonus * 0.08);
  const uncommonOdds = 0.32;

  if (roll < mythicOdds) return 'Mythic';
  if (roll < mythicOdds + legOdds) return 'Legendary';
  if (roll < mythicOdds + legOdds + epicOdds) return 'Epic';
  if (roll < mythicOdds + legOdds + epicOdds + rareOdds) return 'Rare';
  if (roll < mythicOdds + legOdds + epicOdds + rareOdds + uncommonOdds) return 'Uncommon';
  return 'Common';
}

export function rollAffixesForItem(
  def: BackpackItemDef,
  rarity: RarityTier,
  tier = 1,
  itemLevel = 1,
): RolledAffix[] {
  const meta = RARITY_META[rarity];
  const count =
    meta.affixMin +
    Math.floor(Math.random() * (meta.affixMax - meta.affixMin + 1));
  if (count <= 0) return [];

  const scale =
    meta.rollMult *
    getTierMultiplier(tier) *
    getItemLevelStatMultiplier(itemLevel) *
    getAffixHybridMultiplier(def);
  const maxSkillCap = getItemLevelMaxSkillBonus(itemLevel);
  const usedKeys = new Set<string>();
  const result: RolledAffix[] = [];

  const includeSkillAffix =
    rarity === 'Mythic' ||
    rarity === 'Legendary' ||
    (rarity === 'Epic' && Math.random() < 0.65) ||
    (rarity === 'Rare' && Math.random() < 0.35);

  if (includeSkillAffix) {
    const targetSkill: CoreSkillId =
      def.skillBonusId ??
      (def.mythicTargetSkill && def.mythicTargetSkill !== 'ActiveBoost'
        ? def.mythicTargetSkill
        : ALL_CORE_SKILL_IDS[Math.floor(Math.random() * ALL_CORE_SKILL_IDS.length)]);
    const minSkill = 1;
    const rawMaxSkill = rarity === 'Mythic' ? 2 : 1;
    const maxSkill = Math.max(1, Math.min(maxSkillCap, rawMaxSkill));
    const val = minSkill + Math.floor(Math.random() * (maxSkill - minSkill + 1));
    result.push({
      id: `aff_skill_${targetSkill}`,
      label: `to ${CORE_SKILLS[targetSkill].name}`,
      skillId: targetSkill,
      value: val,
      minRoll: minSkill,
      maxRoll: maxSkill,
    });
    usedKeys.add(`skill_${targetSkill}`);
  }

  let guard = 0;
  while (result.length < count && guard < 30) {
    guard += 1;
    const tpl = STAT_AFFIX_POOL[Math.floor(Math.random() * STAT_AFFIX_POOL.length)];
    if (usedKeys.has(tpl.statKey)) continue;
    usedKeys.add(tpl.statKey);

    const decimals = tpl.decimals ?? 0;
    const minFloor = decimals > 0 ? Number((1 / Math.pow(10, decimals)).toFixed(decimals)) : 1;
    const minRoll = Math.max(minFloor, Number((tpl.baseMin * scale).toFixed(decimals)));
    const maxRoll = Math.max(minRoll, Number((tpl.baseMax * scale).toFixed(decimals)));
    const raw = minRoll + Math.random() * (maxRoll - minRoll);
    const val = Number(raw.toFixed(decimals));

    result.push({
      id: `${tpl.id}_${result.length}`,
      label: tpl.label,
      statKey: tpl.statKey,
      value: Math.max(minFloor, val),
      isPercent: tpl.isPercent,
      minRoll,
      maxRoll,
    });
  }

  return result;
}

export function rollGlitchRelicDrop(
  riskTier: number,
  dropLuckRank: number,
  isBossChest: boolean,
  loopNumber = 1,
  forcedRarity?: RarityTier,
  unlockedRewardItems: string[] = [],
  characterLevel = 1,
  levelDeltaRange: [number, number] = [-3, 3],
): BackpackItemInstance {
  const rarity = forcedRarity ?? rollRarity(riskTier, dropLuckRank, isBossChest, loopNumber);
  const unlockedExtras =
    unlockedRewardItems.length > 0
      ? UNLOCKABLE_REWARD_ITEMS.filter((i) => unlockedRewardItems.includes(i.itemId))
      : [];
  const pool =
    rarity === 'Mythic'
      ? MYTHIC_DROP_POOL
      : unlockedExtras.length > 0
        ? [...STANDARD_DROP_POOL, ...unlockedExtras]
        : STANDARD_DROP_POOL;
  const def = pool[Math.floor(Math.random() * pool.length)];
  const itemLevel = rollItemLevelForCharacter(
    characterLevel,
    levelDeltaRange[0],
    levelDeltaRange[1],
  );

  return {
    instanceId: nextItemUid(),
    itemId: def.itemId,
    rarity,
    tier: 1,
    itemLevel,
    originX: -1,
    originY: -1,
    rotation: 0,
    affixes: rollAffixesForItem(def, rarity, 1, itemLevel),
    mythicPowerId: rarity === 'Mythic' ? def.mythicPowerId : undefined,
  };
}

export function createSpecificItem(
  itemId: string,
  rarity: RarityTier,
  tier = 1,
  originX = -1,
  originY = -1,
  rotation = 0,
  itemLevel = 1,
): BackpackItemInstance {
  const def = ITEM_DEF_MAP[itemId] ?? BACKPACK_ITEMS[0];
  const lv = Math.max(1, Math.round(itemLevel));
  return {
    instanceId: nextItemUid(),
    itemId: def.itemId,
    rarity,
    tier,
    itemLevel: lv,
    originX,
    originY,
    rotation,
    affixes: rollAffixesForItem(def, rarity, tier, lv),
    mythicPowerId: def.mythicPowerId && rarity === 'Mythic' ? def.mythicPowerId : undefined,
  };
}

export function higherRarity(a: RarityTier, b: RarityTier): RarityTier {
  return RARITY_ORDER.indexOf(a) >= RARITY_ORDER.indexOf(b) ? a : b;
}

export function amplifyAffixesForMerge(
  sourceA: BackpackItemInstance,
  sourceB: BackpackItemInstance,
  resultDef: BackpackItemDef,
  newRarity: RarityTier,
  newTier: number,
  newItemLevel = Math.max(getItemLevel(sourceA), getItemLevel(sourceB)),
): RolledAffix[] {
  const combined = [...sourceA.affixes, ...sourceB.affixes];
  const dedup = new Map<string, RolledAffix>();
  for (const af of combined) {
    const key = af.skillId ? `skill_${af.skillId}` : `stat_${af.statKey}`;
    const existing = dedup.get(key);
    if (!existing || af.value > existing.value) {
      dedup.set(key, af);
    }
  }

  const maxSkillCap = getItemLevelMaxSkillBonus(newItemLevel);
  const maxSlots = Math.max(RARITY_META[newRarity].affixMax, 2);
  const kept = Array.from(dedup.values())
    .slice(0, maxSlots)
    .map((af) => {
      if (af.skillId) {
        const boosted = Math.min(maxSkillCap, af.value + (newTier >= 4 ? 1 : 0));
        return { ...af, value: boosted, maxRoll: Math.max(af.maxRoll, boosted) };
      }
      const mult = 1.12;
      const decimals = getStatAffixDecimals(af.statKey, af.value);
      const minFloor = decimals > 0 ? Number((1 / Math.pow(10, decimals)).toFixed(decimals)) : 1;
      const nextMin = Math.max(minFloor, Number((af.minRoll * mult).toFixed(decimals)));
      const nextMax = Math.max(nextMin, Number((af.maxRoll * mult).toFixed(decimals)));
      const nextVal = Math.max(minFloor, Number((af.value * mult).toFixed(decimals)));
      return {
        ...af,
        value: nextVal,
        minRoll: nextMin,
        maxRoll: nextMax,
      };
    });

  if (kept.length < RARITY_META[newRarity].affixMin) {
    const extra = rollAffixesForItem(resultDef, newRarity, newTier, newItemLevel);
    for (const af of extra) {
      if (kept.length >= RARITY_META[newRarity].affixMin) break;
      const dup = kept.some(
        (k) =>
          (k.skillId && k.skillId === af.skillId) ||
          (k.statKey && k.statKey === af.statKey),
      );
      if (!dup) kept.push(af);
    }
  }
  return kept;
}

/**
 * Single Basic Starter Relic Kit (prevents instant high-tier merges on minute one;
 * players earn craftables and merge materials organically in runs).
 */
export function createStarterBackpackLoadout(): {
  equippedGrid: BackpackItemInstance[];
  hubStash: BackpackItemInstance[];
} {
  return {
    equippedGrid: [
      createSpecificItem('ObsidianDagger', 'Common', 1, 0, 0, 0),
    ],
    hubStash: [],
  };
}
