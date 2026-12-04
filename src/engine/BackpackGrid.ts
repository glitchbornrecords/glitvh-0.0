import { GridCell, ItemInstance } from '../data/items';

export const GRID_COLS = 6;
export const GRID_ROWS = 5;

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

export function getOccupiedCells(item: ItemInstance): GridCell[] {
  if (item.originX < 0 || item.originY < 0) return [];
  return getRotatedCells(item.def.cells, item.rotation).map((c) => ({
    x: item.originX + c.x,
    y: item.originY + c.y,
  }));
}

export function canPlaceOnGrid(
  items: ItemInstance[],
  candidate: ItemInstance,
  originX: number,
  originY: number,
  rotation: number,
): boolean {
  const cells = getRotatedCells(candidate.def.cells, rotation).map((c) => ({
    x: originX + c.x,
    y: originY + c.y,
  }));
  for (const c of cells) {
    if (c.x < 0 || c.y < 0 || c.x >= GRID_COLS || c.y >= GRID_ROWS) return false;
  }
  for (const other of items) {
    if (other.instanceId === candidate.instanceId) continue;
    const otherCells = getOccupiedCells(other);
    for (const oc of otherCells) {
      if (cells.some((c) => c.x === oc.x && c.y === oc.y)) return false;
    }
  }
  return true;
}

export function findFirstFit(
  items: ItemInstance[],
  candidate: ItemInstance,
): { originX: number; originY: number; rotation: number } | null {
  for (let rot = 0; rot < 4; rot += 1) {
    for (let y = 0; y < GRID_ROWS; y += 1) {
      for (let x = 0; x < GRID_COLS; x += 1) {
        if (canPlaceOnGrid(items, candidate, x, y, rot)) {
          return { originX: x, originY: y, rotation: rot };
        }
      }
    }
  }
  return null;
}

export interface ResonanceBonusSummary {
  resonances: string[];
  bonusAtk: number;
  bonusCritChance: number;
  bonusMaxHp: number;
  bonusMaxMp: number;
  bonusSiphon: number;
  bonusSpeedPct: number;
  bonusArmorPct: number;
}

function areAdjacent(a: GridCell[], b: GridCell[]): boolean {
  for (const ca of a) {
    for (const cb of b) {
      if (Math.abs(ca.x - cb.x) + Math.abs(ca.y - cb.y) === 1) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Evaluates all items placed inside the 6x5 Spatial Glitch-Grid + computes Adjacency Resonances!
 */
export function evaluateBackpackGrid(satchel: ItemInstance[]): ResonanceBonusSummary {
  const placed = satchel.filter((it) => it.originX >= 0 && it.originY >= 0);
  const res: ResonanceBonusSummary = {
    resonances: [],
    bonusAtk: 0,
    bonusCritChance: 0,
    bonusMaxHp: 0,
    bonusMaxMp: 0,
    bonusSiphon: 0,
    bonusSpeedPct: 0,
    bonusArmorPct: 0,
  };

  for (const it of placed) {
    const s = it.def.stats;
    if (!s) continue;
    if (s.attackPower) res.bonusAtk += s.attackPower;
    if (s.critChance) res.bonusCritChance += s.critChance;
    if (s.maxHp) res.bonusMaxHp += s.maxHp;
    if (s.maxMp) res.bonusMaxMp += s.maxMp;
    if (s.siphonBonus) res.bonusSiphon += s.siphonBonus;
    if (s.moveSpeedPct) res.bonusSpeedPct += s.moveSpeedPct;
    if (s.armorPct) res.bonusArmorPct += s.armorPct;
  }

  // Compute pairwise adjacency resonances
  const seenPairs = new Set<string>();
  for (let i = 0; i < placed.length; i += 1) {
    const a = placed[i];
    const ca = getOccupiedCells(a);
    for (let j = i + 1; j < placed.length; j += 1) {
      const b = placed[j];
      const cb = getOccupiedCells(b);
      if (!areAdjacent(ca, cb)) continue;

      const kinds = [a.def.kind, b.def.kind].sort().join('+');
      const pairKey = `${kinds}:${i}:${j}`;
      if (seenPairs.has(pairKey)) continue;
      seenPairs.add(pairKey);

      if (kinds === 'Relic+Weapon') {
        res.bonusAtk += 6;
        res.bonusCritChance += 8;
        res.resonances.push('Weapon ↔ Relic: +6 ATK · +8% Crit');
      } else if (kinds === 'Armor+Phial') {
        res.bonusMaxHp += 20;
        res.resonances.push('Armor ↔ Phial: +20 Max HP');
      } else if (kinds === 'Relic+Scroll' || kinds === 'Phial+Scroll') {
        res.bonusMaxMp += 16;
        res.bonusSiphon += 2;
        res.resonances.push('Scroll Conduit: +16 Max MP · +2 Siphon');
      } else if (kinds === 'Phial+Phial') {
        res.bonusMaxHp += 10;
        res.bonusMaxMp += 10;
        res.resonances.push('Catalyst Pair: +10 HP · +10 MP');
      } else if (kinds === 'Scroll+Weapon') {
        res.bonusAtk += 8;
        res.resonances.push('Inked Rune Edge: +8 ATK');
      }
    }
  }

  return res;
}
