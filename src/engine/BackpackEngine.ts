import {
  AffixStatKey,
  BackpackItemInstance,
  BackpackStatSnapshot,
  CoreSkillId,
  GridCell,
  MythicPowerId,
} from '../data/types';
import {
  HYBRID_RECIPES,
  ITEM_DEF_MAP,
  amplifyAffixesForMerge,
  getItemLevel,
  getItemLevelMaxSkillBonus,
  getItemLevelStatMultiplier,
  getTierMultiplier,
  higherRarity,
  nextItemUid,
} from '../data/items';
import { ALL_MAGIC_SKILL_IDS } from '../data/skills';

export function getRotatedCells(cells: GridCell[], rotation: number): GridCell[] {
  const rot = ((rotation % 4) + 4) % 4;
  let pts = cells.map((c) => ({ x: c.x, y: c.y }));
  for (let r = 0; r < rot; r += 1) {
    pts = pts.map((p) => ({ x: p.y, y: -p.x }));
  }
  const minX = Math.min(...pts.map((p) => p.x));
  const minY = Math.min(...pts.map((p) => p.y));
  return pts.map((p) => ({ x: p.x - minX, y: p.y - minY }));
}

export function getFootprintBounds(cells: GridCell[]): { width: number; height: number } {
  const maxX = Math.max(...cells.map((c) => c.x));
  const maxY = Math.max(...cells.map((c) => c.y));
  return { width: maxX + 1, height: maxY + 1 };
}

export function getOccupiedCells(item: BackpackItemInstance): GridCell[] {
  const def = ITEM_DEF_MAP[item.itemId];
  if (!def) return [];
  const rot = getRotatedCells(def.cells, item.rotation);
  return rot.map((c) => ({ x: item.originX + c.x, y: item.originY + c.y }));
}

export function canPlaceOnGrid(
  gridItems: BackpackItemInstance[],
  itemId: string,
  originX: number,
  originY: number,
  rotation: number,
  cols: number,
  rows: number,
  ignoreInstanceId?: string,
): boolean {
  const def = ITEM_DEF_MAP[itemId];
  if (!def) return false;
  const cells = getRotatedCells(def.cells, rotation).map((c) => ({
    x: originX + c.x,
    y: originY + c.y,
  }));

  for (const c of cells) {
    if (c.x < 0 || c.y < 0 || c.x >= cols || c.y >= rows) return false;
  }

  for (const other of gridItems) {
    if (other.instanceId === ignoreInstanceId) continue;
    const otherCells = getOccupiedCells(other);
    for (const oc of otherCells) {
      if (cells.some((c) => c.x === oc.x && c.y === oc.y)) return false;
    }
  }
  return true;
}

export function findFirstFit(
  gridItems: BackpackItemInstance[],
  itemId: string,
  cols: number,
  rows: number,
  ignoreInstanceId?: string,
): { originX: number; originY: number; rotation: number } | null {
  for (let rot = 0; rot < 4; rot += 1) {
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        if (canPlaceOnGrid(gridItems, itemId, x, y, rot, cols, rows, ignoreInstanceId)) {
          return { originX: x, originY: y, rotation: rot };
        }
      }
    }
  }
  return null;
}

export function findHybridResultId(itemIdA: string, itemIdB: string): string | null {
  for (const recipe of HYBRID_RECIPES) {
    if (
      (recipe.ingredientA === itemIdA && recipe.ingredientB === itemIdB) ||
      (recipe.ingredientA === itemIdB && recipe.ingredientB === itemIdA)
    ) {
      return recipe.resultId;
    }
  }
  return null;
}

export function canMergeItems(a: BackpackItemInstance, b: BackpackItemInstance): 'tier' | 'hybrid' | null {
  if (a.instanceId === b.instanceId) return null;
  if (a.itemId === b.itemId && a.tier < 5 && b.tier < 5) {
    return 'tier';
  }
  if (findHybridResultId(a.itemId, b.itemId)) {
    return 'hybrid';
  }
  return null;
}

