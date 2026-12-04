import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpDown,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  GripVertical,
  LayoutGrid,
  Link2,
  Lock,
  PackageOpen,
  RotateCw,
  Scale,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { BackpackItemInstance, CoreSkillId, RARITY_META } from '../data/types';
import {
  computeSalvageValue,
  getItemLevel,
  getItemLevelMaxSkillBonus,
  getItemLevelStatMultiplier,
  getTierMultiplier,
  HYBRID_RECIPES,
  ITEM_DEF_MAP,
  ITEM_TAG_COLORS,
  MYTHIC_POWERS,
} from '../data/items';
import { ALL_MAGIC_SKILL_IDS, CORE_SKILLS, isMythicPowerActiveForSkills } from '../data/skills';
import {
  autoArrangeBackpackGrid,
  canMergeItems,
  canPlaceOnGrid,
  computeAdjacencyLinks,
  computeBackpackSnapshot,
  computeRelicCompareDeltas,
  FEATURE_AUTO_SYNERGY_PAYWALL,
  findAllMergeOpportunities,
  findFirstFit,
  getFootprintBounds,
  getOccupiedCells,
  getRotatedCells,
  isAutoSynergyUnlocked,
  MergeOpportunity,
  mergeTwoItems,
  previewPlacementSynergies,
  sanitizeBackpackGrid,
  solveAutoSynergyGrid,
  sortBackpackItems,
  StashSortMode,
} from '../engine/BackpackEngine';
import { GothicItemIcon } from './GothicItemIcon';
import { GothicFiligreeFrame } from './GothicFiligreeFrame';
import { RecipeBlueprintDetails } from './RecipeBlueprintDetails';

import leatherSatchelBgUrl from '../assets/images/diegetic_open_satchel_1796348268832.jpg';

interface BackpackModalProps {
  mode: 'hub' | 'run';
  embedded?: boolean;
  cols: number;
  rows: number;
  equippedGrid: BackpackItemInstance[];
  stashOrTray: BackpackItemInstance[];
  activeSkills?: CoreSkillId[];
  characterLevel?: number;
  hasSupporterPass?: boolean;
  riskTier: number;
  dropLuckRank: number;
  onUpdateItems: (
    nextGrid: BackpackItemInstance[],
    nextStashOrTray: BackpackItemInstance[],
    salvageXpGained?: number,
    salvageShardsGained?: number,
  ) => void;
  onUnequipAll?: () => void;
  onClose: () => void;
  onPlayMergeSfx: () => void;
}

type SelectionSource = 'grid' | 'storage';

const ROMAN_TIERS = ['I', 'II', 'III', 'IV', 'V'];
const SORT_CYCLE: StashSortMode[] = ['rarity', 'tier', 'tag', 'name'];
const SORT_LABELS: Record<StashSortMode, string> = {
  rarity: 'Rarity',
  tier: 'Tier',
  tag: 'Type',
  name: 'Name',
};

function toRomanTier(tier: number): string {
  return ROMAN_TIERS[Math.max(0, Math.min(ROMAN_TIERS.length - 1, tier - 1))] ?? `${tier}`;
}

/**
 * ZERO-SCROLL ANDROID LEATHER SATCHEL BACKPACK
 * - Grid pinned cleanly at top/left; Stash & Inspector sit right beside/below so players equip items in sequence for adjacency links
 * - One-Tap Merge Action Banner + golden-violet .merge-pulse-ring halos on mergeable relics
 * - Stash Sort cycling Rarity -> Tier -> Type -> Name
 * - Safe "Unequip All" button (replaces destructive Reset completely — never deletes items!)
 * - Mid-Run Equip Lock (`mode === 'run'`): prevents equipping newly looted floor items until Sanctuary while still allowing inspection & quick-salvage of Run Haul
 */
