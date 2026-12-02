import {
  ActiveBoostKind,
  BackpackStatSnapshot,
  BuildTotalsSnapshot,
  CoreSkillId,
  KeystoneStatusEntry,
  MAX_SYNERGIES_PER_SKILL,
  MythicPowerId,
  MythicStatusEntry,
  PickedSynergyRecord,
  PlayerProfile,
  RARITY_META,
  SkillTotalRow,
  StatBreakdownRow,
} from '../data/types';
import {
  ACTIVE_BOOSTS,
  ALL_CORE_SKILL_IDS,
  CORE_SKILLS,
  SKILL_SPEC_NODE_BY_SKILL,
  SKILL_TREE_NODES,
  evaluateKeystoneEligibility,
  isMythicPowerActiveForSkills,
} from '../data/skills';
import { SYNERGY_CATALOG, scaleSynergyEffect } from '../data/synergies';
import { MYTHIC_POWERS } from '../data/items';
import { computeBestiaryProgress, isTacticalAbilityUnlocked } from '../data/glitchLore';
import { computeContractModifiers } from '../data/longevity';

export interface RunBuildOverlay {
  level: number;
  loopNumber: number;
  unlockedSkills: Set<CoreSkillId>;
  pickedFlags: Set<string>;
  pickedSynergies: PickedSynergyRecord[];
  skillDamageBonus: Record<CoreSkillId, number>;
  skillSynergyCounts?: Partial<Record<CoreSkillId, number>>;
  skillMods?: Partial<Record<CoreSkillId, { cdrPct?: number }>>;
  extraStatBonuses: {
    maxHp: number;
    maxMp: number;
    mpRegen: number;
    physAtk: number;
    magicAtk: number;
    attackSpeed: number;
    moveSpeed: number;
    critChance: number;
    critDamage: number;
  };
  riskShrineBonusXp: number;
  boostMpCost: number;
  boostCooldown: number;
  overclockActive: boolean;
  mythicOverdriveActive: boolean;
  damageBySkill: Record<string, number>;
}

const SKILL_MYTHIC_MAP: Partial<Record<CoreSkillId, MythicPowerId>> = {
  GlitchBolt: 'PrismFracture',
  VoidSpark: 'TeslaSingularity',
  EmberHex: 'CinderCrown',
  BlightOrb: 'PlagueSovereign',
  RiftPulse: 'EventHorizon',
  PhantomOrbit: 'PhantomHalo',
  RivetShot: 'ExecutionerRail',
  CableLash: 'VoltaicHarness',
  PhysicalStab: 'ReaperButcher',
};

const SKILL_BASE_DMG_MULT: Record<CoreSkillId, number> = {
  GlitchBolt: 1.0,
  PhysicalStab: 1.15,
  VoidSpark: 1.15,
  EmberHex: 1.55,
  BlightOrb: 0.72,
  RiftPulse: 1.38,
  PhantomOrbit: 0.78,
  RivetShot: 1.22,
  CableLash: 1.3,
};