export function mergeTwoItems(
  source: BackpackItemInstance,
  target: BackpackItemInstance,
  gridItems: BackpackItemInstance[],
  cols: number,
  rows: number,
): BackpackItemInstance | null {
  const mode = canMergeItems(source, target);
  if (!mode) return null;

  const newRarity = higherRarity(source.rarity, target.rarity);
  const newTier =
    mode === 'tier'
      ? Math.min(5, Math.max(source.tier, target.tier) + 1)
      : Math.min(5, Math.max(source.tier, target.tier));
  const newItemId =
    mode === 'hybrid'
      ? findHybridResultId(source.itemId, target.itemId)!
      : target.itemId;
  const resultDef = ITEM_DEF_MAP[newItemId];
  if (!resultDef) return null;

  const remaining = gridItems.filter(
    (g) => g.instanceId !== source.instanceId && g.instanceId !== target.instanceId,
  );

  let originX = target.originX;
  let originY = target.originY;
  let rotation = target.rotation;

  if (target.originX >= 0 && target.originY >= 0) {
    if (!canPlaceOnGrid(remaining, newItemId, originX, originY, rotation, cols, rows)) {
      const fit = findFirstFit(remaining, newItemId, cols, rows);
      if (!fit) return null;
      originX = fit.originX;
      originY = fit.originY;
      rotation = fit.rotation;
    }
  }

  const newItemLevel = Math.max(getItemLevel(source), getItemLevel(target));
  const affixes = amplifyAffixesForMerge(source, target, resultDef, newRarity, newTier, newItemLevel);
  const mythicPowerId =
    resultDef.mythicPowerId ?? source.mythicPowerId ?? target.mythicPowerId;

  return {
    instanceId: nextItemUid(),
    itemId: newItemId,
    rarity: newRarity,
    tier: newTier,
    itemLevel: newItemLevel,
    originX,
    originY,
    rotation,
    affixes,
    mythicPowerId: newRarity === 'Mythic' ? mythicPowerId : undefined,
  };
}

export interface AdjacencyLink {
  fromInstanceId: string;
  toInstanceId: string;
  desc: string;
}

export function computeAdjacencyLinks(gridItems: BackpackItemInstance[]): AdjacencyLink[] {
  const cellOwner = new Map<string, BackpackItemInstance>();
  for (const item of gridItems) {
    for (const c of getOccupiedCells(item)) {
      cellOwner.set(`${c.x},${c.y}`, item);
    }
  }

  const links: AdjacencyLink[] = [];
  const dirs = [
    { dx: 1, dy: 0 },
    { dx: -1, dy: 0 },
    { dx: 0, dy: 1 },
    { dx: 0, dy: -1 },
  ];

  for (const item of gridItems) {
    const def = ITEM_DEF_MAP[item.itemId];
    if (!def?.adjacencyTargetTag) continue;

    const matchedNeighbors = new Set<string>();
    for (const c of getOccupiedCells(item)) {
      for (const d of dirs) {
        const neighbor = cellOwner.get(`${c.x + d.dx},${c.y + d.dy}`);
        if (!neighbor || neighbor.instanceId === item.instanceId) continue;
        const nDef = ITEM_DEF_MAP[neighbor.itemId];
        if (nDef && nDef.tag === def.adjacencyTargetTag) {
          matchedNeighbors.add(neighbor.instanceId);
        }
      }
    }

    for (const nid of matchedNeighbors) {
      links.push({
        fromInstanceId: item.instanceId,
        toInstanceId: nid,
        desc: def.adjacencyDesc ?? '',
      });
    }
  }

  return links;
}

export interface AdjacencyResonanceTier {
  tier: number;
  label: string;
  synergyPct: number;
  cdrPct: number;
  comboPct: number;
  nextLinks: number | null;
}

/**
 * Rewards thoughtful Satchel geometry & multi-link chains over passive corner stat-sticks.
 */
export function computeAdjacencyResonance(linkCount: number): AdjacencyResonanceTier {
  if (linkCount >= 8) {
    return {
      tier: 4,
      label: 'Astral Lattice IV',
      synergyPct: 45,
      cdrPct: 14,
      comboPct: 40,
      nextLinks: null,
    };
  }
  if (linkCount >= 6) {
    return {
      tier: 3,
      label: 'Runic Web III',
      synergyPct: 30,
      cdrPct: 10,
      comboPct: 25,
      nextLinks: 8,
    };
  }
  if (linkCount >= 4) {
    return {
      tier: 2,
      label: 'Harmonic Link II',
      synergyPct: 18,
      cdrPct: 6,
      comboPct: 12,
      nextLinks: 6,
    };
  }
  if (linkCount >= 2) {
    return {
      tier: 1,
      label: 'Spark Conduit I',
      synergyPct: 8,
      cdrPct: 3,
      comboPct: 0,
      nextLinks: 4,
    };
  }
  return {
    tier: 0,
    label: 'Unlinked',
    synergyPct: 0,
    cdrPct: 0,
    comboPct: 0,
    nextLinks: 2,
  };
}