export const BackpackModal: React.FC<BackpackModalProps> = ({
  mode,
  embedded = false,
  cols,
  rows,
  equippedGrid,
  stashOrTray,
  activeSkills,
  characterLevel = 999,
  hasSupporterPass = false,
  onUpdateItems,
  onUnequipAll,
  onClose,
  onPlayMergeSfx,
}) => {
  const isRunLocked = mode === 'run';
  const autoSynergyUnlocked = isAutoSynergyUnlocked(hasSupporterPass);
  const autoSynergyPaywallLocked = FEATURE_AUTO_SYNERGY_PAYWALL && !autoSynergyUnlocked;
  const isLevelLocked = useCallback(
    (item: BackpackItemInstance) => getItemLevel(item) > characterLevel,
    [characterLevel],
  );
  const ownedSkillSet = useMemo(
    () => (activeSkills ? new Set<CoreSkillId>(activeSkills) : null),
    [activeSkills],
  );
  const [selectedId, setSelectedId] = useState<string | null>(
    equippedGrid[0]?.instanceId ?? stashOrTray[0]?.instanceId ?? null,
  );
  const [selectedSource, setSelectedSource] = useState<SelectionSource>(
    equippedGrid[0] ? 'grid' : 'storage',
  );
  const [pendingRotation, setPendingRotation] = useState(0);
  const [hoverCell, setHoverCell] = useState<{ x: number; y: number } | null>(null);
  const [rightPane, setRightPane] = useState<'stash' | 'inspect' | 'recipes'>('stash');
  const [expandedRecipeId, setExpandedRecipeId] = useState<string | null>(
    HYBRID_RECIPES[0]?.resultId ?? null,
  );
  const [sortMode, setSortMode] = useState<StashSortMode>('rarity');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [autoSynergyToast, setAutoSynergyToast] = useState<string | null>(null);
  const autoSynergyToastTimerRef = useRef<number | null>(null);
  const [viewportW, setViewportW] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1024,
  );

  useEffect(() => {
    return () => {
      if (autoSynergyToastTimerRef.current !== null) {
        window.clearTimeout(autoSynergyToastTimerRef.current);
      }
    };
  }, []);

  // Live Pointer Drag-and-Hold State
  const boardRef = useRef<HTMLDivElement | null>(null);
  const suppressNextClickRef = useRef(false);
  const [dragState, setDragState] = useState<{
    item: BackpackItemInstance;
    source: SelectionSource;
    rotation: number;
    pointerId: number;
    startX: number;
    startY: number;
    clientX: number;
    clientY: number;
    active: boolean;
    hoverCell: { x: number; y: number } | null;
  } | null>(null);

  // Strict sanitizer wrapper on EVERY inventory commit so overlapping/over-capacity bags are impossible
  const commitItems = useCallback(
    (
      nextGrid: BackpackItemInstance[],
      nextStorage: BackpackItemInstance[],
      salvageXpGained?: number,
      salvageShardsGained?: number,
    ) => {
      const { validGrid, evicted } = sanitizeBackpackGrid(nextGrid, cols, rows);
      const gridIds = new Set(validGrid.map((g) => g.instanceId));
      const mergedStorage: BackpackItemInstance[] = [];
      const seenStorage = new Set<string>();
      for (const s of [...evicted, ...nextStorage]) {
        if (!s || !s.instanceId || gridIds.has(s.instanceId) || seenStorage.has(s.instanceId)) {
          continue;
        }
        seenStorage.add(s.instanceId);
        mergedStorage.push({ ...s, originX: -1, originY: -1 });
      }
      onUpdateItems(validGrid, mergedStorage, salvageXpGained, salvageShardsGained);
    },
    [cols, rows, onUpdateItems],
  );

  useEffect(() => {
    const onResize = () => setViewportW(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const sortedStorage = useMemo(
    () => sortBackpackItems(stashOrTray, sortMode),
    [stashOrTray, sortMode],
  );

  const selectedItem = useMemo(() => {
    const inGrid = equippedGrid.find((i) => i.instanceId === selectedId);
    if (inGrid) return inGrid;
    return stashOrTray.find((i) => i.instanceId === selectedId) ?? null;
  }, [equippedGrid, stashOrTray, selectedId]);

  const snapshot = useMemo(() => computeBackpackSnapshot(equippedGrid), [equippedGrid]);
  const adjacencyLinks = useMemo(() => computeAdjacencyLinks(equippedGrid), [equippedGrid]);

  // High-visibility merge opportunities (Hub mode only; locked during runs)
  const mergeOpportunities = useMemo(
    () => (isRunLocked ? [] : findAllMergeOpportunities(equippedGrid, stashOrTray)),
    [equippedGrid, stashOrTray, isRunLocked],
  );

  const mergeableInstanceIds = useMemo(() => {
    const set = new Set<string>();
    for (const op of mergeOpportunities) {
      set.add(op.source.instanceId);
      set.add(op.target.instanceId);
    }
    return set;
  }, [mergeOpportunities]);

  const compareDeltas = useMemo(() => {
    if (!selectedItem) return [];
    const isEquipped = equippedGrid.some((g) => g.instanceId === selectedItem.instanceId);
    return computeRelicCompareDeltas(equippedGrid, selectedItem, isEquipped, cols, rows);
  }, [equippedGrid, selectedItem, cols, rows]);

  const cellOwnerMap = useMemo(() => {
    const map = new Map<string, BackpackItemInstance>();
    for (const item of equippedGrid) {
      for (const c of getOccupiedCells(item)) {
        map.set(`${c.x},${c.y}`, item);
      }
    }
    return map;
  }, [equippedGrid]);

  // Portrait-native cell geometry so 6x5 ALWAYS fits cleanly inside both phones and desktop portrait frame
  const effectiveW = Math.min(viewportW, 440);
  const gapPx = 4;
  const maxBoardW = Math.min(effectiveW - 44, 332);
  const maxBoardH = 228;
  const cellPx = Math.max(
    36,
    Math.min(
      52,
      Math.floor((maxBoardW - (cols - 1) * gapPx) / cols),
      Math.floor((maxBoardH - (rows - 1) * gapPx) / rows),
    ),
  );
  const boardW = cols * cellPx + (cols - 1) * gapPx;
  const boardH = rows * cellPx + (rows - 1) * gapPx;

  const itemGeometry = useMemo(() => {
    const map = new Map<
      string,
      {
        cells: Array<{ x: number; y: number }>;
        cellSet: Set<string>;
        minX: number;
        maxX: number;
        minY: number;
        maxY: number;
        centerPxX: number;
        centerPxY: number;
        boxLeft: number;
        boxTop: number;
        boxW: number;
        boxH: number;
        isLShape: boolean;
        clipPath?: string;
        elbowCell: { x: number; y: number };
        badgeCell: { x: number; y: number };
      }
    >();

    for (const item of equippedGrid) {
      const cells = getOccupiedCells(item);
      if (cells.length === 0) continue;
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      let sumX = 0;
      let sumY = 0;
      const cellSet = new Set<string>();
      for (const c of cells) {
        cellSet.add(`${c.x},${c.y}`);
        if (c.x < minX) minX = c.x;
        if (c.x > maxX) maxX = c.x;
        if (c.y < minY) minY = c.y;
        if (c.y > maxY) maxY = c.y;
        sumX += c.x * (cellPx + gapPx) + cellPx * 0.5;
        sumY += c.y * (cellPx + gapPx) + cellPx * 0.5;
      }
      const boxLeft = minX * (cellPx + gapPx);
      const boxTop = minY * (cellPx + gapPx);
      const spanW = maxX - minX + 1;
      const spanH = maxY - minY + 1;
      const boxW = spanW * cellPx + (spanW - 1) * gapPx;
      const boxH = spanH * cellPx + (spanH - 1) * gapPx;

      // Detect 3-cell L-shaped relics (2x2 bounding box with 1 hollow corner cell)
      const isLShape = spanW === 2 && spanH === 2 && cells.length === 3;
      let clipPath: string | undefined;
      let elbowCell = cells[0];
      if (isLShape) {
        // Find the elbow cell (the occupied cell touching both other occupied cells orthogonally)
        for (const c of cells) {
          let neighbors = 0;
          if (cellSet.has(`${c.x + 1},${c.y}`)) neighbors += 1;
          if (cellSet.has(`${c.x - 1},${c.y}`)) neighbors += 1;
          if (cellSet.has(`${c.x},${c.y + 1}`)) neighbors += 1;
          if (cellSet.has(`${c.x},${c.y - 1}`)) neighbors += 1;
          if (neighbors >= 2) {
            elbowCell = c;
            break;
          }
        }
        // Trace exact 6-vertex L-polygon excluding the hollow 4th quadrant so nothing overlaps onto neighboring squares
        const mid = cellPx + gapPx * 0.5;
        const hasTL = cellSet.has(`${minX},${minY}`);
        const hasTR = cellSet.has(`${maxX},${minY}`);
        const hasBL = cellSet.has(`${minX},${maxY}`);
        const hasBR = cellSet.has(`${maxX},${maxY}`);
        if (!hasBR) {
          clipPath = `polygon(0px 0px, ${boxW}px 0px, ${boxW}px ${mid}px, ${mid}px ${mid}px, ${mid}px ${boxH}px, 0px ${boxH}px)`;
        } else if (!hasBL) {
          clipPath = `polygon(0px 0px, ${boxW}px 0px, ${boxW}px ${boxH}px, ${mid}px ${boxH}px, ${mid}px ${mid}px, 0px ${mid}px)`;
        } else if (!hasTR) {
          clipPath = `polygon(0px 0px, ${mid}px 0px, ${mid}px ${mid}px, ${boxW}px ${mid}px, ${boxW}px ${boxH}px, 0px ${boxH}px)`;
        } else if (!hasTL) {
          clipPath = `polygon(${mid}px 0px, ${boxW}px 0px, ${boxW}px ${boxH}px, 0px ${boxH}px, 0px ${mid}px, ${mid}px ${mid}px)`;
        }
      }

      // Top-rightmost occupied cell for Mythic star badge so it never floats over a hollow corner
      const badgeCell = cells.reduce((best, c) => {
        if (c.y < best.y || (c.y === best.y && c.x > best.x)) return c;
        return best;
      }, cells[0]);

      map.set(item.instanceId, {
        cells,
        cellSet,
        minX,
        maxX,
        minY,
        maxY,
        centerPxX: sumX / cells.length,
        centerPxY: sumY / cells.length,
        boxLeft,
        boxTop,
        boxW,
        boxH,
        isLShape,
        clipPath,
        elbowCell,
        badgeCell,
      });
    }
    return map;
  }, [equippedGrid, cellPx, gapPx]);

  // Unified held item (either actively dragged via pointer OR currently selected while hovering)
  const activeHeldItem = dragState?.active ? dragState.item : selectedItem;
  const activeHeldRotation = dragState?.active ? dragState.rotation : pendingRotation;
  const activePreviewCell = dragState?.active ? dragState.hoverCell : hoverCell;

  // Detect if pointer is currently hovering over a mergeable partner on the board
  const dragMergeTarget = useMemo(() => {
    if (isRunLocked || !dragState?.active || !dragState.hoverCell) return null;
    const occ = cellOwnerMap.get(`${dragState.hoverCell.x},${dragState.hoverCell.y}`);
    if (!occ || occ.instanceId === dragState.item.instanceId) return null;
    const mode = canMergeItems(dragState.item, occ);
    return mode ? { target: occ, mode } : null;
  }, [isRunLocked, dragState, cellOwnerMap]);

  // Compute live placement + synergy preview whenever holding/dragging OR hovering with a selected relic
  const liveSynergyPreview = useMemo(() => {
    if (isRunLocked || !activeHeldItem) return null;
    const originX = activePreviewCell ? activePreviewCell.x : null;
    const originY = activePreviewCell ? activePreviewCell.y : null;
    return previewPlacementSynergies(
      equippedGrid,
      activeHeldItem,
      originX,
      originY,
      activeHeldRotation,
      cols,
      rows,
    );
  }, [isRunLocked, activeHeldItem, activePreviewCell, activeHeldRotation, equippedGrid, cols, rows]);

  const hoverPreview = useMemo(() => {
    if (isRunLocked || !activePreviewCell || !activeHeldItem) return null;
    const def = ITEM_DEF_MAP[activeHeldItem.itemId];
    if (!def) return null;
    if (!dragState?.active) {
      const occ = cellOwnerMap.get(`${activePreviewCell.x},${activePreviewCell.y}`);
      if (occ && occ.instanceId !== activeHeldItem.instanceId) return null;
    }
    const cells = getRotatedCells(def.cells, activeHeldRotation).map((c) => ({
      x: activePreviewCell.x + c.x,
      y: activePreviewCell.y + c.y,
    }));
    const valid = liveSynergyPreview?.valid ?? false;
    return {
      valid,
      isMergeHover: Boolean(dragMergeTarget),
      cells,
      set: new Set(cells.map((c) => `${c.x},${c.y}`)),
    };
  }, [
    isRunLocked,
    activePreviewCell,
    activeHeldItem,
    dragState,
    cellOwnerMap,
    activeHeldRotation,
    liveSynergyPreview,
    dragMergeTarget,
  ]);

  // Centroid of the currently previewed held relic for drawing live SVG synergy beams
  const previewCentroid = useMemo(() => {
    if (!hoverPreview || !hoverPreview.valid || hoverPreview.cells.length === 0) return null;
    let sx = 0;
    let sy = 0;
    for (const c of hoverPreview.cells) {
      sx += c.x * (cellPx + gapPx) + cellPx * 0.5;
      sy += c.y * (cellPx + gapPx) + cellPx * 0.5;
    }
    return { x: sx / hoverPreview.cells.length, y: sy / hoverPreview.cells.length };
  }, [hoverPreview, cellPx, gapPx]);

  // Floating ghost piece uses translate(-50%, -62%) on a ~78px tall container (60px icon box + 18px label),
  // lifting the visual icon center 18px above clientY (0.62 * 78 - 30 ≈ 18.4px).
  const DRAG_GHOST_Y_OFFSET_PX = 18;

  // Convert client pointer coordinates into grid (x, y) centered on the dragged piece's visual ghost footprint
  const resolveBoardCellFromPointer = useCallback(
    (clientX: number, clientY: number, itemId: string, rotation: number): { x: number; y: number } | null => {
      const el = boardRef.current;
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      const adjustedY = clientY - DRAG_GHOST_Y_OFFSET_PX;
      const pad = cellPx * 0.6;
      if (
        clientX < rect.left - pad ||
        clientX > rect.right + pad ||
        adjustedY < rect.top - pad ||
        adjustedY > rect.bottom + pad
      ) {
        return null;
      }
      const def = ITEM_DEF_MAP[itemId];
      const rotCells = def ? getRotatedCells(def.cells, rotation) : [{ x: 0, y: 0 }];
      const bounds = getFootprintBounds(rotCells);
      const step = cellPx + gapPx;
      const relX = clientX - rect.left;
      const relY = adjustedY - rect.top;
      const rawX = Math.floor((relX - ((bounds.width - 1) * step) * 0.5) / step);
      const rawY = Math.floor((relY - ((bounds.height - 1) * step) * 0.5) / step);
      return {
        x: Math.max(0, Math.min(cols - 1, rawX)),
        y: Math.max(0, Math.min(rows - 1, rawY)),
      };
    },
    [cellPx, gapPx, cols, rows],
  );

  // Global window pointer move / up listeners for silky mouse & touch drag-and-drop
  useEffect(() => {
    if (!dragState) return;
    const onMove = (e: PointerEvent) => {
      if (e.pointerId !== dragState.pointerId) return;
      const dx = e.clientX - dragState.startX;
      const dy = e.clientY - dragState.startY;
      const movedEnough = dragState.active || Math.hypot(dx, dy) > 6;
      const nextCell = movedEnough
        ? resolveBoardCellFromPointer(e.clientX, e.clientY, dragState.item.itemId, dragState.rotation)
        : dragState.hoverCell;
      setDragState((prev) =>
        prev
          ? {
              ...prev,
              clientX: e.clientX,
              clientY: e.clientY,
              active: movedEnough,
              hoverCell: nextCell,
            }
          : null,
      );
    };

    const onUp = (e: PointerEvent) => {
      if (e.pointerId !== dragState.pointerId) return;
      if (dragState.active) {
        suppressNextClickRef.current = true;
        window.setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 80);

        const dropCell = resolveBoardCellFromPointer(
          e.clientX,
          e.clientY,
          dragState.item.itemId,
          dragState.rotation,
        );
        if (dropCell && !isRunLocked) {
          const occ = cellOwnerMap.get(`${dropCell.x},${dropCell.y}`);
          // 1) Check direct drop-to-merge (with Sanctuary Stash fallback if grid is packed!)
          if (occ && occ.instanceId !== dragState.item.instanceId) {
            const mergeKind = canMergeItems(dragState.item, occ);
            if (mergeKind) {
              const baseGrid = equippedGrid.filter(
                (g) =>
                  g.instanceId !== dragState.item.instanceId &&
                  g.instanceId !== occ.instanceId,
              );
              const baseStorage = stashOrTray.filter(
                (s) =>
                  s.instanceId !== dragState.item.instanceId &&
                  s.instanceId !== occ.instanceId,
              );
              const merged = mergeTwoItems(dragState.item, occ, equippedGrid, cols, rows);
              if (merged && !isLevelLocked(merged)) {
                commitItems([...baseGrid, merged], baseStorage);
                onPlayMergeSfx();
                setSelectedId(merged.instanceId);
                setSelectedSource('grid');
                setPendingRotation(merged.rotation);
                setRightPane('inspect');
                const resName = ITEM_DEF_MAP[merged.itemId]?.displayName ?? merged.itemId;
                setStatusMessage(
                  mergeKind === 'hybrid'
                    ? `Hybrid Forged: ${resName} (iLv ${getItemLevel(merged)})!`
                    : `Merged into ${resName} ${toRomanTier(merged.tier)} (iLv ${getItemLevel(merged)})!`,
                );
                setDragState(null);
                return;
              }
              const mergedStash = mergeTwoItems(
                dragState.item,
                { ...occ, originX: 0, originY: 0 },
                [],
                cols,
                rows,
              );
              if (mergedStash) {
                const unstashed: BackpackItemInstance = { ...mergedStash, originX: -1, originY: -1 };
                commitItems(baseGrid, [unstashed, ...baseStorage]);
                onPlayMergeSfx();
                setSelectedId(unstashed.instanceId);
                setSelectedSource('storage');
                setPendingRotation(unstashed.rotation);
                setRightPane('inspect');
                const resName = ITEM_DEF_MAP[unstashed.itemId]?.displayName ?? unstashed.itemId;
                const reqMsg = isLevelLocked(unstashed)
                  ? `Req Lv ${getItemLevel(unstashed)} → Stash`
                  : 'Satchel packed → Stash';
                setStatusMessage(
                  mergeKind === 'hybrid'
                    ? `Hybrid Forged: ${resName} (${reqMsg})!`
                    : `Merged ${resName} ${toRomanTier(unstashed.tier)} (${reqMsg})!`,
                );
                setDragState(null);
                return;
              }
            }
          }

          // Block equipping over-level relics from Stash into active Satchel
          if (dragState.source === 'storage' && isLevelLocked(dragState.item)) {
            setStatusMessage(
              `Requires Character Level ${getItemLevel(dragState.item)} to equip — keep in Stash, Merge, or Salvage.`,
            );
            setDragState(null);
            return;
          }

          // 2) Check direct drop-to-place (allowing slight 1-cell forgiveness if right next to edge)
          const tryCoords = [
            dropCell,
            { x: dropCell.x - 1, y: dropCell.y },
            { x: dropCell.x, y: dropCell.y - 1 },
          ];
          let placedCoord: { x: number; y: number } | null = null;
          for (const c of tryCoords) {
            if (
              canPlaceOnGrid(
                equippedGrid,
                dragState.item.itemId,
                c.x,
                c.y,
                dragState.rotation,
                cols,
                rows,
                dragState.source === 'grid' ? dragState.item.instanceId : undefined,
              )
            ) {
              placedCoord = c;
              break;
            }
          }

          if (placedCoord) {
            const placed: BackpackItemInstance = {
              ...dragState.item,
              originX: placedCoord.x,
              originY: placedCoord.y,
              rotation: dragState.rotation,
            };
            const nextGrid =
              dragState.source === 'grid'
                ? equippedGrid.map((g) => (g.instanceId === dragState.item.instanceId ? placed : g))
                : [...equippedGrid, placed];
            const nextStorage =
              dragState.source === 'storage'
                ? stashOrTray.filter((s) => s.instanceId !== dragState.item.instanceId)
                : stashOrTray;
            commitItems(nextGrid, nextStorage);
            setSelectedId(placed.instanceId);
            setSelectedSource('grid');
            setPendingRotation(dragState.rotation);
            const synPreview = previewPlacementSynergies(
              nextGrid,
              placed,
              placed.originX,
              placed.originY,
              placed.rotation,
              cols,
              rows,
            );
            setStatusMessage(
              synPreview.candidateLinks.length > 0
                ? `Slotted with ${synPreview.candidateLinks.length} active synergy link${synPreview.candidateLinks.length > 1 ? 's' : ''}!`
                : 'Slotted into Satchel.',
            );
          } else {
            setStatusMessage('Blocked — tap Rotate or drop on open slots.');
          }
        }
      }
      setDragState(null);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [
    dragState,
    resolveBoardCellFromPointer,
    isRunLocked,
    isLevelLocked,
    cellOwnerMap,
    equippedGrid,
    stashOrTray,
    cols,
    rows,
    commitItems,
    onPlayMergeSfx,
  ]);

  const startPointerDrag = (
    e: React.PointerEvent,
    item: BackpackItemInstance,
    source: SelectionSource,
  ) => {
    if (isRunLocked || e.button > 0) return;
    setSelectedId(item.instanceId);
    setSelectedSource(source);
    const rot = item.instanceId === selectedId ? pendingRotation : item.rotation;
    setPendingRotation(rot);
    setDragState({
      item,
      source,
      rotation: rot,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      clientX: e.clientX,
      clientY: e.clientY,
      active: false,
      hoverCell:
        source === 'grid' && item.originX >= 0 && item.originY >= 0
          ? { x: item.originX, y: item.originY }
          : null,
    });
  };

  const rotateActiveDrag = useCallback(() => {
    setDragState((prev) => {
      if (!prev || !prev.active) return prev;
      const nextRot = (prev.rotation + 1) % 4;
      const nextHover = resolveBoardCellFromPointer(
        prev.clientX,
        prev.clientY,
        prev.item.itemId,
        nextRot,
      );
      return { ...prev, rotation: nextRot, hoverCell: nextHover };
    });
    setPendingRotation((r) => (r + 1) % 4);
  }, [resolveBoardCellFromPointer]);

  const isDraggingActiveRef = useRef(false);
  isDraggingActiveRef.current = Boolean(dragState?.active);
  const rotateActiveDragRef = useRef(rotateActiveDrag);
  rotateActiveDragRef.current = rotateActiveDrag;
  const handleRotateSelectedRef = useRef<() => void>(() => {});

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === 'r' || e.key === 'R') && !isRunLocked) {
        if (isDraggingActiveRef.current) {
          rotateActiveDragRef.current();
        } else {
          handleRotateSelectedRef.current();
        }
      } else if (e.key === 'Escape' && !embedded) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isRunLocked, embedded, onClose]);

  const flashMsg = (msg: string) => setStatusMessage(msg);

  const handleSelectItem = (item: BackpackItemInstance, source: SelectionSource) => {
    setSelectedId(item.instanceId);
    setSelectedSource(source);
    setPendingRotation(item.rotation);
    setRightPane('inspect');
    setStatusMessage(null);
  };

  const handleCycleSort = () => {
    const idx = SORT_CYCLE.indexOf(sortMode);
    const next = SORT_CYCLE[(idx + 1) % SORT_CYCLE.length];
    setSortMode(next);
    flashMsg(`Sorted by ${SORT_LABELS[next]}.`);
  };

  const handleExecuteOneTapMerge = (op: MergeOpportunity) => {
    if (isRunLocked) return;
    const baseGrid = equippedGrid.filter(
      (g) => g.instanceId !== op.source.instanceId && g.instanceId !== op.target.instanceId,
    );
    const baseStorage = stashOrTray.filter(
      (s) => s.instanceId !== op.source.instanceId && s.instanceId !== op.target.instanceId,
    );

    // Try merging onto grid anchor if either item was equipped AND resulting iLv is equippable, else into stash
    const mergedOnGrid = mergeTwoItems(op.source, op.target, equippedGrid, cols, rows);
    if (
      mergedOnGrid &&
      !isLevelLocked(mergedOnGrid) &&
      (op.sourceLoc === 'grid' || op.targetLoc === 'grid')
    ) {
      commitItems([...baseGrid, mergedOnGrid], baseStorage);
      setSelectedId(mergedOnGrid.instanceId);
      setSelectedSource('grid');
      setPendingRotation(mergedOnGrid.rotation);
      onPlayMergeSfx();
      const resName = ITEM_DEF_MAP[mergedOnGrid.itemId]?.displayName ?? mergedOnGrid.itemId;
      flashMsg(
        op.mode === 'hybrid'
          ? `Hybrid Forged: ${resName} (${mergedOnGrid.rarity} ${toRomanTier(mergedOnGrid.tier)} · iLv ${getItemLevel(mergedOnGrid)})!`
          : `Merged into ${resName} Tier ${toRomanTier(mergedOnGrid.tier)} (iLv ${getItemLevel(mergedOnGrid)})!`,
      );
      return;
    }

    // Both in stash (or grid full / over-level result): merge into stash directly
    const mergedStash = mergeTwoItems(
      op.source,
      { ...op.target, originX: 0, originY: 0 },
      [],
      cols,
      rows,
    );
    if (mergedStash) {
      const unstashed: BackpackItemInstance = { ...mergedStash, originX: -1, originY: -1 };
      commitItems(baseGrid, [unstashed, ...baseStorage]);
      setSelectedId(unstashed.instanceId);
      setSelectedSource('storage');
      onPlayMergeSfx();
      const resName = ITEM_DEF_MAP[unstashed.itemId]?.displayName ?? unstashed.itemId;
      const reqSuffix = isLevelLocked(unstashed)
        ? ` (Req Lv ${getItemLevel(unstashed)})`
        : '';
      flashMsg(
        op.mode === 'hybrid'
          ? `Hybrid Forged: ${resName}${reqSuffix} → Stash!`
          : `Merged ${resName} Tier ${toRomanTier(unstashed.tier)}${reqSuffix} → Stash!`,
      );
    }
  };

  const handleRotateSelected = () => {
    if (isRunLocked || !selectedItem) return;
    const nextRot = (pendingRotation + 1) % 4;
    if (selectedSource === 'grid') {
      if (
        canPlaceOnGrid(
          equippedGrid,
          selectedItem.itemId,
          selectedItem.originX,
          selectedItem.originY,
          nextRot,
          cols,
          rows,
          selectedItem.instanceId,
        )
      ) {
        const updated = equippedGrid.map((g) =>
          g.instanceId === selectedItem.instanceId ? { ...g, rotation: nextRot } : g,
        );
        setPendingRotation(nextRot);
        commitItems(updated, stashOrTray);
        flashMsg('Rotated 90°.');
      } else {
        setPendingRotation(nextRot);
        flashMsg('Rotated preview — drag or tap an open slot to place.');
      }
    } else {
      setPendingRotation(nextRot);
    }
  };
  handleRotateSelectedRef.current = handleRotateSelected;

  const showAutoSynergyToast = (msg: string) => {
    setAutoSynergyToast(msg);
    if (autoSynergyToastTimerRef.current !== null) {
      window.clearTimeout(autoSynergyToastTimerRef.current);
    }
    autoSynergyToastTimerRef.current = window.setTimeout(() => {
      setAutoSynergyToast(null);
      autoSynergyToastTimerRef.current = null;
    }, 2800);
  };

  const handleAutoSynergy = () => {
    if (isRunLocked) return;
    if (autoSynergyPaywallLocked) {
      const msg = 'Supporter Pass feature — unlock Auto-Synergy in Sanctuary.';
      flashMsg(msg);
      showAutoSynergyToast(msg);
      return;
    }
    const result = solveAutoSynergyGrid(
      equippedGrid,
      stashOrTray,
      cols,
      rows,
      characterLevel,
    );
    commitItems(result.equippedGrid, result.hubStash);
    onPlayMergeSfx();
    const linkWord = result.resonanceCount === 1 ? 'link' : 'links';
    const toastMsg = `Auto-Synergy packed: ${result.resonanceCount} Resonance ${linkWord}`;
    flashMsg(toastMsg);
    showAutoSynergyToast(toastMsg);
  };

  const handleAutoArrange = () => {
    if (isRunLocked) return;
    const { arrangedGrid, overflow } = autoArrangeBackpackGrid(equippedGrid, cols, rows);
    commitItems(arrangedGrid, [...overflow, ...stashOrTray]);
    onPlayMergeSfx();
    flashMsg(`Packed ${arrangedGrid.length} relics cleanly.`);
  };

  const handleUnequipAllClick = () => {
    if (isRunLocked || equippedGrid.length === 0) return;
    if (onUnequipAll) {
      onUnequipAll();
    } else {
      const moved = equippedGrid.map((i) => ({ ...i, originX: -1, originY: -1 }));
      commitItems([], [...moved, ...stashOrTray]);
    }
    setSelectedSource('storage');
    flashMsg('Moved all equipped relics safely to Sanctuary Stash.');
  };

  const handleCellClick = (x: number, y: number) => {
    if (suppressNextClickRef.current) return;
    const occupant = cellOwnerMap.get(`${x},${y}`);

    if (isRunLocked) {
      if (occupant) {
        handleSelectItem(occupant, 'grid');
        setRightPane('inspect');
      } else {
        flashMsg('Run loadout locked — equip newly looted relics back in Sanctuary.');
      }
      return;
    }

    if (occupant && selectedItem && occupant.instanceId !== selectedItem.instanceId) {
      const mergeKind = canMergeItems(selectedItem, occupant);
      if (mergeKind) {
        const baseGrid = equippedGrid.filter(
          (g) => g.instanceId !== selectedItem.instanceId && g.instanceId !== occupant.instanceId,
        );
        const baseStorage = stashOrTray.filter(
          (s) => s.instanceId !== selectedItem.instanceId && s.instanceId !== occupant.instanceId,
        );
        const merged = mergeTwoItems(selectedItem, occupant, equippedGrid, cols, rows);
        if (merged && !isLevelLocked(merged)) {
          commitItems([...baseGrid, merged], baseStorage);
          onPlayMergeSfx();
          setSelectedId(merged.instanceId);
          setSelectedSource('grid');
          setPendingRotation(merged.rotation);
          setRightPane('inspect');
          const resName = ITEM_DEF_MAP[merged.itemId]?.displayName ?? merged.itemId;
          flashMsg(
            mergeKind === 'hybrid'
              ? `Hybrid Forged: ${resName} (iLv ${getItemLevel(merged)})!`
              : `Merged into ${resName} ${toRomanTier(merged.tier)} (iLv ${getItemLevel(merged)})!`,
          );
          return;
        }
        // Satchel packed or result exceeds Character Level — complete the forge cleanly into Sanctuary Stash!
        const mergedStash = mergeTwoItems(
          selectedItem,
          { ...occupant, originX: 0, originY: 0 },
          [],
          cols,
          rows,
        );
        if (mergedStash) {
          const unstashed: BackpackItemInstance = { ...mergedStash, originX: -1, originY: -1 };
          commitItems(baseGrid, [unstashed, ...baseStorage]);
          onPlayMergeSfx();
          setSelectedId(unstashed.instanceId);
          setSelectedSource('storage');
          setPendingRotation(unstashed.rotation);
          setRightPane('inspect');
          const resName = ITEM_DEF_MAP[unstashed.itemId]?.displayName ?? unstashed.itemId;
          const reqNote = isLevelLocked(unstashed)
            ? `Req Lv ${getItemLevel(unstashed)}`
            : 'Satchel packed';
          flashMsg(
            mergeKind === 'hybrid'
              ? `Hybrid Forged: ${resName} → Stash (${reqNote})!`
              : `Merged ${resName} ${toRomanTier(unstashed.tier)} → Stash (${reqNote})!`,
          );
          return;
        }
      }
      handleSelectItem(occupant, 'grid');
      return;
    }

    if (occupant) {
      handleSelectItem(occupant, 'grid');
      return;
    }

    if (!selectedItem) return;

    if (selectedSource === 'storage' && isLevelLocked(selectedItem)) {
      flashMsg(
        `Requires Character Level ${getItemLevel(selectedItem)} to equip — keep in Stash, Merge, or Salvage.`,
      );
      return;
    }

    if (
      canPlaceOnGrid(
        equippedGrid,
        selectedItem.itemId,
        x,
        y,
        pendingRotation,
        cols,
        rows,
        selectedSource === 'grid' ? selectedItem.instanceId : undefined,
      )
    ) {
      const placed: BackpackItemInstance = {
        ...selectedItem,
        originX: x,
        originY: y,
        rotation: pendingRotation,
      };
      const nextGrid =
        selectedSource === 'grid'
          ? equippedGrid.map((g) => (g.instanceId === selectedItem.instanceId ? placed : g))
          : [...equippedGrid, placed];
      const nextStorage =
        selectedSource === 'storage'
          ? stashOrTray.filter((s) => s.instanceId !== selectedItem.instanceId)
          : stashOrTray;
      commitItems(nextGrid, nextStorage);
      setSelectedSource('grid');
      setSelectedId(placed.instanceId);
      flashMsg('Slotted into Satchel.');
    } else {
      flashMsg('Does not fit here — Rotate or pick an open slot.');
    }
  };

  const handleAutoSlotSelected = () => {
    if (isRunLocked || !selectedItem || selectedSource !== 'storage') return;
    if (isLevelLocked(selectedItem)) {
      flashMsg(
        `Requires Character Level ${getItemLevel(selectedItem)} to equip — keep in Stash, Merge, or Salvage.`,
      );
      return;
    }
    const { validGrid } = sanitizeBackpackGrid(equippedGrid, cols, rows);
    const fit = findFirstFit(validGrid, selectedItem.itemId, cols, rows);
    if (!fit) {
      flashMsg('Satchel full — Pack or unequip a relic first.');
      return;
    }
    const placed: BackpackItemInstance = {
      ...selectedItem,
      originX: fit.originX,
      originY: fit.originY,
      rotation: fit.rotation,
    };
    commitItems(
      [...validGrid, placed],
      stashOrTray.filter((s) => s.instanceId !== selectedItem.instanceId),
    );
    setSelectedId(placed.instanceId);
    setSelectedSource('grid');
    setPendingRotation(fit.rotation);
    flashMsg('Equipped into Satchel.');
  };

  const handleMoveToStorage = () => {
    if (isRunLocked || !selectedItem || selectedSource !== 'grid') return;
    const unstashed: BackpackItemInstance = { ...selectedItem, originX: -1, originY: -1 };
    commitItems(
      equippedGrid.filter((g) => g.instanceId !== selectedItem.instanceId),
      [unstashed, ...stashOrTray],
    );
    setSelectedSource('storage');
    flashMsg('Moved safely to Sanctuary Stash.');
  };

  const handleSalvageSelected = () => {
    if (!selectedItem) return;
    // During runs, only unextracted Run Haul items can be salvaged (equipped loadout is locked)
    if (isRunLocked && selectedSource === 'grid') {
      flashMsg('Equipped loadout is locked during combat.');
      return;
    }
    const { xp: xpGain, shards: shardGain } = computeSalvageValue(selectedItem);
    const nextGrid = equippedGrid.filter((g) => g.instanceId !== selectedItem.instanceId);
    const nextStorage = stashOrTray.filter((s) => s.instanceId !== selectedItem.instanceId);
    commitItems(nextGrid, nextStorage, xpGain, shardGain);
    if (selectedSource === 'storage' && nextStorage.length > 0) {
      setSelectedId(nextStorage[0].instanceId);
      setSelectedSource('storage');
    } else if (nextGrid.length > 0) {
      setSelectedId(nextGrid[0].instanceId);
      setSelectedSource('grid');
    } else if (nextStorage.length > 0) {
      setSelectedId(nextStorage[0].instanceId);
      setSelectedSource('storage');
    } else {
      setSelectedId(null);
    }
    flashMsg(`Salvaged for +${xpGain} XP & +${shardGain} Shards.`);
  };

  const selectedDef = selectedItem ? ITEM_DEF_MAP[selectedItem.itemId] : null;
  const selectedRarityMeta = selectedItem ? RARITY_META[selectedItem.rarity] : null;
  const selectedMythic =
    selectedItem?.mythicPowerId ? MYTHIC_POWERS[selectedItem.mythicPowerId] : null;
  const isSelectedEquipped = selectedItem
    ? equippedGrid.some((g) => g.instanceId === selectedItem.instanceId)
    : false;
  const topMergeOp = mergeOpportunities[0] ?? null;

  const content = (
    <div className="relative flex min-h-0 flex-1 flex-col gap-2 overflow-hidden">
      {/* Diegetic Opened Gothic Leather Satchel Interior Backdrop */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <img
          src={leatherSatchelBgUrl}
          alt=""
          aria-hidden="true"
          className="h-full w-full object-cover object-center opacity-92"
          referrerPolicy="no-referrer"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at 50% 44%, rgba(12, 8, 18, 0.34) 0%, rgba(9, 6, 15, 0.56) 62%, rgba(6, 4, 11, 0.84) 100%)',
          }}
        />
      </div>

      {/* Brief Auto-Synergy Toast Banner */}
      {autoSynergyToast && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed left-1/2 top-4 z-[95] -translate-x-1/2 rounded-xl border border-[#C084FC]/60 bg-[#120B22]/96 px-3.5 py-2 shadow-[0_0_24px_rgba(168,85,247,0.45)]"
        >
          <div className="flex items-center gap-2 whitespace-nowrap font-display text-xs font-extrabold tracking-wide text-[#F3E8FF]">
            {autoSynergyPaywallLocked ? (
              <Lock className="h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />
            ) : (
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#4ADE80]" />
            )}
            <span>{autoSynergyToast}</span>
          </div>
        </div>
      )}

      {/* TOP BAR: Mid-Run Lock Banner OR One-Tap Merge Action Banner + Compact Controls */}
      <div className="relative z-10 flex shrink-0 flex-col gap-1.5">
        {isRunLocked && (
          <div className="flex items-center justify-between gap-2 rounded-xl bg-[#24180D]/92 px-3 py-1.5 text-[11px] font-semibold text-[#FDE68A]">
            <span className="flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />
              Run Loadout Locked · Equip looted relics in Sanctuary
            </span>
            <span className="font-mono-num text-[#F59E0B]">{stashOrTray.length} Haul</span>
          </div>
        )}

        {!isRunLocked && topMergeOp && (
          <div className="merge-banner-glow flex items-center justify-between gap-2 rounded-xl px-3 py-1.5">
            <div className="flex min-w-0 items-center gap-2">
              <Sparkles className="h-4 w-4 shrink-0 text-[#FDE68A]" />
              <div className="min-w-0">
                <div className="truncate font-display text-xs font-extrabold text-[#FEF3C7]">
                  {topMergeOp.mode === 'hybrid' ? 'HYBRID FORGE READY' : 'RELIC MERGE READY'} (
                  {mergeOpportunities.length})
                </div>
                <div className="truncate text-[10px] text-[#FDE68A]/90">
                  {ITEM_DEF_MAP[topMergeOp.source.itemId]?.displayName} +{' '}
                  {ITEM_DEF_MAP[topMergeOp.target.itemId]?.displayName} →{' '}
                  <strong>{topMergeOp.resultName}</strong>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleExecuteOneTapMerge(topMergeOp)}
              className="stone-button-primary min-h-[36px] shrink-0 px-3 text-[11px] font-extrabold text-white whitespace-nowrap cursor-pointer"
            >
              Merge Now
            </button>
          </div>
        )}

        {/* Slim Action Row */}
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono-num text-[11px] text-[#B8AED6]">
            <span>
              <strong className="text-white">
                {cols}×{rows}
              </strong>
            </span>
            <span>·</span>
            <span>
              <strong className="text-[#4ADE80]">{snapshot.activeAdjacencyLinks}</strong> Links
            </span>
            <span>·</span>
            <span
              className={
                snapshot.resonanceTier > 0
                  ? 'font-bold text-[#C084FC]'
                  : 'text-[#8E86A8]'
              }
              title="Chain adjacent matching relics to unlock Satchel Resonance bonuses"
            >
              Resonance{' '}
              {snapshot.resonanceTier > 0
                ? `T${snapshot.resonanceTier} (+${snapshot.resonanceSynergyPct}% Skill${
                    snapshot.resonanceComboPct > 0 ? ` · +${snapshot.resonanceComboPct}% Combo` : ''
                  })`
                : '0/2'}
            </span>
            {snapshot.activeMythicPowers.length > 0 && (
              <>
                <span>·</span>
                <span>
                  <strong className="text-[#FF4D94]">{snapshot.activeMythicPowers.length}</strong>{' '}
                  Mythic
                </span>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {!isRunLocked && (
              <>
                <button
                  type="button"
                  onClick={handleAutoSynergy}
                  disabled={equippedGrid.length === 0 && stashOrTray.length === 0}
                  title={
                    autoSynergyPaywallLocked
                      ? 'Supporter Pass feature'
                      : 'Auto-pack relics to maximize Resonance links & stats'
                  }
                  aria-label={
                    autoSynergyPaywallLocked
                      ? 'Auto-Synergy (Supporter Pass feature)'
                      : 'Auto-Synergy'
                  }
                  className={`flex min-h-[34px] items-center gap-1 px-2.5 text-[11px] font-display font-extrabold tracking-wide disabled:opacity-40 cursor-pointer ${
                    autoSynergyPaywallLocked
                      ? 'stone-button text-[#B8AED6]/80'
                      : 'stone-button-primary text-[#FEF3C7]'
                  }`}
                >
                  {autoSynergyPaywallLocked ? (
                    <Lock className="h-3.5 w-3.5 text-[#F59E0B]" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 text-[#FDE68A]" />
                  )}
                  <span>Auto-Synergy</span>
                </button>
                <button
                  type="button"
                  onClick={handleAutoArrange}
                  className="stone-button flex min-h-[34px] items-center gap-1 px-2.5 text-[11px] font-semibold text-[#EAE4F8] cursor-pointer"
                >
                  <LayoutGrid className="h-3.5 w-3.5 text-[#C084FC]" />
                  <span>Pack</span>
                </button>
                <button
                  type="button"
                  onClick={handleUnequipAllClick}
                  disabled={equippedGrid.length === 0}
                  className="stone-button flex min-h-[34px] items-center gap-1 px-2.5 text-[11px] font-semibold text-[#FDE68A] disabled:opacity-40 cursor-pointer"
                >
                  <PackageOpen className="h-3.5 w-3.5 text-[#F59E0B]" />
                  <span>Unequip All</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={handleCycleSort}
              className="stone-button flex min-h-[34px] items-center gap-1 px-2.5 text-[11px] font-semibold text-[#38BDF8] cursor-pointer"
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
              <span>Sort: {SORT_LABELS[sortMode]}</span>
            </button>
            <button
              type="button"
              onClick={() => setRightPane((p) => (p === 'recipes' ? 'stash' : 'recipes'))}
              className="stone-button flex min-h-[34px] items-center gap-1 px-2.5 text-[11px] font-semibold text-[#EAE4F8] cursor-pointer"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#C084FC]" />
              <span className="hidden sm:inline">
                {rightPane === 'recipes' ? 'Stash' : 'Recipes'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* MAIN PORTRAIT WORKSPACE: Grid at Top + Stash & Inspector Directly Below */}
      <div className="relative z-10 flex min-h-0 flex-1 flex-col gap-2 overflow-hidden">
        {/* TOP: SATCHEL GRID BOARD STITCHED INSIDE THE OPEN BAG */}
        <div className="flex shrink-0 flex-col items-center justify-center gap-1.5 pt-1">
          <div
            className="satchel-frame relative border-[2.5px] border-[#09090D] bg-[#160F0C]/78 p-2.5"
            style={{
              boxShadow:
                '4px 4px 0 #09090D, inset 0 0 22px rgba(9, 6, 13, 0.86), 0 0 24px rgba(168, 85, 247, 0.22)',
            }}
          >
            <div
              ref={boardRef}
              className="relative select-none touch-none"
              style={{ width: boardW, height: boardH }}
              onMouseLeave={() => setHoverCell(null)}
            >
              {/* Layer 1: Recessed Satchel Slots */}
              <div
                className="grid"
                style={{
                  gridTemplateColumns: `repeat(${cols}, ${cellPx}px)`,
                  gap: `${gapPx}px`,
                }}
              >
                {Array.from({ length: rows }).map((_, y) =>
                  Array.from({ length: cols }).map((__, x) => {
                    const key = `${x},${y}`;
                    const occupant = cellOwnerMap.get(key);
                    const inPreview = hoverPreview?.set.has(key);
                    const isMergeCell =
                      dragMergeTarget && occupant?.instanceId === dragMergeTarget.target.instanceId;
                    return (
                      <button
                        key={key}
                        type="button"
                        aria-label={`Satchel slot ${x + 1}, ${y + 1}`}
                        onMouseEnter={() => setHoverCell({ x, y })}
                        onPointerDown={(e) => {
                          if (!isRunLocked && occupant) {
                            startPointerDrag(e, occupant, 'grid');
                          }
                        }}
                        onClick={() => handleCellClick(x, y)}
                        className="satchel-slot relative cursor-pointer"
                        style={{
                          width: cellPx,
                          height: cellPx,
                          background: isMergeCell
                            ? 'rgba(245, 158, 11, 0.34)'
                            : inPreview
                              ? hoverPreview?.valid
                                ? 'rgba(74, 222, 128, 0.28)'
                                : 'rgba(244, 63, 94, 0.28)'
                              : undefined,
                          boxShadow: isMergeCell
                            ? 'inset 0 0 14px rgba(245, 158, 11, 0.7)'
                            : inPreview
                              ? hoverPreview?.valid
                                ? 'inset 0 0 12px rgba(74, 222, 128, 0.55)'
                                : 'inset 0 0 12px rgba(244, 63, 94, 0.55)'
                              : undefined,
                        }}
                      />
                    );
                  }),
                )}
              </div>

              {/* Layer 2: Unified Polyomino Relics */}
              <div className="pointer-events-none absolute inset-0">
                {equippedGrid.map((item) => {
                  const geom = itemGeometry.get(item.instanceId);
                  const def = ITEM_DEF_MAP[item.itemId];
                  if (!geom || !def) return null;
                  const meta = RARITY_META[item.rarity];
                  const isBeingDragged =
                    Boolean(dragState?.active && dragState.item.instanceId === item.instanceId);
                  const isSelected = item.instanceId === selectedId;
                  const directMergeKind =
                    !isRunLocked && activeHeldItem && activeHeldItem.instanceId !== item.instanceId
                      ? canMergeItems(activeHeldItem, item)
                      : null;
                  const hasAnyMerge = !isRunLocked && mergeableInstanceIds.has(item.instanceId);
                  const isLiveSynergyNeighbor =
                    Boolean(liveSynergyPreview?.synergizingNeighborIds.has(item.instanceId));
                  const isPotentialSynergyPartner =
                    Boolean(
                      !isLiveSynergyNeighbor &&
                        (dragState?.active || selectedItem) &&
                        liveSynergyPreview?.potentialPartnerIds.has(item.instanceId),
                    );
                  const iconDim = geom.isLShape
                    ? Math.round(Math.min(cellPx * 1.12, 54))
                    : Math.round(
                        Math.min(
                          Math.max(geom.boxW, geom.boxH) * 0.78,
                          Math.min(geom.boxW, geom.boxH) * 0.98 + 8,
                        ),
                      );
                  const elbowCenterX =
                    (geom.elbowCell.x - geom.minX) * (cellPx + gapPx) + cellPx * 0.5;
                  const elbowCenterY =
                    (geom.elbowCell.y - geom.minY) * (cellPx + gapPx) + cellPx * 0.5;
                  const relCentroidX = geom.centerPxX - geom.boxLeft;
                  const relCentroidY = geom.centerPxY - geom.boxTop;
                  const lIconX = elbowCenterX * 0.72 + relCentroidX * 0.28;
                  const lIconY = elbowCenterY * 0.72 + relCentroidY * 0.28;

                  return (
                    <div
                      key={item.instanceId}
                      className="absolute inset-0 transition-opacity duration-150"
                      style={{ opacity: isBeingDragged ? 0.28 : 1 }}
                    >
                      {geom.cells.map((c) => {
                        const hasTop = geom.cellSet.has(`${c.x},${c.y - 1}`);
                        const hasBottom = geom.cellSet.has(`${c.x},${c.y + 1}`);
                        const hasLeft = geom.cellSet.has(`${c.x - 1},${c.y}`);
                        const hasRight = geom.cellSet.has(`${c.x + 1},${c.y}`);
                        const left = c.x * (cellPx + gapPx) - (hasLeft ? gapPx * 0.5 : 0);
                        const top = c.y * (cellPx + gapPx) - (hasTop ? gapPx * 0.5 : 0);
                        const w =
                          cellPx + (hasLeft ? gapPx * 0.5 : 0) + (hasRight ? gapPx * 0.5 : 0);
                        const h =
                          cellPx + (hasTop ? gapPx * 0.5 : 0) + (hasBottom ? gapPx * 0.5 : 0);
                        const r = 10;
                        const borderRadius = `${!hasTop && !hasLeft ? r : 0}px ${!hasTop && !hasRight ? r : 0}px ${!hasBottom && !hasRight ? r : 0}px ${!hasBottom && !hasLeft ? r : 0}px`;
                        return (
                          <div
                            key={`${item.instanceId}_${c.x}_${c.y}`}
                            className={
                              directMergeKind || hasAnyMerge || isLiveSynergyNeighbor
                                ? 'merge-pulse-ring'
                                : undefined
                            }
                            style={{
                              position: 'absolute',
                              left,
                              top,
                              width: w,
                              height: h,
                              borderRadius,
                              background: isLiveSynergyNeighbor
                                ? 'radial-gradient(circle at 50% 42%, rgba(74, 222, 128, 0.42) 0%, rgba(16, 28, 24, 0.94) 88%)'
                                : isPotentialSynergyPartner
                                  ? 'radial-gradient(circle at 50% 42%, rgba(192, 132, 252, 0.34) 0%, rgba(22, 14, 38, 0.94) 88%)'
                                  : directMergeKind || hasAnyMerge
                                    ? 'radial-gradient(circle at 50% 42%, rgba(245, 158, 11, 0.28) 0%, rgba(18, 14, 28, 0.94) 88%)'
                                    : isSelected
                                      ? `radial-gradient(circle at 50% 42%, ${meta.color}36 0%, rgba(26, 20, 42, 0.95) 88%)`
                                      : `radial-gradient(circle at 50% 42%, ${meta.color}24 0%, rgba(16, 13, 28, 0.94) 88%)`,
                              boxShadow: isLiveSynergyNeighbor
                                ? '0 0 20px rgba(74, 222, 128, 0.72), inset 0 0 0 1.5px rgba(134, 239, 172, 0.9)'
                                : isPotentialSynergyPartner
                                  ? '0 0 14px rgba(192, 132, 252, 0.55), inset 0 0 0 1px rgba(216, 180, 254, 0.65)'
                                  : isSelected
                                    ? `0 0 18px ${meta.color}48, inset 0 1px 0 rgba(255,255,255,0.14)`
                                    : 'inset 0 1px 0 rgba(255,255,255,0.06)',
                            }}
                          />
                        );
                      })}

                      <div
                        className="absolute overflow-hidden"
                        style={{
                          left: geom.boxLeft,
                          top: geom.boxTop,
                          width: geom.boxW,
                          height: geom.boxH,
                          clipPath: geom.clipPath,
                        }}
                      >
                        {geom.isLShape ? (
                          <div
                            className="absolute flex items-center justify-center"
                            style={{
                              left: lIconX - iconDim * 0.5,
                              top: lIconY - iconDim * 0.5,
                              width: iconDim,
                              height: iconDim,
                            }}
                          >
                            <GothicItemIcon
                              def={def}
                              size={Math.max(28, Math.min(54, iconDim))}
                              auraColor={isLiveSynergyNeighbor ? '#4ADE80' : meta.color}
                            />
                          </div>
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <GothicItemIcon
                              def={def}
                              size={Math.max(30, Math.min(72, iconDim))}
                              auraColor={isLiveSynergyNeighbor ? '#4ADE80' : meta.color}
                            />
                          </div>
                        )}
                      </div>

                      <span
                        className="absolute font-display text-[9px] font-bold leading-none drop-shadow"
                        style={{
                          left: geom.elbowCell.x * (cellPx + gapPx) + 4,
                          top: geom.elbowCell.y * (cellPx + gapPx) + 4,
                          color: meta.color,
                        }}
                      >
                        {toRomanTier(item.tier)}
                      </span>

                      <span
                        className="absolute font-mono-num text-[8px] font-bold leading-none text-[#E2E8F0]/90 drop-shadow"
                        style={{
                          left: geom.elbowCell.x * (cellPx + gapPx) + 3,
                          top: geom.elbowCell.y * (cellPx + gapPx) + cellPx - 11,
                        }}
                      >
                        i{getItemLevel(item)}
                      </span>

                      {item.mythicPowerId && (
                        <span
                          className="absolute text-[9px] font-extrabold text-[#FF4D94]"
                          style={{
                            left: geom.badgeCell.x * (cellPx + gapPx) + cellPx - 12,
                            top: geom.badgeCell.y * (cellPx + gapPx) + 2,
                          }}
                        >
                          ✦
                        </span>
                      )}

                      {isLiveSynergyNeighbor && (
                        <div
                          className="absolute flex justify-center"
                          style={{
                            left: geom.elbowCell.x * (cellPx + gapPx) + 1,
                            width: cellPx - 2,
                            top: geom.elbowCell.y * (cellPx + gapPx) + cellPx - 14,
                          }}
                        >
                          <span className="rounded bg-[#4ADE80] px-1 py-0.5 text-[7px] font-extrabold tracking-wide text-[#07110B]">
                            LINK
                          </span>
                        </div>
                      )}

                      {!isLiveSynergyNeighbor && isPotentialSynergyPartner && (
                        <div
                          className="absolute flex justify-center"
                          style={{
                            left: geom.elbowCell.x * (cellPx + gapPx) + 1,
                            width: cellPx - 2,
                            top: geom.elbowCell.y * (cellPx + gapPx) + cellPx - 14,
                          }}
                        >
                          <span className="rounded bg-[#A855F7]/90 px-1 py-0.5 text-[7px] font-extrabold tracking-wide text-[#FEF3C7]">
                            SYNERGY
                          </span>
                        </div>
                      )}

                      {directMergeKind && !isLiveSynergyNeighbor && (
                        <div
                          className="absolute flex justify-center"
                          style={{
                            left: geom.elbowCell.x * (cellPx + gapPx) + 2,
                            width: cellPx - 4,
                            top: geom.elbowCell.y * (cellPx + gapPx) + cellPx - 14,
                          }}
                        >
                          <span className="rounded bg-[#F59E0B] px-1 py-0.5 text-[8px] font-extrabold text-[#08060E]">
                            {directMergeKind === 'hybrid' ? 'FORGE' : 'MERGE'}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Layer 3: Existing + Live Drag-Hold SVG Adjacency Tethers */}
              {(adjacencyLinks.length > 0 ||
                (liveSynergyPreview && liveSynergyPreview.candidateLinks.length > 0 && previewCentroid)) && (
                <svg
                  className="pointer-events-none absolute inset-0"
                  width={boardW}
                  height={boardH}
                  viewBox={`0 0 ${boardW} ${boardH}`}
                  aria-hidden="true"
                >
                  {adjacencyLinks.map((link, idx) => {
                    if (
                      dragState?.active &&
                      (link.fromInstanceId === dragState.item.instanceId ||
                        link.toInstanceId === dragState.item.instanceId)
                    ) {
                      return null;
                    }
                    const a = itemGeometry.get(link.fromInstanceId);
                    const b = itemGeometry.get(link.toInstanceId);
                    if (!a || !b) return null;
                    return (
                      <g key={`${link.fromInstanceId}_${link.toInstanceId}_${idx}`}>
                        <line
                          x1={a.centerPxX}
                          y1={a.centerPxY}
                          x2={b.centerPxX}
                          y2={b.centerPxY}
                          stroke="rgba(74, 222, 128, 0.36)"
                          strokeWidth="3.5"
                          strokeLinecap="round"
                        />
                        <line
                          x1={a.centerPxX}
                          y1={a.centerPxY}
                          x2={b.centerPxX}
                          y2={b.centerPxY}
                          stroke="#86EFAC"
                          strokeWidth="1.4"
                          strokeDasharray="3 3"
                          strokeLinecap="round"
                        />
                      </g>
                    );
                  })}

                  {/* Bright Gold-Emerald Live Synergy Beams while holding/hovering a piece */}
                  {previewCentroid &&
                    liveSynergyPreview?.candidateLinks.map((link, idx) => {
                      const otherId =
                        link.fromInstanceId === activeHeldItem?.instanceId
                          ? link.toInstanceId
                          : link.fromInstanceId;
                      const targetGeom = itemGeometry.get(otherId);
                      if (!targetGeom) return null;
                      return (
                        <g key={`live_${otherId}_${idx}`}>
                          <line
                            x1={previewCentroid.x}
                            y1={previewCentroid.y}
                            x2={targetGeom.centerPxX}
                            y2={targetGeom.centerPxY}
                            stroke="rgba(250, 204, 21, 0.55)"
                            strokeWidth="5"
                            strokeLinecap="round"
                          />
                          <line
                            x1={previewCentroid.x}
                            y1={previewCentroid.y}
                            x2={targetGeom.centerPxX}
                            y2={targetGeom.centerPxY}
                            stroke="#FEF08A"
                            strokeWidth="2"
                            strokeDasharray="4 3"
                            strokeLinecap="round"
                          />
                          <circle
                            cx={targetGeom.centerPxX}
                            cy={targetGeom.centerPxY}
                            r="4.5"
                            fill="#4ADE80"
                            stroke="#FEF08A"
                            strokeWidth="1.5"
                          />
                        </g>
                      );
                    })}
                </svg>
              )}
            </div>
          </div>

          {/* Live Drag-and-Hold Synergy Preview Banner */}
          {!isRunLocked &&
            activeHeldItem &&
            liveSynergyPreview &&
            (liveSynergyPreview.candidateLinks.length > 0 ||
              (dragState?.active && liveSynergyPreview.potentialPartnerIds.size > 0)) && (
              <div className="flex w-full max-w-[360px] items-center justify-between gap-2 rounded-xl border border-[#4ADE80]/35 bg-[#0E1915]/92 px-2.5 py-1 text-[10px]">
                <div className="flex min-w-0 items-center gap-1.5">
                  <Link2 className="h-3.5 w-3.5 shrink-0 text-[#4ADE80]" />
                  {liveSynergyPreview.candidateLinks.length > 0 ? (
                    <span className="truncate font-semibold text-[#BBF7D0]">
                      {liveSynergyPreview.candidateLinks.length} Active Link
                      {liveSynergyPreview.candidateLinks.length > 1 ? 's' : ''}
                      {liveSynergyPreview.candidateLinks[0]?.desc
                        ? ` · ${liveSynergyPreview.candidateLinks[0].desc}`
                        : ''}
                    </span>
                  ) : (
                    <span className="truncate text-[#E9D5FF]">
                      Place next to glowing purple relics ({liveSynergyPreview.potentialPartnerIds.size}{' '}
                      compatible)
                    </span>
                  )}
                </div>
                {liveSynergyPreview.candidateLinks.length > 0 && (
                  <span className="shrink-0 font-mono-num font-bold text-[#FDE68A]">
                    Res T{liveSynergyPreview.resonanceAfter.tier}
                    {liveSynergyPreview.linkDelta > 0 ? ` (+${liveSynergyPreview.linkDelta})` : ''}
                  </span>
                )}
              </div>
            )}

          {/* Slim Status / Action Bar directly beneath Grid */}
          <div className="flex w-full max-w-[360px] items-center justify-between gap-1.5 text-[11px]">
            {statusMessage ? (
              <span className="truncate font-semibold text-[#E9D5FF]">{statusMessage}</span>
            ) : (
              <span className="truncate text-[#C4B5CD]">
                {isRunLocked
                  ? 'Tap any relic to inspect stats'
                  : 'Drag any relic to see live synergies · Tap Rotate to turn'}
              </span>
            )}
            {selectedItem && !isRunLocked && (
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={handleRotateSelected}
                  className="stone-button flex min-h-[32px] items-center gap-1 px-2 text-[10px] font-bold text-[#38BDF8] cursor-pointer"
                >
                  <RotateCw className="h-3 w-3" />
                  {pendingRotation * 90}°
                </button>
                {selectedSource === 'storage' ? (
                  <button
                    type="button"
                    onClick={handleAutoSlotSelected}
                    className={`flex min-h-[32px] items-center gap-1 px-2.5 text-[10px] font-bold cursor-pointer ${
                      isLevelLocked(selectedItem)
                        ? 'stone-button text-[#F59E0B]'
                        : 'stone-button-primary text-white'
                    }`}
                  >
                    {isLevelLocked(selectedItem) ? (
                      <>
                        <Lock className="h-3 w-3" />
                        Req Lv {getItemLevel(selectedItem)}
                      </>
                    ) : (
                      <>
                        <ArrowDownToLine className="h-3 w-3" />
                        Equip
                      </>
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleMoveToStorage}
                    className="stone-button flex min-h-[32px] items-center px-2 text-[10px] font-bold text-[#FDE68A] cursor-pointer"
                  >
                    Stash
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Floating Gothic Ghost Piece while actively pointer-dragging */}
        {dragState?.active && (() => {
          const def = ITEM_DEF_MAP[dragState.item.itemId];
          if (!def) return null;
          const meta = RARITY_META[dragState.item.rarity];
          return (
            <div
              className="pointer-events-none fixed z-[80] flex flex-col items-center"
              style={{
                left: dragState.clientX,
                top: dragState.clientY,
                transform: 'translate(-50%, -62%)',
              }}
            >
              <div
                className="flex items-center justify-center rounded-xl border px-2 py-1.5 shadow-2xl"
                style={{
                  background: 'rgba(14, 10, 24, 0.92)',
                  borderColor:
                    liveSynergyPreview && liveSynergyPreview.candidateLinks.length > 0
                      ? '#4ADE80'
                      : meta.color,
                  boxShadow: `0 0 24px ${
                    liveSynergyPreview && liveSynergyPreview.candidateLinks.length > 0
                      ? 'rgba(74, 222, 128, 0.55)'
                      : `${meta.color}66`
                  }`,
                }}
              >
                <GothicItemIcon def={def} size={46} auraColor={meta.color} />
              </div>
              <span
                className="mt-0.5 rounded bg-[#0A0714]/95 px-1.5 py-0.5 font-display text-[9px] font-bold tracking-wide"
                style={{ color: meta.color }}
              >
                {def.displayName} {toRomanTier(dragState.item.tier)}
              </span>
            </div>
          );
        })()}

        {/* On-screen Floating ROTATE Button while actively dragging (mobile & touch friendly) */}
        {dragState?.active && !isRunLocked && (
          <button
            type="button"
            aria-label="Rotate dragged relic 90 degrees"
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              rotateActiveDrag();
            }}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            className="stone-button-primary fixed bottom-6 right-4 z-[90] flex min-h-[48px] items-center gap-2 rounded-2xl border border-[#38BDF8]/70 px-4 py-2.5 font-display text-xs font-extrabold tracking-wider text-white shadow-[0_0_24px_rgba(56,189,248,0.5)] touch-none cursor-pointer"
          >
            <RotateCw className="h-4 w-4 text-[#BAE6FD]" />
            <span>ROTATE</span>
            <span className="rounded bg-[#0A0714]/70 px-1.5 py-0.5 font-mono-num text-[10px] text-[#38BDF8]">
              {dragState.rotation * 90}°
            </span>
          </button>
        )}

        {/* BOTTOM: TABBED STASH LIST + INSPECTOR + RECIPES (Internal Scroll Only!) */}
        <div className="stone-card flex min-h-0 flex-1 flex-col overflow-hidden">
          {/* Compact Sub-View Toggle */}
          <div className="flex shrink-0 items-center justify-between border-b border-white/10 bg-[#0D0A18]/90 px-2.5 py-1.5">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setRightPane('stash')}
                className={`min-h-[32px] rounded-lg px-2.5 text-[11px] font-display font-bold cursor-pointer ${
                  rightPane === 'stash'
                    ? 'gothic-ribbon-tab-active text-white'
                    : 'gothic-ribbon-tab text-[#9C95B4]'
                }`}
              >
                {mode === 'hub' ? `Stash (${stashOrTray.length})` : `Run Haul (${stashOrTray.length})`}
              </button>
              <button
                type="button"
                onClick={() => setRightPane('inspect')}
                className={`min-h-[32px] rounded-lg px-2.5 text-[11px] font-display font-bold cursor-pointer ${
                  rightPane === 'inspect'
                    ? 'gothic-ribbon-tab-active text-white'
                    : 'gothic-ribbon-tab text-[#9C95B4]'
                }`}
              >
                Inspect
              </button>
              <button
                type="button"
                onClick={() => setRightPane('recipes')}
                className={`min-h-[32px] rounded-lg px-2.5 text-[11px] font-display font-bold cursor-pointer ${
                  rightPane === 'recipes'
                    ? 'gothic-ribbon-tab-active text-white'
                    : 'gothic-ribbon-tab text-[#9C95B4]'
                }`}
              >
                Recipes
              </button>
            </div>

            {selectedItem && selectedDef && selectedRarityMeta && (
              <span
                className="hidden truncate font-display text-[11px] font-bold sm:inline"
                style={{ color: selectedRarityMeta.color }}
              >
                {selectedDef.displayName} {toRomanTier(selectedItem.tier)}
              </span>
            )}
          </div>

          {/* Sub-Pane Body (Scrolls internally so outer Android menu has ZERO page scroll!) */}
          <div className="min-h-0 flex-1 overflow-y-auto p-2.5">
            {rightPane === 'stash' && (
              <div className="flex flex-col gap-1.5">
                {sortedStorage.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#7E7498]">
                    {mode === 'hub'
                      ? 'Sanctuary Stash empty. Extract Vault Chests or craft at Lager Bot Forge.'
                      : 'Defeat crypt elites or ignite Risk Shrines to drop Vault Chests.'}
                  </p>
                ) : (
                  sortedStorage.map((item) => {
                    const def = ITEM_DEF_MAP[item.itemId];
                    if (!def) return null;
                    const meta = RARITY_META[item.rarity];
                    const active = item.instanceId === selectedId;
                    const canMergeGlow = !isRunLocked && mergeableInstanceIds.has(item.instanceId);
                    const itemLv = getItemLevel(item);
                    const reqLocked = isLevelLocked(item);
                    return (
                      <div
                        key={item.instanceId}
                        onClick={() => handleSelectItem(item, 'storage')}
                        className={`iron-grid-cell flex items-center gap-2 p-2 text-left cursor-pointer ${
                          canMergeGlow ? 'merge-pulse-ring' : ''
                        }`}
                        style={{
                          background: active
                            ? `radial-gradient(ellipse at 0% 50%, ${meta.color}28, rgba(22, 18, 36, 0.96) 75%)`
                            : canMergeGlow
                              ? 'radial-gradient(ellipse at 0% 50%, rgba(245, 158, 11, 0.2), rgba(16, 14, 26, 0.94) 75%)'
                              : `radial-gradient(ellipse at 0% 50%, ${meta.color}10, rgba(15, 13, 24, 0.88) 72%)`,
                        }}
                      >
                        <div
                          className={`flex shrink-0 items-center gap-0.5 touch-none ${
                            !isRunLocked ? 'cursor-grab active:cursor-grabbing' : ''
                          }`}
                          title={isRunLocked ? undefined : 'Drag onto Satchel to preview synergies'}
                          onPointerDown={(e) => {
                            if (!isRunLocked) {
                              e.stopPropagation();
                              startPointerDrag(e, item, 'storage');
                            }
                          }}
                        >
                          {!isRunLocked && (
                            <GripVertical className="h-3.5 w-3.5 text-[#C084FC]/70" />
                          )}
                          <GothicItemIcon def={def} size={36} auraColor={meta.color} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="truncate text-xs font-bold"
                              style={{ color: meta.color }}
                            >
                              {def.displayName}
                            </span>
                            {reqLocked && (
                              <span className="shrink-0 rounded bg-[#F59E0B]/20 px-1 py-0.5 font-mono-num text-[8px] font-extrabold text-[#FDE68A]">
                                Req Lv {itemLv}
                              </span>
                            )}
                            {canMergeGlow && (
                              <span className="shrink-0 rounded bg-[#F59E0B] px-1 py-0.5 text-[8px] font-extrabold text-[#08060E]">
                                MERGE
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 font-mono-num text-[10px] text-[#C4B5CD]">
                            <span>{item.rarity}</span>
                            <span>·</span>
                            <span>T{toRomanTier(item.tier)}</span>
                            <span>·</span>
                            <span className={reqLocked ? 'font-bold text-[#F59E0B]' : 'text-[#E2E8F0]'}>
                              iLv {itemLv}
                            </span>
                            <span>·</span>
                            <span style={{ color: ITEM_TAG_COLORS[def.tag] }}>{def.tag}</span>
                            <span>·</span>
                            <span>{def.cells.length}c</span>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectItem(item, 'storage');
                              setRightPane('inspect');
                            }}
                            className="stone-button flex min-h-[34px] items-center px-2 text-[10px] font-bold text-[#EDE2CE] cursor-pointer"
                          >
                            Info
                          </button>
                          {!isRunLocked && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (reqLocked) {
                                  flashMsg(
                                    `Requires Character Level ${itemLv} to equip — keep in Stash, Merge, or Salvage.`,
                                  );
                                  return;
                                }
                                const { validGrid } = sanitizeBackpackGrid(equippedGrid, cols, rows);
                                const fit = findFirstFit(validGrid, item.itemId, cols, rows);
                                if (!fit) {
                                  flashMsg('Satchel full — tap Pack or unequip a relic.');
                                  return;
                                }
                                const placed: BackpackItemInstance = {
                                  ...item,
                                  originX: fit.originX,
                                  originY: fit.originY,
                                  rotation: fit.rotation,
                                };
                                commitItems(
                                  [...validGrid, placed],
                                  stashOrTray.filter((s) => s.instanceId !== item.instanceId),
                                );
                                setSelectedId(placed.instanceId);
                                setSelectedSource('grid');
                                setPendingRotation(fit.rotation);
                                flashMsg(`Equipped ${def.displayName}.`);
                              }}
                              className={`flex min-h-[34px] items-center gap-1 px-2.5 text-[10px] font-bold cursor-pointer ${
                                reqLocked
                                  ? 'stone-button text-[#F59E0B]'
                                  : 'stone-button-primary text-white'
                              }`}
                            >
                              {reqLocked ? (
                                <>
                                  <Lock className="h-3 w-3" />
                                  Lv {itemLv}
                                </>
                              ) : (
                                'Equip'
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {rightPane === 'inspect' && (
              selectedItem && selectedDef && selectedRarityMeta ? (
                <div className="flex flex-col gap-2.5 text-xs">
                  <div className="flex items-center gap-3">
                    <div
                      className="relic-medallion flex h-14 w-14 shrink-0 items-center justify-center"
                      style={{
                        boxShadow: `0 0 18px ${selectedRarityMeta.border}44`,
                      }}
                    >
                      <GothicItemIcon
                        def={selectedDef}
                        size={48}
                        auraColor={selectedRarityMeta.color}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1 text-[10px] font-semibold">
                        <span style={{ color: selectedRarityMeta.color }}>
                          {selectedItem.rarity}
                        </span>
                        <span className="text-[#5C5376]">·</span>
                        <span style={{ color: ITEM_TAG_COLORS[selectedDef.tag] }}>
                          {selectedDef.tag}
                        </span>
                        <span className="text-[#5C5376]">·</span>
                        <span className="font-mono-num text-white">
                          Tier {toRomanTier(selectedItem.tier)}
                        </span>
                        <span className="text-[#5C5376]">·</span>
                        <span
                          className={`font-mono-num font-bold ${
                            isLevelLocked(selectedItem) ? 'text-[#F59E0B]' : 'text-[#E2E8F0]'
                          }`}
                        >
                          iLv {getItemLevel(selectedItem)}
                        </span>
                        {isLevelLocked(selectedItem) && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-[#F59E0B]/20 px-1.5 py-0.5 font-mono-num text-[9px] font-extrabold text-[#FDE68A]">
                            <Lock className="h-2.5 w-2.5" />
                            Req Lv {getItemLevel(selectedItem)}
                          </span>
                        )}
                      </div>
                      <h3
                        className="font-display text-sm font-bold"
                        style={{ color: selectedRarityMeta.color }}
                      >
                        {selectedDef.displayName}
                      </h3>
                      <p className="text-[11px] text-[#9C95B4]">{selectedDef.flavor}</p>
                    </div>
                  </div>

                  {compareDeltas.length > 0 && (
                    <div className="rounded-xl bg-[#0D0A18]/90 p-2.5">
                      <div className="mb-1 flex items-center gap-1 font-display text-[10px] font-bold text-[#C084FC]">
                        <Scale className="h-3 w-3" />
                        {isSelectedEquipped ? 'Active Impact' : 'Projected Gain If Equipped'}
                      </div>
                      <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 font-mono-num text-[11px]">
                        {compareDeltas.slice(0, 6).map((d) => (
                          <div key={d.key} className="flex justify-between">
                            <span className="truncate text-[#9C95B4]">{d.label}</span>
                            <span
                              className={
                                d.delta > 0 ? 'font-bold text-[#4ADE80]' : 'font-bold text-[#FB7185]'
                              }
                            >
                              {d.delta > 0 ? '+' : ''}
                              {d.delta}
                              {d.unit}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {(() => {
                    const selItemLv = getItemLevel(selectedItem);
                    const selIlvMult = getItemLevelStatMultiplier(selItemLv);
                    const selMaxSkill = getItemLevelMaxSkillBonus(selItemLv);
                    return (
                  <div className="grid grid-cols-2 gap-1 border-t border-white/8 pt-2 font-mono-num text-[11px] text-[#F1EEF9]">
                    {Object.entries(selectedDef.baseStats).map(([k, v]) => {
                      const scaledVal =
                        k === 'resistance'
                          ? v * Math.pow(1.14, selectedItem.tier - 1) * Math.min(1.5, selIlvMult)
                          : v * getTierMultiplier(selectedItem.tier) * selIlvMult;
                      return (
                        <div key={k}>
                          +{Number(scaledVal.toFixed(1))} {k}
                        </div>
                      );
                    })}
                    {selectedDef.skillBonusId && selectedDef.baseSkillLevels && (() => {
                      const skId = selectedDef.skillBonusId;
                      const isSkillOwned = !ownedSkillSet || ownedSkillSet.has(skId);
                      const tierAdd = selectedItem.tier >= 5 ? 2 : selectedItem.tier >= 3 ? 1 : 0;
                      const effSkillLv = Math.min(selMaxSkill, selectedDef.baseSkillLevels + tierAdd);
                      return (
                        <div
                          className={`col-span-2 flex flex-wrap items-center justify-between gap-1 ${
                            ownedSkillSet && !isSkillOwned ? 'text-[#9C95B4]' : 'text-[#38BDF8]'
                          }`}
                        >
                          <span>
                            +{effSkillLv} to {CORE_SKILLS[skId].name}
                          </span>
                          {ownedSkillSet ? (
                            isSkillOwned ? (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold text-[#4ADE80]">
                                <Check className="h-3 w-3 shrink-0" />
                                ACTIVE
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#9C95B4]">
                                <Lock className="h-3 w-3 shrink-0" />
                                Waiting for Skill · {CORE_SKILLS[skId].name}
                              </span>
                            )
                          ) : (
                            <span className="text-[10px] text-[#9C95B4]">
                              Activates when {CORE_SKILLS[skId].name} is drafted
                            </span>
                          )}
                        </div>
                      );
                    })()}
                    {selectedDef.allMagicSkillBonus && (() => {
                      const ownedMagicCount = ownedSkillSet
                        ? ALL_MAGIC_SKILL_IDS.filter((id) => ownedSkillSet.has(id)).length
                        : null;
                      const isDormant = ownedMagicCount !== null && ownedMagicCount === 0;
                      const effAllMagic = Math.min(selMaxSkill, selectedItem.tier >= 4 ? 2 : 1);
                      return (
                        <div
                          className={`col-span-2 flex flex-wrap items-center justify-between gap-1 ${
                            isDormant ? 'text-[#9C95B4]' : 'text-[#C084FC]'
                          }`}
                        >
                          <span>+{effAllMagic} to All Magic Skills</span>
                          {ownedMagicCount !== null ? (
                            isDormant ? (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#9C95B4]">
                                <Lock className="h-3 w-3 shrink-0" />
                                Waiting for a Magic Skill
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold text-[#4ADE80]">
                                <Check className="h-3 w-3 shrink-0" />
                                ACTIVE ({ownedMagicCount} owned)
                              </span>
                            )
                          ) : (
                            <span className="text-[10px] text-[#9C95B4]">
                              Applies to owned Magic Skills
                            </span>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                    );
                  })()}

                  {selectedItem.affixes.length > 0 && (
                    <div className="space-y-0.5 border-t border-white/8 pt-2 font-mono-num text-[11px]">
                      {selectedItem.affixes.map((af) => {
                        const skillDormant = Boolean(
                          af.skillId && ownedSkillSet && !ownedSkillSet.has(af.skillId),
                        );
                        return (
                          <div key={af.id} className="flex items-center justify-between gap-1">
                            <span
                              className={
                                skillDormant
                                  ? 'text-[#9C95B4]'
                                  : af.skillId
                                    ? 'font-bold text-[#38BDF8]'
                                    : 'text-[#4ADE80]'
                              }
                            >
                              +{af.value}
                              {af.isPercent ? '%' : ''} {af.label}
                            </span>
                            <span className="text-[10px] text-[#7E7498]">
                              {af.skillId && ownedSkillSet
                                ? skillDormant
                                  ? 'Waiting'
                                  : 'Active'
                                : `[${af.minRoll}–${af.maxRoll}]`}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {selectedDef.adjacencyDesc && (
                    <div className="text-[11px] text-[#F59E0B]">
                      Adjacency: {selectedDef.adjacencyDesc}
                    </div>
                  )}

                  {selectedMythic && (() => {
                    const mythicEval = ownedSkillSet
                      ? isMythicPowerActiveForSkills(selectedMythic.targetSkill, ownedSkillSet)
                      : { active: true };
                    const isDormant = Boolean(ownedSkillSet && !mythicEval.active);
                    const targetLabel =
                      selectedMythic.targetSkill === 'ActiveBoost'
                        ? 'Works with your Active Boost'
                        : `Activates when ${CORE_SKILLS[selectedMythic.targetSkill].name} is drafted`;
                    return (
                      <div
                        className="rounded-xl p-2 text-[11px]"
                        style={{
                          background: isDormant
                            ? 'rgba(14, 12, 22, 0.72)'
                            : 'radial-gradient(ellipse at 0% 0%, rgba(255, 77, 148, 0.16), rgba(20, 12, 24, 0.88) 75%)',
                          opacity: isDormant ? 0.78 : 1,
                        }}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <span
                            className="font-display font-bold"
                            style={{ color: isDormant ? '#C4B5CD' : '#FF4D94' }}
                          >
                            {selectedMythic.name}
                          </span>
                          {ownedSkillSet ? (
                            isDormant ? (
                              <span className="inline-flex items-center gap-0.5 font-mono-num text-[10px] font-bold text-[#9C95B4]">
                                <Lock className="h-3 w-3 shrink-0" />
                                Waiting for Skill · {mythicEval.missingReason}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-0.5 font-mono-num text-[10px] font-extrabold text-[#4ADE80]">
                                <Check className="h-3 w-3 shrink-0" />
                                ACTIVE
                              </span>
                            )
                          ) : (
                            <span className="font-mono-num text-[10px] text-[#C4B5CD]">
                              {targetLabel}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[#F1EEF9]">{selectedMythic.description}</p>
                      </div>
                    );
                  })()}

                  {!isRunLocked &&
                    selectedItem &&
                    (() => {
                      const readyOp = mergeOpportunities.find(
                        (op) =>
                          op.source.instanceId === selectedItem.instanceId ||
                          op.target.instanceId === selectedItem.instanceId,
                      );
                      if (!readyOp) return null;
                      return (
                        <button
                          type="button"
                          onClick={() => handleExecuteOneTapMerge(readyOp)}
                          className="stone-button-primary flex min-h-[40px] items-center justify-center gap-1.5 text-xs font-extrabold text-white cursor-pointer"
                        >
                          <Sparkles className="h-3.5 w-3.5 text-[#FEF08A]" />
                          {readyOp.mode === 'hybrid'
                            ? `Forge Hybrid → ${readyOp.resultName}`
                            : `Merge Tier → ${readyOp.resultName}`}
                        </button>
                      );
                    })()}

                  {(!isRunLocked || selectedSource === 'storage') && (
                    <button
                      type="button"
                      onClick={handleSalvageSelected}
                      className="stone-button flex min-h-[40px] items-center justify-center gap-1.5 text-xs font-semibold text-[#FB7185] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Quick-Salvage (+XP & Shards)
                    </button>
                  )}
                </div>
              ) : (
                <p className="py-8 text-center text-xs text-[#9C95B4]">
                  Tap any relic in your satchel or stash to inspect its live stats and adjacency
                  links.
                </p>
              )
            )}

            {rightPane === 'recipes' && (
              <div className="space-y-2 text-xs">
                <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#9C95B4]">
                  Tap any recipe to inspect guaranteed stats & RNG affix roll bounds
                </div>
                {HYBRID_RECIPES.map((r) => {
                  const resDef = ITEM_DEF_MAP[r.resultId];
                  const isOpen = expandedRecipeId === r.resultId;
                  return (
                    <div
                      key={r.resultId}
                      className="iron-grid-cell p-2.5 transition-colors"
                      style={{
                        background: isOpen
                          ? 'radial-gradient(ellipse at 20% 0%, rgba(192, 132, 252, 0.14), rgba(14, 12, 24, 0.95) 70%)'
                          : undefined,
                      }}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedRecipeId((prev) =>
                            prev === r.resultId ? null : r.resultId,
                          )
                        }
                        className="flex w-full items-center gap-2.5 text-left cursor-pointer"
                      >
                        {resDef && (
                          <GothicItemIcon def={resDef} size={38} auraColor="#C084FC" />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-bold text-[#F1EEF9]">
                            {resDef?.displayName}
                          </div>
                          <div className="text-[11px] text-[#9C95B4]">
                            {ITEM_DEF_MAP[r.ingredientA]?.displayName} +{' '}
                            {ITEM_DEF_MAP[r.ingredientB]?.displayName}
                          </div>
                          <div className="mt-0.5 text-[10px] text-[#C9C1DE]">
                            {resDef?.adjacencyDesc ?? resDef?.tag}
                          </div>
                        </div>
                        <span className="shrink-0 text-[#9C95B4]">
                          {isOpen ? (
                            <ChevronUp className="h-4 w-4 text-[#C084FC]" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </span>
                      </button>

                      {isOpen && <RecipeBlueprintDetails itemId={r.resultId} />}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  if (embedded) return content;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040307]/90 sm:p-4">
      <GothicFiligreeFrame
        title={mode === 'hub' ? 'Glitch-Satchel' : 'Run Satchel & Haul'}
        subtitle={
          isRunLocked
            ? 'Loadout locked during run · Inspect gear or salvage Run Haul'
            : `${cols}×${rows} Satchel · Tap relics to place, merge, or forge`
        }
        accentHex="#F59E0B"
        shapeVariant="satchel"
        fullViewport
        onClose={onClose}
        closeLabel="Resume"
        maxWidthClass="max-w-5xl"
      >
        {content}
      </GothicFiligreeFrame>
    </div>
  );
};
