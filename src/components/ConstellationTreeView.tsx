import React, { useMemo, useRef, useState } from 'react';
import { Lock, Maximize2, Minus, Plus, RotateCcw, Sparkles } from 'lucide-react';
import { ConstellationBranch, PlayerProfile, SkillTreeNodeDef } from '../data/types';
import {
  CONSTELLATION_TIER_LEVEL_GATES,
  CORE_SKILLS,
  SKILL_TREE_NODES,
  getNodeConstellationTier,
  getNodeUnlockStatus,
  getSkillNodeCostCurve,
  getSkillNodeRankCost,
  getSkillNodeRefundSp,
} from '../data/skills';
import { SkillSpriteIcon } from './SkillSpriteIcon';

const MAP_W = 1200;
const MAP_H = 840;
const NEXUS_X = 600;
const NEXUS_Y = 420;

const BRANCH_META: Record<
  ConstellationBranch,
  { color: string; title: string; labelX: number; labelY: number; focusX: number; focusY: number }
> = {
  Magical: {
    color: '#C084FC',
    title: 'MAGICAL FORK',
    labelX: 930,
    labelY: 54,
    focusX: 860,
    focusY: 225,
  },
  Physical: {
    color: '#FB7185',
    title: 'PHYSICAL FORK',
    labelX: 930,
    labelY: 794,
    focusX: 860,
    focusY: 615,
  },
  Utility: {
    color: '#34D399',
    title: 'UTILITY FORK',
    labelX: 270,
    labelY: 794,
    focusX: 340,
    focusY: 615,
  },
  Health: {
    color: '#F59E0B',
    title: 'HEALTH FORK',
    labelX: 270,
    labelY: 54,
    focusX: 340,
    focusY: 225,
  },
};

interface ConstellationTreeViewProps {
  profile: PlayerProfile;
  onUpgradeNode: (node: SkillTreeNodeDef) => void;
  onDowngradeNode?: (node: SkillTreeNodeDef) => void;
  onRespec: () => void;
}

/**
 * COMPLETELY REMADE CONSTELLATION SKILL TREE
 * - Full-viewport zero-scroll pannable & zoomable Celestial Star-Map (1280x880 world space)
 * - Every star rendered as a bespoke circular Skill Sprite Medallion evenly spaced by sector
 * - 14 foundational minor stars + 12 radiant cross-skill Keystones with prerequisite constellation lines
 * - Slim docked bottom inspector bar with live prerequisite checks, Attune, Refund -1, and Respec
 */