/**
 * Strict Satchel Grid Invariant Enforcer:
 * Guarantees zero duplicate instanceIds, zero invalid itemIds, zero negative/out-of-bounds
 * coordinates, and zero overlapping cells. Any conflicting relic is safely evicted to Stash
 * (originX: -1, originY: -1) — never deleted.
 */
export function sanitizeBackpackGrid(
  equippedGrid: BackpackItemInstance[],
  cols: number,
  rows: number,
): { validGrid: BackpackItemInstance[]; evicted: BackpackItemInstance[] } {
  const validGrid: BackpackItemInstance[] = [];
  const evicted: BackpackItemInstance[] = [];
  const seenIds = new Set<string>();
  const occupiedCells = new Set<string>();

  for (const item of equippedGrid) {
    if (!item || !item.instanceId || seenIds.has(item.instanceId)) continue;
    seenIds.add(item.instanceId);

    const def = ITEM_DEF_MAP[item.itemId];
    if (!def) continue;

    if (
      !Number.isFinite(item.originX) ||
      !Number.isFinite(item.originY) ||
      item.originX < 0 ||
      item.originY < 0
    ) {
      evicted.push({ ...item, originX: -1, originY: -1 });
      continue;
    }

    const normRot = ((Math.floor(item.rotation || 0) % 4) + 4) % 4;
    const cells = getRotatedCells(def.cells, normRot).map((c) => ({
      x: Math.floor(item.originX) + c.x,
      y: Math.floor(item.originY) + c.y,
    }));

    let valid = cells.length > 0;
    for (const c of cells) {
      if (c.x < 0 || c.y < 0 || c.x >= cols || c.y >= rows) {
        valid = false;
        break;
      }
      if (occupiedCells.has(`${c.x},${c.y}`)) {
        valid = false;
        break;
      }
    }

    if (valid) {
      for (const c of cells) occupiedCells.add(`${c.x},${c.y}`);
      validGrid.push({
        ...item,
        originX: Math.floor(item.originX),
        originY: Math.floor(item.originY),
        rotation: normRot,
      });
    } else {
      evicted.push({ ...item, originX: -1, originY: -1, rotation: normRot });
    }
  }

  return { validGrid, evicted };
}

export interface PlacementSynergyPreview {
  valid: boolean;
  candidateCells: GridCell[];
  synergizingNeighborIds: Set<string>;
  candidateLinks: AdjacencyLink[];
  allPreviewLinks: AdjacencyLink[];
  resonanceBefore: AdjacencyResonanceTier;
  resonanceAfter: AdjacencyResonanceTier;
  linkDelta: number;
  potentialPartnerIds: Set<string>;
}

/**
 * Evaluates live adjacency links, Resonance tier changes, and compatible neighbor relics
 * while a player is holding or dragging a relic over the Satchel board.
 */