export function computeBuildTotals(
  profile: PlayerProfile,
  bagSnap: BackpackStatSnapshot,
  equippedItemCount: number,
  run?: RunBuildOverlay,
): BuildTotalsSnapshot {
  const rank = (id: string) => profile.skillTreeRanks[id] ?? 0;
  const level = run?.level ?? 1;
  const extra = run?.extraStatBonuses ?? {
    maxHp: 0,
    maxMp: 0,
    mpRegen: 0,
    physAtk: 0,
    magicAtk: 0,
    attackSpeed: 0,
    moveSpeed: 0,
    critChance: 0,
    critDamage: 0,
  };
  const flags = run?.pickedFlags ?? new Set<string>();

  const bestiary = computeBestiaryProgress(profile);
  const contractMods = computeContractModifiers(profile.activeRiskContracts);

  const baseHp = 135 + (level - 1) * 7;
  const treeHp = rank('max_hp') * 20 + rank('swift_guard') * 12;
  const rawTotalHp = baseHp + treeHp + bagSnap.maxHp + extra.maxHp;
  const bestiaryHpBonus = Math.round(rawTotalHp * (bestiary.maxHpPct / 100));
  const totalHp = rawTotalHp + bestiaryHpBonus;

  const treeHpReg = rank('hp_regen') * 0.45;
  const totalHpReg = Number(((treeHpReg + bagSnap.hpRegen) * contractMods.healingMult).toFixed(2));

  const baseMp = 100 + (level - 1) * 4;
  const treeMp = rank('max_mp') * 18;
  const totalMp = baseMp + treeMp + bagSnap.maxMp + extra.maxMp;

  const baseMpReg = 2.4;
  const treeMpReg = rank('mp_regen') * 0.45;
  const totalMpReg = Number(
    (
      (baseMpReg + treeMpReg + bagSnap.mpRegen + extra.mpRegen) *
      (run?.overclockActive ? 2.1 : 1) *
      contractMods.mpRegenMult
    ).toFixed(2),
  );

  // Keystone multipliers (Relic Resonator & Twin Equilibrium) using unified skill-ownership rules
  const hasResonator = rank('ks_relic_resonator') > 0;
  const hasTwinEq = rank('ks_twin_equilibrium') > 0;
  const unlockedSet = run?.unlockedSkills;
  const hasBothSchools = unlockedSet
    ? evaluateKeystoneEligibility('ks_twin_equilibrium', unlockedSet).active
    : true; // Hub preview assumes hybrid potential when Twin Equilibrium is attuned

  const keystoneAtkMult =
    (1 + (hasResonator ? bagSnap.activeAdjacencyLinks * 0.03 : 0)) *
    (hasTwinEq && hasBothSchools ? 1.16 : 1);
  const keystoneSpdBonus =
    (hasResonator ? bagSnap.activeAdjacencyLinks * 2 : 0) +
    (hasTwinEq && hasBothSchools ? 10 : 0);

  const basePhys = 12 + (level - 1) * 1.35;
  const treePhys = rank('phys_atk') * 2.2;
  const rawPhys = basePhys + treePhys + bagSnap.physAtk + extra.physAtk;
  const keystonePhysBonus = rawPhys * (keystoneAtkMult - 1);
  const totalPhys = Number((rawPhys * keystoneAtkMult).toFixed(1));

  const baseMagic = 12 + (level - 1) * 1.45;
  const treeMagic = rank('magic_atk') * 2.5;
  const rawMagic = baseMagic + treeMagic + bagSnap.magicAtk + extra.magicAtk;
  const keystoneMagicBonus = rawMagic * (keystoneAtkMult - 1);
  const totalMagic = Number((rawMagic * keystoneAtkMult).toFixed(1));

  const baseCrit = 10;
  const treeCrit = rank('phys_crit') * 2.5;
  let totalCrit = Math.min(
    100,
    Number((baseCrit + treeCrit + bestiary.critChance + bagSnap.critChance + extra.critChance).toFixed(1)),
  );
  if (run?.overclockActive) {
    totalCrit = flags.has('ab_overclock_mythic')
      ? 100
      : Math.min(100, totalCrit + (flags.has('ab_overclock_common') ? 42 : 28));
  }

  const baseCritDmg = 160;
  const treeCritDmg = rank('phys_crit') * 5;
  const totalCritDmg = baseCritDmg + treeCritDmg + bagSnap.critDamage + extra.critDamage;

  const treeAtkSpd = rank('phys_haste') * 4.5;
  const totalAtkSpd = 100 + treeAtkSpd + bagSnap.attackSpeed + extra.attackSpeed + keystoneSpdBonus;
  const hasteMult =
    (1 + (treeAtkSpd + bagSnap.attackSpeed + extra.attackSpeed + keystoneSpdBonus) / 100) *
    (run?.overclockActive ? (flags.has('ab_overclock_rare') ? 1.82 : 1.45) : 1) *
    (run?.mythicOverdriveActive ? 1.32 : 1);

  const treeMoveSpd = rank('loot_magnet') * 3 + rank('swift_guard') * 4;
  const totalMoveSpd = 100 + treeMoveSpd + bagSnap.moveSpeed + extra.moveSpeed;

  const treeResist = rank('resistance') * 3.0;
  const synResist = run?.overclockActive && flags.has('ab_overclock_epic') ? 30 : 0;
  const totalResist = Math.min(75, treeResist + bagSnap.resistance + synResist);

  const treeArea = rank('magic_area') * 6;
  const totalArea = 100 + treeArea + bagSnap.areaScale;

  const treeCdr = rank('synergy_fortune') * 4;
  const totalCdr = Math.min(50, treeCdr + bagSnap.cooldownReduction);
  const totalBoostPower = 100 + bagSnap.boostPower;

  const rngBonusOrbPct =
    rank('xp_greed') * 10 +
    Math.round(bestiary.relicLuckPct * 0.4) +
    Math.round((contractMods.xpMult - 1) * 100);
  const shrineXpPct = Math.round((run?.riskShrineBonusXp ?? 0) * 100);
  const totalRngXpPct = rngBonusOrbPct + shrineXpPct;

  const treeDropLuck = rank('drop_luck') * 8;
  const riskDropLuck = profile.selectedRiskTier * 14 + contractMods.dropLuckBonus;
  const totalDropLuck = treeDropLuck + riskDropLuck + bestiary.relicLuckPct;

  const baseMagnet = 2.7;
  const treeMagnet = rank('loot_magnet') * 1.25;
  const totalMagnet = baseMagnet + treeMagnet;

  const stats: StatBreakdownRow[] = [
    { key: 'maxHp', label: 'Max HP', unit: '', base: baseHp, skillTree: treeHp + bestiaryHpBonus, backpack: bagSnap.maxHp, synergies: extra.maxHp, total: totalHp },
    { key: 'hpRegen', label: 'HP Regen', unit: '/s', base: 0, skillTree: treeHpReg, backpack: bagSnap.hpRegen, synergies: 0, total: totalHpReg, decimals: 2 },
    { key: 'maxMp', label: 'Max MP', unit: '', base: baseMp, skillTree: treeMp, backpack: bagSnap.maxMp, synergies: extra.maxMp, total: totalMp },
    { key: 'mpRegen', label: 'MP Regen', unit: '/s', base: baseMpReg, skillTree: treeMpReg, backpack: bagSnap.mpRegen, synergies: extra.mpRegen, total: totalMpReg, decimals: 2 },
    { key: 'physAtk', label: 'Physical ATK', unit: '', base: basePhys, skillTree: treePhys + keystonePhysBonus, backpack: bagSnap.physAtk, synergies: extra.physAtk, total: totalPhys, decimals: 1 },
    { key: 'magicAtk', label: 'Magic ATK', unit: '', base: baseMagic, skillTree: treeMagic + keystoneMagicBonus, backpack: bagSnap.magicAtk, synergies: extra.magicAtk, total: totalMagic, decimals: 1 },
    { key: 'critChance', label: 'Crit Chance', unit: '%', base: baseCrit, skillTree: treeCrit + bestiary.critChance, backpack: bagSnap.critChance, synergies: extra.critChance, total: totalCrit, decimals: 1 },
    { key: 'critDamage', label: 'Crit Damage', unit: '%', base: baseCritDmg, skillTree: treeCritDmg, backpack: bagSnap.critDamage, synergies: extra.critDamage, total: totalCritDmg },
    { key: 'attackSpeed', label: 'Attack Speed', unit: '%', base: 100, skillTree: treeAtkSpd + keystoneSpdBonus, backpack: bagSnap.attackSpeed, synergies: extra.attackSpeed, total: totalAtkSpd },
    { key: 'moveSpeed', label: 'Move Speed', unit: '%', base: 100, skillTree: treeMoveSpd, backpack: bagSnap.moveSpeed, synergies: extra.moveSpeed, total: totalMoveSpd },
    { key: 'resistance', label: 'Damage Resist', unit: '%', base: 0, skillTree: treeResist, backpack: bagSnap.resistance, synergies: synResist, total: totalResist, decimals: 1 },
    { key: 'areaScale', label: 'Skill Area', unit: '%', base: 100, skillTree: treeArea, backpack: bagSnap.areaScale, synergies: 0, total: totalArea },
    { key: 'cdr', label: 'Boost CDR', unit: '%', base: 0, skillTree: treeCdr, backpack: bagSnap.cooldownReduction, synergies: 0, total: totalCdr },
    { key: 'boostPower', label: 'Boost Power', unit: '%', base: 100, skillTree: 0, backpack: bagSnap.boostPower, synergies: 0, total: totalBoostPower },
    { key: 'bossDmg', label: 'Boss Damage', unit: '%', base: 100, skillTree: bestiary.bossDamagePct, backpack: 0, synergies: 0, total: Number((100 + bestiary.bossDamagePct).toFixed(1)), decimals: 1 },
    { key: 'xpMult', label: 'RNG Bonus XP', unit: '%', base: 0, skillTree: rngBonusOrbPct, backpack: 0, synergies: shrineXpPct, total: totalRngXpPct },
    { key: 'dropLuck', label: 'Loot Luck', unit: '%', base: riskDropLuck, skillTree: treeDropLuck + bestiary.relicLuckPct, backpack: 0, synergies: 0, total: totalDropLuck },
    { key: 'magnet', label: 'Loot Magnet', unit: 'm', base: baseMagnet, skillTree: treeMagnet, backpack: 0, synergies: 0, total: totalMagnet, decimals: 2 },
  ];

  const pickedSynergies = run?.pickedSynergies ?? [];
  const synCounts = run?.skillSynergyCounts ?? {};

  // Derive per-skill synergy CDR% matching GameSimulation.ts (or use run.skillMods directly when provided)
  const derivedSkillCdrPct: Partial<Record<CoreSkillId, number>> = {};
  if (!run?.skillMods && pickedSynergies.length > 0) {
    const defById = new Map(SYNERGY_CATALOG.map((d) => [d.id, d]));
    const seenPerSkill: Partial<Record<CoreSkillId, number>> = {};
    // pickedSynergies is unshifted (newest first), so iterate in chronological order for <= 5 DR threshold
    for (let i = pickedSynergies.length - 1; i >= 0; i -= 1) {
      const syn = pickedSynergies[i];
      const def = defById.get(syn.id);
      if (!def || !def.requiresSkill || def.category === 'Combo') continue;
      const sk = def.requiresSkill;
      const nextCount = (seenPerSkill[sk] ?? 0) + 1;
      seenPerSkill[sk] = nextCount;
      const dr = nextCount <= 5 ? 1.0 : 0.65;
      const eff =
        def.synergyEffect && !def.fixedRarity && !def.isMythicCapstone
          ? scaleSynergyEffect(def.synergyEffect, RARITY_META[syn.rarity].rollMult)
          : def.synergyEffect;
      if (eff?.cdrPct) {
        derivedSkillCdrPct[sk] = Math.min(55, (derivedSkillCdrPct[sk] ?? 0) + eff.cdrPct * dr);
      }
    }
  }

  const skills: SkillTotalRow[] = ALL_CORE_SKILL_IDS.map((skillId) => {
    const sk = CORE_SKILLS[skillId];
    const isStarter = skillId === 'GlitchBolt' || skillId === 'PhysicalStab';
    const unlocked = run ? run.unlockedSkills.has(skillId) : isStarter;
    const rawBonusLv = bagSnap.skillBonuses[skillId] ?? 0;
    // In run mode, relic +Skill bonuses only apply if the corresponding skill is owned!
    const effectiveBonusLv = run ? (unlocked ? rawBonusLv : 0) : rawBonusLv;
    const specRank = rank(SKILL_SPEC_NODE_BY_SKILL[skillId]);
    const specDmgStep = skillId === 'GlitchBolt' || skillId === 'VoidSpark' ? 0.12 : 0.14;
    const specDmgMult = 1 + specRank * specDmgStep;
    const specCdrPct =
      skillId === 'VoidSpark' || skillId === 'RiftPulse' ? specRank * 6 : 0;
    const modCdrPct = run?.skillMods?.[skillId]?.cdrPct ?? derivedSkillCdrPct[skillId] ?? 0;
    const combinedSkillCdrPct = Math.min(58, modCdrPct + specCdrPct);

    const synMult = run?.skillDamageBonus[skillId] ?? 1;
    const resonanceMult = 1 + (bagSnap.resonanceSynergyPct ?? 0) / 100;
    const lvMult = (1 + effectiveBonusLv * 0.14) * specDmgMult * synMult * resonanceMult;
    const atkStat = sk.school === 'Magic' ? totalMagic : totalPhys;
    const estDmg = Math.round(atkStat * (sk.baseDamageScale || SKILL_BASE_DMG_MULT[skillId]) * lvMult);
    const basePostCdr = Math.max(0.16, sk.baseCooldown * (1 - combinedSkillCdrPct / 100));
    const effCd =
      sk.baseCooldown > 0
        ? Number((basePostCdr / Math.max(0.25, hasteMult)).toFixed(2))
        : 0;

    const mythicId = SKILL_MYTHIC_MAP[skillId];
    const hasEquippedMythic = mythicId ? bagSnap.activeMythicPowers.includes(mythicId) : false;
    const isMythicActive = hasEquippedMythic && (run ? unlocked : true);

    const evolutions = pickedSynergies
      .filter((p) => p.skillId === skillId && !p.id.startsWith('unlock_'))
      .map((p) => p.title);

    return {
      skillId,
      name: sk.name,
      school: sk.school,
      color: sk.color,
      unlocked,
      backpackBonusLevels: rawBonusLv,
      synergyCount: synCounts[skillId] ?? 0,
      maxSynergies: MAX_SYNERGIES_PER_SKILL,
      synergyDamageMult: Number(lvMult.toFixed(2)),
      effectiveCooldown: effCd,
      estimatedHitDamage: estDmg,
      damageDealt: Math.round(run?.damageBySkill[skillId] ?? 0),
      evolutions,
      activeMythicName: isMythicActive && mythicId ? MYTHIC_POWERS[mythicId].name : undefined,
      activeMythicDesc: isMythicActive && mythicId ? MYTHIC_POWERS[mythicId].description : undefined,
    };
  });

  const boostKind: ActiveBoostKind = profile.selectedActiveBoost;
  const boostDef = ACTIVE_BOOSTS[boostKind];
  const boostUpgrades = pickedSynergies
    .filter((s) => s.category === 'ActiveBoost')
    .map((s) => s.title);

  const activeCombos: string[] = [];
  const comboSpecs: Array<[string, string, CoreSkillId[]]> = [
    ['combo_thermal_shock', 'Thermal Shock', ['EmberHex', 'VoidSpark']],
    ['combo_blight_ignition', 'Blight Ignition', ['EmberHex', 'BlightOrb']],
    ['combo_static_orbit', 'Static Orbit', ['VoidSpark', 'PhantomOrbit']],
    ['combo_siphon_conduit', 'Siphon Conduit', ['PhysicalStab']],
    ['combo_voltaic_rivets', 'Voltaic Rivets', ['RivetShot', 'VoidSpark']],
    ['combo_searing_lash', 'Searing Lash', ['CableLash', 'EmberHex']],
    ['combo_venom_blades', 'Venom Blades', ['PhantomOrbit', 'BlightOrb']],
    ['combo_gravity_shatter', 'Gravity Shatter', ['RiftPulse', 'PhysicalStab']],
    ['combo_corrosive_bolts', 'Corrosive Bolts', ['GlitchBolt', 'BlightOrb']],
    ['combo_arcane_guillotine', 'Arcane Guillotine', ['GlitchBolt', 'PhysicalStab']],
    ['combo_plague_rail', 'Plague Rail', ['RivetShot', 'BlightOrb']],
    ['combo_singularity_surge', 'Singularity Surge', ['RiftPulse', 'VoidSpark']],
  ];
  for (const [flagId, label, reqs] of comboSpecs) {
    if (flags.has(flagId) && (!unlockedSet || reqs.every((r) => unlockedSet.has(r)))) {
      activeCombos.push(label);
    }
  }

  const computedBoostCd =
    run?.boostCooldown ??
    Math.max(3.5, Number((boostDef.cooldown * (1 - totalCdr / 100)).toFixed(1)));

  // Evaluate Mythic Relic powers against active skills in run mode
  const mythicStatuses: MythicStatusEntry[] = bagSnap.activeMythicPowers.map((powerId) => {
    const meta = MYTHIC_POWERS[powerId];
    const check = unlockedSet
      ? isMythicPowerActiveForSkills(meta.targetSkill, unlockedSet)
      : { active: true };
    return {
      id: powerId,
      name: meta.name,
      description: meta.description,
      targetSkill: meta.targetSkill,
      active: check.active,
      missingReason: check.missingReason,
    };
  });

  // Evaluate Constellation Keystones against active skills in run mode
  const hasBleedSource = Boolean(
    run &&
      (pickedSynergies.some((s) => s.description.toLowerCase().includes('bleed') || s.description.toLowerCase().includes('scorch')) ||
        (rank('ks_venom_edge') > 0 && evaluateKeystoneEligibility('ks_venom_edge', run.unlockedSkills).active) ||
        mythicStatuses.some((m) => m.id === 'ExecutionerRail' && m.active)),
  );

  const unlockedKeystoneNodes = SKILL_TREE_NODES.filter(
    (n) => n.tier === 'keystone' && (profile.skillTreeRanks[n.id] ?? 0) > 0,
  );
  const keystoneStatuses: KeystoneStatusEntry[] = unlockedKeystoneNodes.map((node) => {
    const evalRes = unlockedSet
      ? evaluateKeystoneEligibility(node.id, unlockedSet, hasBleedSource)
      : {
          active: true,
          requirementLabel: node.keystoneRequirement?.label ?? 'Universal (Always Active)',
        };
    return {
      id: node.id,
      title: node.title,
      detail: node.detail,
      requirementLabel: evalRes.requirementLabel,
      active: evalRes.active,
      missingReason: evalRes.missingReason,
    };
  });

  const activeMythicsList = mythicStatuses.filter((m) => m.active).map((m) => m.id);

  return {
    mode: run ? 'run' : 'hub',
    level,
    riskTier: profile.selectedRiskTier,
    loopNumber: run?.loopNumber ?? 1,
    equippedItemCount,
    adjacencyLinks: bagSnap.activeAdjacencyLinks,
    stats,
    skills,
    activeBoost: {
      kind: boostKind,
      name: boostDef.name,
      color: boostDef.color,
      mpCost: run?.boostMpCost ?? boostDef.mpCost,
      cooldown: computedBoostCd,
      powerMult: Number((totalBoostPower / 100).toFixed(2)),
      upgrades: boostUpgrades,
      damageDealt: Math.round(run?.damageBySkill[boostKind] ?? 0),
      mythicPowerName: activeMythicsList.includes('OverclockHeart')
        ? MYTHIC_POWERS.OverclockHeart.name
        : undefined,
    },
    pickedSynergies,
    activeCombos,
    activeMythics: activeMythicsList,
    activeKeystones: keystoneStatuses.filter((k) => k.active).map((k) => k.title),
    keystoneStatuses,
    mythicStatuses,
    activeTacticalAbilities: (profile.unlockedTacticalAbilities ?? []).filter((id) =>
      isTacticalAbilityUnlocked(profile, id),
    ),
  };
}