export const ConstellationTreeView: React.FC<ConstellationTreeViewProps> = ({
  profile,
  onUpgradeNode,
  onDowngradeNode,
  onRespec,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [selectedId, setSelectedId] = useState<string>('magic_atk');
  const [zoom, setZoom] = useState<number>(0.76);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [sectorFilter, setSectorFilter] = useState<'All' | ConstellationBranch>('All');

  const dragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
    moved: boolean;
    captured: boolean;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    origPanX: 0,
    origPanY: 0,
    moved: false,
    captured: false,
  });

  const safeNodes = useMemo(
    () => (Array.isArray(SKILL_TREE_NODES) ? SKILL_TREE_NODES.filter(Boolean) : []),
    [],
  );

  const nodeMap = useMemo(() => {
    const map = new Map<string, SkillTreeNodeDef>();
    for (const n of safeNodes) {
      if (n && n.id) map.set(n.id, n);
    }
    return map;
  }, [safeNodes]);

  const skillRanks = profile?.skillTreeRanks ?? {};
  const overallLevel = Number.isFinite(profile?.overallLevel) ? profile.overallLevel : 1;
  const skillPoints = Number.isFinite(profile?.skillPoints) ? profile.skillPoints : 0;

  const selectedNode = nodeMap.get(selectedId) ?? safeNodes[0] ?? null;

  const getBranchMeta = (branch?: ConstellationBranch) =>
    (branch && BRANCH_META[branch]) || BRANCH_META.Magical;

  const getUnlockStatus = (node: SkillTreeNodeDef) =>
    getNodeUnlockStatus(node, overallLevel, skillRanks);

  const focusOnWorldPoint = (wx: number, wy: number, targetZoom: number) => {
    const clampedZ = Math.max(0.42, Math.min(1.35, targetZoom));
    setZoom(clampedZ);
    setPan({
      x: (NEXUS_X - wx) * clampedZ,
      y: (NEXUS_Y - wy) * clampedZ,
    });
  };

  const handleFitAll = () => {
    setSectorFilter('All');
    const el = containerRef.current;
    if (el) {
      const fitZ = Math.min(el.clientWidth / MAP_W, el.clientHeight / MAP_H) * 0.96;
      setZoom(Math.max(0.32, Math.min(0.95, fitZ)));
    } else {
      setZoom(0.55);
    }
    setPan({ x: 0, y: 0 });
  };

  const handleSelectSector = (sec: 'All' | ConstellationBranch) => {
    setSectorFilter(sec);
    if (sec === 'All') {
      handleFitAll();
      return;
    }
    const meta = getBranchMeta(sec);
    focusOnWorldPoint(meta.focusX, meta.focusY, 0.82);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origPanX: pan.x,
      origPanY: pan.y,
      moved: false,
      captured: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active || d.pointerId !== e.pointerId) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (!d.moved && Math.hypot(dx, dy) > 6) {
      d.moved = true;
      if (!d.captured) {
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
          d.captured = true;
        } catch {
          // Ignore if pointer already released
        }
      }
    }
    if (!d.moved) return;
    setPan({
      x: Math.max(-460, Math.min(460, d.origPanX + dx)),
      y: Math.max(-340, Math.min(340, d.origPanY + dy)),
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (d.pointerId === e.pointerId) {
      if (d.captured) {
        try {
          e.currentTarget.releasePointerCapture(e.pointerId);
        } catch {
          // Ignore
        }
      }
      d.active = false;
      d.pointerId = null;
      d.captured = false;
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    try {
      e.preventDefault();
    } catch {
      // Ignore passive listener warnings on touch browsers
    }
    const delta = e.deltaY < 0 ? 0.1 : -0.1;
    setZoom((z) => Math.max(0.38, Math.min(1.35, Number((z + delta).toFixed(2)))));
  };

  if (!selectedNode) {
    return (
      <div className="flex h-full min-h-0 flex-1 flex-col items-center justify-center gap-2 p-6 text-center text-xs text-[#C4B5E0]">
        <Sparkles className="h-6 w-6 text-[#C084FC]" />
        <p className="font-display text-sm font-bold text-[#F5ECFF]">Constellation Chart Unavailable</p>
        <p>No star nodes are currently loaded. Your Skill Points ({skillPoints} SP) are safe.</p>
      </div>
    );
  }

  const selectedRank = skillRanks[selectedNode.id] ?? 0;
  const selectedMaxed = selectedRank >= selectedNode.maxRank;
  const selectedTier = getNodeConstellationTier(selectedNode);
  const selectedCost = getSkillNodeRankCost(selectedNode, selectedRank);
  const selectedRefundSp = getSkillNodeRefundSp(selectedNode, selectedRank);
  const selectedCostCurve = getSkillNodeCostCurve(selectedNode);
  const selectedUnlock = getUnlockStatus(selectedNode);
  const selectedBranchMeta = getBranchMeta(selectedNode.branch);
  const selectedTargetSkillMeta = selectedNode.targetSkill
    ? CORE_SKILLS[selectedNode.targetSkill]
    : undefined;
  const blockingDependents = safeNodes.filter(
    (n) => n.requiresNodeId === selectedNode.id && (skillRanks[n.id] ?? 0) > 0,
  );
  const canAttune = !selectedMaxed && selectedUnlock.unlocked && skillPoints >= selectedCost;
  // Child stars require this prerequisite to stay maxed, so block refunding if any child is attuned
  const canRefund =
    Boolean(onDowngradeNode) &&
    selectedRank > 0 &&
    blockingDependents.length === 0;

  const totalKeystones = safeNodes.filter((n) => n.tier === 'keystone').length;
  const unlockedKeystoneCount = safeNodes.filter(
    (n) => n.tier === 'keystone' && (skillRanks[n.id] ?? 0) > 0,
  ).length;
  const totalRanksSpent = Object.values(skillRanks).reduce(
    (a, b) => a + (Number.isFinite(b) ? b : 0),
    0,
  );
  const tier1Gate = CONSTELLATION_TIER_LEVEL_GATES?.[1] ?? 1;
  const tier2Gate = CONSTELLATION_TIER_LEVEL_GATES?.[2] ?? 5;
  const tier3Gate = CONSTELLATION_TIER_LEVEL_GATES?.[3] ?? 10;
  const tier4Gate = CONSTELLATION_TIER_LEVEL_GATES?.[4] ?? 15;

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      {/* Slim Floating Top Control Strip */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-1.5 border-b border-white/[0.06] bg-[#0B0915]/95 px-2.5 py-1.5 sm:px-4">
        {/* 4-Fork Sector Quick Focus Buttons */}
        <div className="flex flex-wrap items-center gap-1">
          {(['All', 'Magical', 'Physical', 'Utility', 'Health'] as const).map((sec) => {
            const active = sectorFilter === sec;
            const dotColor = sec === 'All' ? '#E9D5FF' : BRANCH_META[sec].color;
            return (
              <button
                key={sec}
                type="button"
                onClick={() => handleSelectSector(sec)}
                className={`flex min-h-[34px] items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-display font-bold tracking-wide cursor-pointer ${
                  active
                    ? 'gothic-ribbon-tab-active text-[#F5ECFF]'
                    : 'gothic-ribbon-tab text-[#B5A9D2] hover:text-[#F5ECFF]'
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: dotColor, boxShadow: `0 0 6px ${dotColor}` }}
                />
                <span>{sec}</span>
              </button>
            );
          })}
        </div>

        {/* Zoom + SP + Respec */}
        <div className="flex items-center gap-1.5">
          <div className="hidden font-mono-num text-[11px] text-[#C4B5E0] md:block">
            <strong className="text-[#FDE68A]">{unlockedKeystoneCount}/{totalKeystones}</strong> Keystones
          </div>
          <span className="font-mono-num text-[11px] font-bold text-[#4ADE80]">
            LV {overallLevel}
          </span>
          <span className="font-mono-num text-xs font-extrabold text-[#C084FC]">
            {skillPoints} SP
          </span>
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.38, Number((z - 0.14).toFixed(2))))}
              aria-label="Zoom out"
              className="stone-button flex h-8 w-8 items-center justify-center text-[#EAE4F8] cursor-pointer"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleFitAll}
              aria-label="Fit entire star map"
              className="stone-button flex h-8 items-center gap-1 px-2 text-[10px] font-bold text-[#EAE4F8] cursor-pointer"
            >
              <Maximize2 className="h-3 w-3 text-[#C084FC]" />
              <span className="hidden sm:inline">Fit</span>
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.35, Number((z + 0.14).toFixed(2))))}
              aria-label="Zoom in"
              className="stone-button flex h-8 w-8 items-center justify-center text-[#EAE4F8] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
          <button
            type="button"
            disabled={totalRanksSpent <= 0}
            onClick={onRespec}
            className="stone-button flex h-8 items-center gap-1 px-2.5 text-[11px] font-bold text-[#38BDF8] disabled:opacity-40 cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            <span className="hidden sm:inline">Respec</span>
          </button>
        </div>
      </div>

      {/* SPACIOUS PANNABLE CELESTIAL STAR-MAP VIEWPORT */}
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        className="relative min-h-0 flex-1 overflow-hidden touch-none select-none cursor-grab active:cursor-grabbing"
        style={{
          background:
            'radial-gradient(ellipse at 50% 48%, #131024 0%, #0A0814 55%, #06050B 100%)',
        }}
      >
        {/* Subtle soft quadrant atmosphere wash (no background image clutter) */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 75% 24%, rgba(192, 132, 252, 0.06) 0%, transparent 42%), radial-gradient(circle at 75% 76%, rgba(251, 113, 133, 0.05) 0%, transparent 42%), radial-gradient(circle at 25% 76%, rgba(52, 211, 153, 0.05) 0%, transparent 42%), radial-gradient(circle at 25% 24%, rgba(245, 158, 11, 0.05) 0%, transparent 42%)',
          }}
        />

        {/* Drag hint */}
        <div className="pointer-events-none absolute left-2.5 top-2 z-10 font-mono-num text-[10px] text-[#B8AED6]/75">
          Drag to pan · Tap any star to inspect
        </div>

        {/* Transformed 1120x780 Compact Star-Map World Canvas */}
        <div
          className="absolute left-1/2 top-1/2 origin-center"
          style={{
            width: MAP_W,
            height: MAP_H,
            marginLeft: -MAP_W * 0.5,
            marginTop: -MAP_H * 0.5,
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
          }}
        >
          {/* SVG Constellation Rings & Prerequisite Tethers */}
          <svg
            width={MAP_W}
            height={MAP_H}
            viewBox={`0 0 ${MAP_W} ${MAP_H}`}
            className="pointer-events-none absolute inset-0"
            aria-hidden="true"
          >
            {/* Cleaner Symmetrical Gothic Astrolabe Orbital Rings + Cardinal Compass Axes */}
            <line
              x1={NEXUS_X}
              y1={46}
              x2={NEXUS_X}
              y2={MAP_H - 46}
              stroke="rgba(168, 132, 252, 0.08)"
              strokeWidth="1"
              strokeDasharray="4 10"
            />
            <line
              x1={56}
              y1={NEXUS_Y}
              x2={MAP_W - 56}
              y2={NEXUS_Y}
              stroke="rgba(168, 132, 252, 0.08)"
              strokeWidth="1"
              strokeDasharray="4 10"
            />

            <circle
              cx={NEXUS_X}
              cy={NEXUS_Y}
              r="128"
              fill="none"
              stroke={overallLevel >= tier1Gate ? 'rgba(192, 132, 252, 0.2)' : 'rgba(120, 106, 150, 0.1)'}
              strokeWidth="1.25"
              strokeDasharray="5 8"
            />
            <circle
              cx={NEXUS_X}
              cy={NEXUS_Y}
              r="240"
              fill="none"
              stroke={overallLevel >= tier2Gate ? 'rgba(192, 132, 252, 0.18)' : 'rgba(120, 106, 150, 0.08)'}
              strokeWidth="1.25"
              strokeDasharray="8 10"
            />
            <circle
              cx={NEXUS_X}
              cy={NEXUS_Y}
              r="348"
              fill="none"
              stroke={overallLevel >= tier3Gate ? 'rgba(216, 180, 254, 0.16)' : 'rgba(120, 106, 150, 0.08)'}
              strokeWidth="1.25"
              strokeDasharray="6 10"
            />
            <circle
              cx={NEXUS_X}
              cy={NEXUS_Y}
              r="436"
              fill="none"
              stroke={overallLevel >= tier4Gate ? 'rgba(251, 191, 36, 0.24)' : 'rgba(245, 158, 11, 0.09)'}
              strokeWidth="1.35"
              strokeDasharray="4 10"
            />

            {/* Concentric Depth Tier & Level-Gate Labels */}
            <text x={NEXUS_X} y={NEXUS_Y - 134} textAnchor="middle" fill="#D8B4FE" opacity="0.58" fontSize="10" fontWeight="700" letterSpacing="2.4">
              TIER I · LV {tier1Gate}
            </text>
            <text x={NEXUS_X} y={NEXUS_Y - 246} textAnchor="middle" fill={overallLevel >= tier2Gate ? '#D8B4FE' : '#9B8BB8'} opacity="0.55" fontSize="10" fontWeight="700" letterSpacing="2.4">
              TIER II · LV {tier2Gate}
            </text>
            <text x={NEXUS_X} y={NEXUS_Y - 354} textAnchor="middle" fill={overallLevel >= tier3Gate ? '#E9D5FF' : '#9B8BB8'} opacity="0.55" fontSize="10" fontWeight="700" letterSpacing="2.4">
              TIER III · LV {tier3Gate}
            </text>
            <text x={NEXUS_X} y={NEXUS_Y - 404} textAnchor="middle" fill={overallLevel >= tier4Gate ? '#FDE68A' : '#B89B64'} opacity="0.62" fontSize="10" fontWeight="700" letterSpacing="2.6">
              TIER IV · LV {tier4Gate} KEYSTONES
            </text>

            {/* 4-Fork Quadrant Astrolabe Labels */}
            {(Object.keys(BRANCH_META) as ConstellationBranch[]).map((branchKey) => {
              const meta = getBranchMeta(branchKey);
              return (
                <text
                  key={branchKey}
                  x={meta.labelX}
                  y={meta.labelY}
                  textAnchor="middle"
                  fill={meta.color}
                  fontSize="16"
                  fontWeight="800"
                  letterSpacing="4"
                  opacity="0.78"
                >
                  {meta.title}
                </text>
              );
            })}

            {/* Constellation Connection Lines */}
            {safeNodes.map((node) => {
              const parent = node.requiresNodeId ? nodeMap.get(node.requiresNodeId) : null;
              const x1 = parent && Number.isFinite(parent.x) ? parent.x : NEXUS_X;
              const y1 = parent && Number.isFinite(parent.y) ? parent.y : NEXUS_Y;
              const x2 = Number.isFinite(node.x) ? node.x : NEXUS_X;
              const y2 = Number.isFinite(node.y) ? node.y : NEXUS_Y;
              const rank = skillRanks[node.id] ?? 0;
              const unlock = getUnlockStatus(node);
              const branchCol = getBranchMeta(node.branch).color;
              const isSelectedEdge =
                node.id === selectedNode.id || node.requiresNodeId === selectedNode.id;

              return (
                <g key={`edge_${node.id}`}>
                  {rank > 0 && (
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={node.tier === 'keystone' ? '#F59E0B' : branchCol}
                      strokeOpacity="0.38"
                      strokeWidth={node.tier === 'keystone' ? 8 : 6}
                      strokeLinecap="round"
                    />
                  )}
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={
                      rank > 0
                        ? node.tier === 'keystone'
                          ? '#FBBF24'
                          : branchCol
                        : isSelectedEdge
                          ? '#F3E8FF'
                          : unlock.unlocked
                            ? 'rgba(216, 180, 254, 0.5)'
                            : 'rgba(110, 98, 146, 0.25)'
                    }
                    strokeWidth={rank > 0 ? 2.6 : isSelectedEdge ? 2.2 : 1.5}
                    strokeDasharray={rank > 0 ? undefined : '6 6'}
                    strokeLinecap="round"
                  />
                </g>
              );
            })}
          </svg>

          {/* Center Astrolabe Nexus */}
          <div
            className="pointer-events-none absolute flex flex-col items-center justify-center rounded-full bg-[#160D2B]"
            style={{
              left: NEXUS_X - 40,
              top: NEXUS_Y - 40,
              width: 80,
              height: 80,
              boxShadow: '0 0 42px rgba(168, 85, 247, 0.58), inset 0 0 22px rgba(192, 132, 252, 0.44)',
            }}
          >
            <Sparkles className="h-5 w-5 text-[#F3E8FF]" />
            <span className="font-display text-[9px] font-extrabold tracking-widest text-[#FAF5FF]">
              NEXUS
            </span>
          </div>

          {/* 4-Fork Skill & Keystone Medallion Stars */}
          {safeNodes.map((node) => {
            const rank = skillRanks[node.id] ?? 0;
            const maxed = rank >= node.maxRank;
            const unlock = getUnlockStatus(node);
            const prereqOk = unlock.unlocked;
            const isSelected = node.id === selectedNode.id;
            const isKeystone = node.tier === 'keystone';
            const branchCol = getBranchMeta(node.branch).color;
            const ringColor = maxed
              ? '#FBBF24'
              : rank > 0
                ? isKeystone
                  ? '#F59E0B'
                  : branchCol
                : prereqOk
                  ? '#A894CE'
                  : '#3C3552';
            const spriteSize = isKeystone ? 56 : 42;
            const dimmedSector = sectorFilter !== 'All' && node.branch !== sectorFilter;
            const nodeX = Number.isFinite(node.x) ? node.x : NEXUS_X;
            const nodeY = Number.isFinite(node.y) ? node.y : NEXUS_Y;

            return (
              <button
                key={node.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (dragRef.current.moved) return;
                  setSelectedId(node.id);
                }}
                className="absolute flex flex-col items-center cursor-pointer transition-transform duration-150 hover:scale-110"
                style={{
                  left: nodeX,
                  top: nodeY,
                  transform: 'translate(-50%, -50%)',
                  opacity: dimmedSector ? 0.3 : 1,
                }}
              >
                {/* Soft Luminous Selection & Keystone Halo */}
                <div
                  className="relative flex items-center justify-center rounded-full"
                  style={{
                    padding: isSelected ? 4 : isKeystone ? 3 : 2,
                    boxShadow: isSelected
                      ? `0 0 28px ${ringColor}, 0 0 12px rgba(250, 245, 255, 0.72)`
                      : isKeystone
                        ? `0 0 22px ${rank > 0 ? 'rgba(251, 191, 36, 0.75)' : 'rgba(245, 158, 11, 0.35)'}`
                        : rank > 0
                          ? `0 0 20px ${ringColor}66`
                          : undefined,
                  }}
                >
                  <SkillSpriteIcon
                    spriteKey={node.spriteKey}
                    size={spriteSize}
                    ringColor={ringColor}
                    active={rank > 0 || isSelected}
                    dimmed={!prereqOk && rank === 0}
                  />

                  {/* Locked icon badge if prereq missing */}
                  {!prereqOk && rank === 0 && (
                    <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#110E1E] text-[#9C95B4] shadow">
                      <Lock className="h-2.5 w-2.5" />
                    </span>
                  )}

                  {/* Rank pip badge */}
                  {(prereqOk || rank > 0) && (
                    <span
                      className="absolute -bottom-1.5 -right-1.5 rounded-full px-1.5 py-0.5 font-mono-num text-[9px] font-extrabold leading-none shadow"
                      style={{
                        backgroundColor: maxed ? '#F59E0B' : rank > 0 ? branchCol : '#1D1830',
                        color: maxed || rank > 0 ? '#07050E' : '#D6CEEA',
                      }}
                    >
                      {isKeystone
                        ? rank > 0
                          ? '★'
                          : `${getSkillNodeRankCost(node, 0)}SP`
                        : `${rank}/${node.maxRank}`}
                    </span>
                  )}
                </div>

                {/* Crisp Star Label underneath medallion */}
                <span
                  className="mt-1 whitespace-nowrap rounded px-1.5 py-0.5 font-display text-[10px] font-bold leading-tight shadow"
                  style={{
                    backgroundColor: isSelected
                      ? 'rgba(26, 16, 48, 0.96)'
                      : 'rgba(8, 6, 16, 0.82)',
                    color: isKeystone
                      ? rank > 0
                        ? '#FDE68A'
                        : '#FBBF24'
                      : isSelected
                        ? '#FFFFFF'
                        : '#DDD6F3',
                  }}
                >
                  {node.title}
                </span>
                {isKeystone && node.keystoneTag && (
                  <span className="font-mono-num text-[9px] font-bold tracking-wider text-[#C084FC] drop-shadow">
                    {node.keystoneTag}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* SLIM DOCKED BOTTOM NODE INSPECTOR BAR — STRICTLY GOTHIC STYLIZED COPY */}
      <div className="flex shrink-0 flex-col gap-2 border-t border-white/[0.08] bg-[#0D0B18]/98 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <SkillSpriteIcon
            spriteKey={selectedNode.spriteKey}
            size={48}
            ringColor={
              selectedNode.tier === 'keystone'
                ? '#F59E0B'
                : selectedBranchMeta.color
            }
            active={selectedRank > 0}
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span
                className="font-glitch text-sm font-bold sm:text-base"
                style={{
                  color:
                    selectedNode.tier === 'keystone'
                      ? '#FDE68A'
                      : selectedBranchMeta.color,
                }}
              >
                {selectedNode.title}
              </span>
              <span className="font-mono-num text-[10px] font-bold uppercase tracking-wider text-[#D8B4FE]">
                TIER {selectedTier} (LV {selectedUnlock.requiredLevel}) ·{' '}
                {selectedNode.tier === 'keystone'
                  ? `${selectedNode.branch} KEYSTONE`
                  : `${selectedNode.branch} FORK`}
              </span>
              {selectedTargetSkillMeta && (
                <span
                  className="font-mono-num text-[10px] font-bold uppercase tracking-wider"
                  style={{ color: selectedTargetSkillMeta.color }}
                >
                  · {selectedTargetSkillMeta.name}
                </span>
              )}
              <span className="font-mono-num text-[11px] font-extrabold text-[#4ADE80]">
                {selectedRank}/{selectedNode.maxRank}
              </span>
            </div>
            <p className="mt-0.5 max-h-24 overflow-y-auto pr-1 text-xs leading-snug text-[#F3E7D3]">
              {selectedNode.detail}
            </p>
            <div className="mt-0.5 font-mono-num text-[10px] text-[#C4B5E0]">
              SP Cost:{' '}
              <span className="font-bold text-[#FDE68A]">
                {Array.isArray(selectedCostCurve) && selectedCostCurve.length > 0
                  ? selectedCostCurve.join(' → ')
                  : selectedCost}{' '}
                SP
              </span>
            </div>
            {selectedNode.keystoneRequirement && (
              <div className="mt-0.5 font-mono-num text-[10px] font-semibold text-[#7DD3FC]">
                Skill Gate · {selectedNode.keystoneRequirement.label}
              </div>
            )}
            {!selectedUnlock.unlocked && selectedUnlock.lockReason && (
              <div className="mt-0.5 flex items-center gap-1 font-mono-num text-[10px] font-bold text-[#FB7185]">
                <Lock className="h-3 w-3 shrink-0" />
                {selectedUnlock.lockReason}
              </div>
            )}
            {selectedRank > 0 && blockingDependents.length > 0 && (
              <div className="mt-0.5 font-mono-num text-[10px] text-[#F59E0B]">
                Must stay maxed while {blockingDependents.map((d) => d.title).join(', ')} is attuned
              </div>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {onDowngradeNode && selectedRank > 0 && (
            <button
              type="button"
              disabled={!canRefund}
              onClick={() => onDowngradeNode(selectedNode)}
              className={`flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 px-3.5 text-xs font-bold whitespace-nowrap cursor-pointer ${
                canRefund
                  ? 'stone-button text-[#FDE68A]'
                  : 'stone-button text-[#9C95B4] opacity-45'
              }`}
            >
              <Minus className="h-3.5 w-3.5" />
              Refund (+{selectedRefundSp} SP)
            </button>
          )}

          <button
            type="button"
            disabled={!canAttune}
            onClick={() => onUpgradeNode(selectedNode)}
            className={`flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 px-5 text-xs font-extrabold tracking-wide whitespace-nowrap cursor-pointer ${
              canAttune
                ? 'stone-button-primary text-white'
                : 'stone-button text-[#9C95B4] opacity-55'
            }`}
          >
            {selectedMaxed
              ? 'STAR MAXED'
              : !selectedUnlock.unlocked
                ? !selectedUnlock.levelMet
                  ? `LV ${selectedUnlock.requiredLevel} LOCKED`
                  : 'FINISH BRANCH'
                : skillPoints < selectedCost
                  ? `NEED ${selectedCost} SP`
                  : `ATTUNE (${selectedCost} SP)`}
          </button>
        </div>
      </div>
    </div>
  );
};