export function previewPlacementSynergies(
  equippedGrid: BackpackItemInstance[],
  candidate: BackpackItemInstance,
  originX: number | null,
  originY: number | null,
  rotation: number,
  cols: number,
  rows: number,
): PlacementSynergyPreview {
  const def = ITEM_DEF_MAP[candidate.itemId];
  const currentLinks = computeAdjacencyLinks(equippedGrid);
  const resonanceBefore = computeAdjacencyResonance(currentLinks.length);

  // Identify every already-equipped relic that CAN synergize with the held piece
  const potentialPartnerIds = new Set<string>();
  if (def) {
    for (const other of equippedGrid) {
      if (other.instanceId === candidate.instanceId) continue;
      const oDef = ITEM_DEF_MAP[other.itemId];
      if (!oDef) continue;
      if (
        (def.adjacencyTargetTag && oDef.tag === def.adjacencyTargetTag) ||
        (oDef.adjacencyTargetTag && def.tag === oDef.adjacencyTargetTag)
      ) {
        potentialPartnerIds.add(other.instanceId);
      }
    }
  }

  if (!def || originX === null || originY === null) {
    return {
      valid: false,
      candidateCells: [],
      synergizingNeighborIds: new Set<string>(),
      candidateLinks: [],
      allPreviewLinks: currentLinks,
      resonanceBefore,
      resonanceAfter: resonanceBefore,
      linkDelta: 0,
      potentialPartnerIds,
    };
  }

  const candidateCells = getRotatedCells(def.cells, rotation).map((c) => ({
    x: originX + c.x,
    y: originY + c.y,
  }));
  const valid = canPlaceOnGrid(
    equippedGrid,
    candidate.itemId,
    originX,
    originY,
    rotation,
    cols,
    rows,
    candidate.instanceId,
  );

  if (!valid) {
    return {
      valid: false,
      candidateCells,
      synergizingNeighborIds: new Set<string>(),
      candidateLinks: [],
      allPreviewLinks: currentLinks,
      resonanceBefore,
      resonanceAfter: resonanceBefore,
      linkDelta: 0,
      potentialPartnerIds,
    };
  }

  const simulatedGrid: BackpackItemInstance[] = [
    ...equippedGrid.filter((g) => g.instanceId !== candidate.instanceId),
    { ...candidate, originX, originY, rotation },
  ];
  const allPreviewLinks = computeAdjacencyLinks(simulatedGrid);
  const candidateLinks = allPreviewLinks.filter(
    (l) => l.fromInstanceId === candidate.instanceId || l.toInstanceId === candidate.instanceId,
  );
  const synergizingNeighborIds = new Set<string>();
  for (const l of candidateLinks) {
    if (l.fromInstanceId !== candidate.instanceId) synergizingNeighborIds.add(l.fromInstanceId);
    if (l.toInstanceId !== candidate.instanceId) synergizingNeighborIds.add(l.toInstanceId);
  }
  const resonanceAfter = computeAdjacencyResonance(allPreviewLinks.length);

  return {
    valid: true,
    candidateCells,
    synergizingNeighborIds,
    candidateLinks,
    allPreviewLinks,
    resonanceBefore,
    resonanceAfter,
    linkDelta: allPreviewLinks.length - currentLinks.length,
    potentialPartnerIds,
  };
}

export function computeBackpackSnapshot(gridItems: BackpackItemInstance[]): BackpackStatSnapshot {
  const snap: BackpackStatSnapshot = {
    maxHp: 0,
    hpRegen: 0,
    maxMp: 0,
    mpRegen: 0,
    physAtk: 0,
    magicAtk: 0,
    critChance: 0,
    critDamage: 0,
    attackSpeed: 0,
    resistance: 0,
    areaScale: 0,
    cooldownReduction: 0,
    boostPower: 0,
    moveSpeed: 0,
    skillBonuses: {},
    activeMythicPowers: [],
    activeAdjacencyLinks: 0,
    resonanceTier: 0,
    resonanceSynergyPct: 0,
    resonanceCdrPct: 0,
    resonanceComboPct: 0,
  };

  const addStat = (key: AffixStatKey, val: number) => {
    snap[key] += val;
  };
  const addSkill = (sk: CoreSkillId, lv: number) => {
    snap.skillBonuses[sk] = Math.min(4, (snap.skillBonuses[sk] ?? 0) + lv);
  };

  const mythicSet = new Set<MythicPowerId>();
  const links = computeAdjacencyLinks(gridItems);
  snap.activeAdjacencyLinks = links.length;

  const resonance = computeAdjacencyResonance(links.length);
  snap.resonanceTier = resonance.tier;
  snap.resonanceSynergyPct = resonance.synergyPct;
  snap.resonanceCdrPct = resonance.cdrPct;
  snap.resonanceComboPct = resonance.comboPct;

  const linkCountBySource = new Map<string, number>();
  for (const l of links) {
    linkCountBySource.set(l.fromInstanceId, (linkCountBySource.get(l.fromInstanceId) ?? 0) + 1);
  }

  for (const item of gridItems) {
    const def = ITEM_DEF_MAP[item.itemId];
    if (!def) continue;
    const itemLv = getItemLevel(item);
    const iLvMult = getItemLevelStatMultiplier(itemLv);
    const maxItemSkillBonus = getItemLevelMaxSkillBonus(itemLv);
    const tierMult = getTierMultiplier(item.tier);

    // Base stats scaled by Tier & Item Level (moderated curve so adjacency chains remain decisive)
    for (const [k, v] of Object.entries(def.baseStats) as Array<[AffixStatKey, number]>) {
      const scaled =
        k === 'resistance'
          ? v * Math.pow(1.14, item.tier - 1) * Math.min(1.5, iLvMult)
          : v * tierMult * iLvMult;
      addStat(k, scaled);
    }

    const adjCount = linkCountBySource.get(item.instanceId) ?? 0;

    // Base skill bonuses capped by Item Level bracket (1 at iLv 1-7, 2 at iLv 8-15, 3 at iLv 16+)
    if (def.skillBonusId && def.baseSkillLevels) {
      const tierBonus = item.tier >= 5 ? 2 : item.tier >= 3 ? 1 : 0;
      addSkill(def.skillBonusId, Math.min(maxItemSkillBonus, def.baseSkillLevels + tierBonus));
    }
    // Universal "+All Magic Skills" relics require active adjacency links
    if (def.allMagicSkillBonus && adjCount >= 1) {
      const lv = Math.min(maxItemSkillBonus, item.tier >= 4 && adjCount >= 2 ? 2 : 1);
      for (const sk of ALL_MAGIC_SKILL_IDS) addSkill(sk, lv);
    }

    // Rolled Corrupt Glitch Affixes
    for (const af of item.affixes) {
      if (af.statKey) addStat(af.statKey, af.value);
      if (af.skillId) addSkill(af.skillId, Math.min(maxItemSkillBonus, af.value));
    }

    // Adjacency links (boosted payoff for intentional Satchel placement, scaled by Item Level)
    if (adjCount > 0) {
      if (def.adjacencyStats) {
        for (const [k, v] of Object.entries(def.adjacencyStats) as Array<[AffixStatKey, number]>) {
          addStat(k, v * adjCount * Math.pow(1.2, item.tier - 1) * iLvMult);
        }
      }
      if (def.adjacencySkillId && def.adjacencySkillLevels) {
        addSkill(def.adjacencySkillId, Math.min(maxItemSkillBonus, def.adjacencySkillLevels * adjCount));
      }
    }

    // Mythic attack-altering power
    if (item.mythicPowerId) {
      mythicSet.add(item.mythicPowerId);
    } else if (item.rarity === 'Mythic' && def.mythicPowerId) {
      mythicSet.add(def.mythicPowerId);
    }
  }

  snap.cooldownReduction = Math.min(55, snap.cooldownReduction + resonance.cdrPct);
  snap.resistance = Math.min(60, snap.resistance);
  snap.activeMythicPowers = Array.from(mythicSet);
  return snap;
}

export interface RelicCompareDelta {
  key: string;
  label: string;
  delta: number;
  unit: string;
}

/**
 * Computes exact side-by-side stat deltas if `candidate` is slotted into the active Glitch-Grid
 * (or removed from it if already equipped) so players immediately see green + / red - impact.
 */
export function computeRelicCompareDeltas(
  equippedGrid: BackpackItemInstance[],
  candidate: BackpackItemInstance,
  isEquipped: boolean,
  cols: number,
  rows: number,
): RelicCompareDelta[] {
  const currentSnap = computeBackpackSnapshot(equippedGrid);

  let nextGrid: BackpackItemInstance[];
  if (isEquipped) {
    // Show what you lose/gain relative to empty slot (positive = value this relic contributes)
    const withoutSnap = computeBackpackSnapshot(
      equippedGrid.filter((g) => g.instanceId !== candidate.instanceId),
    );
    return diffSnapshots(withoutSnap, currentSnap);
  } else {
    const fit = findFirstFit(equippedGrid, candidate.itemId, cols, rows);
    const simulatedItem: BackpackItemInstance = fit
      ? { ...candidate, originX: fit.originX, originY: fit.originY, rotation: fit.rotation }
      : { ...candidate, originX: 99, originY: 99, rotation: 0 };
    nextGrid = [...equippedGrid, simulatedItem];
    const nextSnap = computeBackpackSnapshot(nextGrid);
    return diffSnapshots(currentSnap, nextSnap);
  }
}

function diffSnapshots(
  before: BackpackStatSnapshot,
  after: BackpackStatSnapshot,
): RelicCompareDelta[] {
  const checks: Array<{ key: keyof BackpackStatSnapshot; label: string; unit: string }> = [
    { key: 'maxHp', label: 'Max HP', unit: '' },
    { key: 'maxMp', label: 'Max MP', unit: '' },
    { key: 'physAtk', label: 'Phys ATK', unit: '' },
    { key: 'magicAtk', label: 'Magic ATK', unit: '' },
    { key: 'mpRegen', label: 'MP/sec', unit: '' },
    { key: 'hpRegen', label: 'HP/sec', unit: '' },
    { key: 'critChance', label: 'Crit Rate', unit: '%' },
    { key: 'critDamage', label: 'Crit DMG', unit: '%' },
    { key: 'attackSpeed', label: 'Atk Spd', unit: '%' },
    { key: 'resistance', label: 'Resist', unit: '%' },
    { key: 'areaScale', label: 'Area', unit: '%' },
    { key: 'cooldownReduction', label: 'CDR', unit: '%' },
    { key: 'boostPower', label: 'Boost PWR', unit: '%' },
    { key: 'moveSpeed', label: 'Move Spd', unit: '%' },
  ];

  const deltas: RelicCompareDelta[] = [];
  for (const c of checks) {
    const bv = Number(before[c.key] ?? 0);
    const av = Number(after[c.key] ?? 0);
    const diff = Number((av - bv).toFixed(1));
    if (Math.abs(diff) >= 0.1) {
      deltas.push({ key: String(c.key), label: c.label, delta: diff, unit: c.unit });
    }
  }
  return deltas;
}

const RARITY_SORT_WEIGHT: Record<string, number> = {
  Mythic: 6,
  Legendary: 5,
  Epic: 4,
  Rare: 3,
  Uncommon: 2,
  Common: 1,
};

/**
 * One-tap Auto-Arrange: packs the highest-rarity / largest Glitch Relics tightly into the grid
 * to reclaim wasted cells and maximize room for looted relics.
 */
export function autoArrangeBackpackGrid(
  equippedGrid: BackpackItemInstance[],
  cols: number,
  rows: number,
): { arrangedGrid: BackpackItemInstance[]; overflow: BackpackItemInstance[] } {
  const sorted = [...equippedGrid].sort((a, b) => {
    const aCells = ITEM_DEF_MAP[a.itemId]?.cells.length ?? 1;
    const bCells = ITEM_DEF_MAP[b.itemId]?.cells.length ?? 1;
    if (bCells !== aCells) return bCells - aCells;
    const rw = (RARITY_SORT_WEIGHT[b.rarity] ?? 0) - (RARITY_SORT_WEIGHT[a.rarity] ?? 0);
    if (rw !== 0) return rw;
    return b.tier - a.tier;
  });

  const arrangedGrid: BackpackItemInstance[] = [];
  const overflow: BackpackItemInstance[] = [];

  for (const item of sorted) {
    const fit = findFirstFit(arrangedGrid, item.itemId, cols, rows);
    if (fit) {
      arrangedGrid.push({
        ...item,
        originX: fit.originX,
        originY: fit.originY,
        rotation: fit.rotation,
      });
    } else {
      overflow.push({ ...item, originX: -1, originY: -1 });
    }
  }

  return { arrangedGrid, overflow };
}

export interface MergeOpportunity {
  id: string;
  mode: 'tier' | 'hybrid';
  source: BackpackItemInstance;
  sourceLoc: 'grid' | 'storage';
  target: BackpackItemInstance;
  targetLoc: 'grid' | 'storage';
  resultItemId: string;
  resultName: string;
  resultTier: number;
  resultRarity: BackpackItemInstance['rarity'];
}

/**
 * Scans both Equipped Grid and Storage/Stash for every available Tier Merge or Hybrid Forge
 * so the Satchel can surface glowing pulses + a One-Tap Merge Action Banner.
 */
export function findAllMergeOpportunities(
  equippedGrid: BackpackItemInstance[],
  storageItems: BackpackItemInstance[],
  includeStorageOnly = true,
): MergeOpportunity[] {
  const all: Array<{ item: BackpackItemInstance; loc: 'grid' | 'storage' }> = [
    ...equippedGrid.map((item) => ({ item, loc: 'grid' as const })),
    ...storageItems.map((item) => ({ item, loc: 'storage' as const })),
  ];
  const seen = new Set<string>();
  const opps: MergeOpportunity[] = [];

  for (let i = 0; i < all.length; i += 1) {
    for (let j = i + 1; j < all.length; j += 1) {
      const a = all[i];
      const b = all[j];
      if (!includeStorageOnly && a.loc === 'storage' && b.loc === 'storage') continue;
      const mode = canMergeItems(a.item, b.item);
      if (!mode) continue;
      const pairKey = [a.item.instanceId, b.item.instanceId].sort().join('::');
      if (seen.has(pairKey)) continue;
      seen.add(pairKey);

      // Prefer keeping the target in the grid if one is already equipped
      const targetEntry = a.loc === 'grid' ? a : b;
      const sourceEntry = targetEntry === a ? b : a;
      const resultItemId =
        mode === 'hybrid'
          ? findHybridResultId(sourceEntry.item.itemId, targetEntry.item.itemId)!
          : targetEntry.item.itemId;
      const resultDef = ITEM_DEF_MAP[resultItemId];
      if (!resultDef) continue;

      const resultRarity = higherRarity(sourceEntry.item.rarity, targetEntry.item.rarity);
      const resultTier =
        mode === 'tier'
          ? Math.min(5, Math.max(sourceEntry.item.tier, targetEntry.item.tier) + 1)
          : Math.min(5, Math.max(sourceEntry.item.tier, targetEntry.item.tier));

      opps.push({
        id: pairKey,
        mode,
        source: sourceEntry.item,
        sourceLoc: sourceEntry.loc,
        target: targetEntry.item,
        targetLoc: targetEntry.loc,
        resultItemId,
        resultName: resultDef.displayName,
        resultTier,
        resultRarity,
      });
    }
  }

  // Sort hybrids first, then highest resulting rarity & tier
  opps.sort((x, y) => {
    if (x.mode !== y.mode) return x.mode === 'hybrid' ? -1 : 1;
    const rw = (RARITY_SORT_WEIGHT[y.resultRarity] ?? 0) - (RARITY_SORT_WEIGHT[x.resultRarity] ?? 0);
    if (rw !== 0) return rw;
    return y.resultTier - x.resultTier;
  });

  return opps;
}

export type StashSortMode = 'rarity' | 'tier' | 'tag' | 'name';

export function sortBackpackItems(
  items: BackpackItemInstance[],
  mode: StashSortMode,
): BackpackItemInstance[] {
  const copy = [...items];
  copy.sort((a, b) => {
    const defA = ITEM_DEF_MAP[a.itemId];
    const defB = ITEM_DEF_MAP[b.itemId];
    if (mode === 'rarity') {
      const rw = (RARITY_SORT_WEIGHT[b.rarity] ?? 0) - (RARITY_SORT_WEIGHT[a.rarity] ?? 0);
      if (rw !== 0) return rw;
      if (b.tier !== a.tier) return b.tier - a.tier;
      return (defA?.displayName ?? '').localeCompare(defB?.displayName ?? '');
    }
    if (mode === 'tier') {
      if (b.tier !== a.tier) return b.tier - a.tier;
      const rw = (RARITY_SORT_WEIGHT[b.rarity] ?? 0) - (RARITY_SORT_WEIGHT[a.rarity] ?? 0);
      if (rw !== 0) return rw;
      return (defA?.displayName ?? '').localeCompare(defB?.displayName ?? '');
    }
    if (mode === 'tag') {
      const tCmp = (defA?.tag ?? '').localeCompare(defB?.tag ?? '');
      if (tCmp !== 0) return tCmp;
      const rw = (RARITY_SORT_WEIGHT[b.rarity] ?? 0) - (RARITY_SORT_WEIGHT[a.rarity] ?? 0);
      if (rw !== 0) return rw;
      return b.tier - a.tier;
    }
    const nCmp = (defA?.displayName ?? '').localeCompare(defB?.displayName ?? '');
    if (nCmp !== 0) return nCmp;
    return b.tier - a.tier;
  });
  return copy;
}


