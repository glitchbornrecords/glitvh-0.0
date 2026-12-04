import React, { useMemo, useState } from 'react';
import { CORE_SKILLS, MAX_ACTIVE_SKILLS } from '../data/skills';
import {
  SKILL_TREE_BRANCHES,
  SKILL_TREE_NODES,
  SKILL_TREE_NODE_MAP,
  SkillTreeBranchId,
  SkillTreeNodeDef,
  canUnlockSkillTreeNode,
  evaluateSkillTreeBonuses,
} from '../data/skillTree';
import { StarterRuneChoice } from '../meta/progression';
import { SpriteSheetIcon } from './GlitchFrame';

interface RuneSkillTreeBoardProps {
  unlockedNodes: string[];
  availableSp: number;
  starterRune: StarterRuneChoice;
  readOnly?: boolean;
  onUnlockNode?: (nodeId: string) => void;
  onResetTree?: () => void;
}

const TIER_Y_PCT: Record<1 | 2 | 3 | 4, number> = {
  1: 14,
  2: 38,
  3: 62,
  4: 86,
};

function getNodePosPct(node: SkillTreeNodeDef, cols: number): { x: number; y: number } {
  const x = cols > 1 ? 11 + (node.col / (cols - 1)) * 78 : 50;
  const y = TIER_Y_PCT[node.tier];
  return { x, y };
}

const NodeGlyph: React.FC<{ node: SkillTreeNodeDef; size?: number }> = ({ node, size = 28 }) => {
  if (node.targetSkill) {
    const sk = CORE_SKILLS[node.targetSkill];
    return (
      <SpriteSheetIcon
        sheet="vfx"
        col={sk.iconCell.col}
        row={sk.iconCell.row}
        sizePx={size}
        className="!border-0 !bg-transparent"
      />
    );
  }
  if (node.tier === 4) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M12 2L15.2 8.2L22 9.4L17 14.2L18.2 21L12 17.8L5.8 21L7 14.2L2 9.4L8.8 8.2L12 2Z"
          stroke={node.accent}
          strokeWidth="1.8"
          fill={`${node.accent}28`}
        />
      </svg>
    );
  }
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <polygon
        points="12,3 20,12 12,21 4,12"
        stroke={node.accent}
        strokeWidth="1.8"
        fill={`${node.accent}22`}
      />
      <circle cx="12" cy="12" r="2.6" fill={node.accent} />
    </svg>
  );
};

export const RuneSkillTreeBoard: React.FC<RuneSkillTreeBoardProps> = ({
  unlockedNodes,
  availableSp,
  starterRune,
  readOnly = false,
  onUnlockNode,
  onResetTree,
}) => {
  const [activeBranch, setActiveBranch] = useState<SkillTreeBranchId>('arcane');
  const [selectedNodeId, setSelectedNodeId] = useState<string>(SKILL_TREE_NODES[0].id);

  const unlockedSet = useMemo(() => new Set(unlockedNodes), [unlockedNodes]);
  const summary = useMemo(() => evaluateSkillTreeBonuses(unlockedNodes), [unlockedNodes]);

  const branchMeta =
    SKILL_TREE_BRANCHES.find((b) => b.id === activeBranch) ?? SKILL_TREE_BRANCHES[0];

  const branchNodes = useMemo(
    () => SKILL_TREE_NODES.filter((n) => n.branch === activeBranch),
    [activeBranch],
  );

  const branchNodeMap = useMemo(() => {
    const map = new Map<string, { node: SkillTreeNodeDef; x: number; y: number }>();
    for (const n of branchNodes) {
      const pos = getNodePosPct(n, branchMeta.cols);
      map.set(n.id, { node: n, ...pos });
    }
    return map;
  }, [branchNodes, branchMeta.cols]);

  const selectedNode = SKILL_TREE_NODE_MAP[selectedNodeId] ?? branchNodes[0];
  const selectedStatus = canUnlockSkillTreeNode(selectedNode.id, unlockedNodes, availableSp);
  const selectedIsUnlocked = unlockedSet.has(selectedNode.id);

  const handleBranchSwitch = (branchId: SkillTreeBranchId) => {
    setActiveBranch(branchId);
    const current = SKILL_TREE_NODE_MAP[selectedNodeId];
    if (!current || current.branch !== branchId) {
      const first = SKILL_TREE_NODES.find((n) => n.branch === branchId);
      if (first) setSelectedNodeId(first.id);
    }
  };

  return (
    <div className="space-y-3">
      {/* Top Meta Strip (Clean unboxed typography, tabular numerals, reset affordance) */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2C2442] pb-2.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10.5px] tabular-nums">
          <span className="font-black tracking-wider text-[#FAF5FF]">
            RUNE TREE · {summary.unlockedCount}/{summary.totalNodes} NODES
          </span>
          <span className="text-[#475569]" aria-hidden="true">
            ·
          </span>
          <span className="font-bold text-[#22E5FF]">AVAILABLE SP: {availableSp}</span>
          <span className="text-[#475569]" aria-hidden="true">
            ·
          </span>
          <span className="text-[#C4B5FD]">
            STARTER GLYPH: {starterRune === 'GlitchBolt' ? 'GLITCH BOLT (MAGIC)' : 'SIPHON EDGE (0-MP)'}
          </span>
          <span className="text-[#475569]" aria-hidden="true">
            ·
          </span>
          <span className="text-[#94A3B8]">{MAX_ACTIVE_SKILLS}-SKILL CAP ACTIVE</span>
        </div>

        {!readOnly && onResetTree && (
          <button
            type="button"
            disabled={summary.spentSp === 0}
            onClick={onResetTree}
            className={`gothic-btn whitespace-nowrap rounded-lg px-3 py-1 font-mono text-[10px] font-black transition ${
              summary.spentSp > 0
                ? 'cursor-pointer bg-[#2A1525] text-[#FDA4AF]'
                : 'cursor-not-allowed bg-[#130E1D] text-[#475569] opacity-60'
            }`}
          >
            RESET TREE (REFUND {summary.spentSp} SP)
          </button>
        )}
      </div>

      {/* 3-Branch Segmented Tabs */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {SKILL_TREE_BRANCHES.map((b) => {
          const branchTotal = SKILL_TREE_NODES.filter((n) => n.branch === b.id).length;
          const active = b.id === activeBranch;
          return (
            <button
              key={b.id}
              type="button"
              onClick={() => handleBranchSwitch(b.id)}
              className={`gothic-btn flex cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition ${
                active ? 'bg-[#1D1533] ring-2 ring-[#22E5FF]' : 'bg-[#0C0916]/90 opacity-85'
              }`}
            >
              <div className="min-w-0">
                <div className="truncate font-serif text-xs font-black" style={{ color: b.accent }}>
                  {b.title}
                </div>
                <div className="truncate text-[10px] text-[#94A3B8]">{b.subtitle}</div>
              </div>
              <span className="shrink-0 font-mono text-[10.5px] font-black tabular-nums text-[#E9D5FF]">
                {summary.branchCounts[b.id]}/{branchTotal}
              </span>
            </button>
          );
        })}
      </div>

      {/* Interactive SVG Constellation Canvas + Node Inspector */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        {/* LEFT: 4-Tier SVG Rune Graph */}
        <div className="relative min-h-[370px] overflow-hidden rounded-xl border-2 border-[#09090D] bg-[radial-gradient(circle_at_50%_45%,rgba(34,25,64,0.65)_0%,rgba(8,6,15,0.98)_76%)] p-3 shadow-inner lg:col-span-8">
          {/* Subtle Tier 1–4 Row Guides */}
          {([1, 2, 3, 4] as const).map((tier) => (
            <div
              key={tier}
              className="pointer-events-none absolute inset-x-2 flex items-center"
              style={{ top: `${TIER_Y_PCT[tier]}%`, transform: 'translateY(-50%)' }}
            >
              <span className="font-mono text-[9px] font-black tracking-widest text-[#64748B]">
                T{tier}
              </span>
              <div className="ml-2 h-px flex-1 bg-[#241E38]/55" />
            </div>
          ))}

          {/* SVG Prerequisite Connection Lines */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            {branchNodes.map((node) => {
              const childPos = branchNodeMap.get(node.id);
              if (!childPos) return null;
              return node.requires.map((reqId) => {
                const parentPos = branchNodeMap.get(reqId);
                if (!parentPos) return null;
                const bothUnlocked = unlockedSet.has(reqId) && unlockedSet.has(node.id);
                const parentOnlyUnlocked = unlockedSet.has(reqId) && !unlockedSet.has(node.id);
                const isSelectedEdge = selectedNode.id === node.id || selectedNode.id === reqId;
                const strokeColor = bothUnlocked
                  ? branchMeta.accent
                  : parentOnlyUnlocked
                    ? '#22E5FF'
                    : '#332B4D';
                return (
                  <g key={`${reqId}-${node.id}`}>
                    <line
                      x1={parentPos.x}
                      y1={parentPos.y}
                      x2={childPos.x}
                      y2={childPos.y}
                      stroke="#09090D"
                      strokeWidth={isSelectedEdge ? 1.55 : 1.15}
                      strokeLinecap="round"
                    />
                    <line
                      x1={parentPos.x}
                      y1={parentPos.y}
                      x2={childPos.x}
                      y2={childPos.y}
                      stroke={strokeColor}
                      strokeOpacity={bothUnlocked ? 0.95 : parentOnlyUnlocked ? 0.72 : 0.45}
                      strokeWidth={bothUnlocked ? 0.85 : isSelectedEdge ? 0.75 : 0.52}
                      strokeDasharray={bothUnlocked ? undefined : parentOnlyUnlocked ? '2 1.2' : '1.4 1.8'}
                      strokeLinecap="round"
                    />
                  </g>
                );
              });
            })}
          </svg>

          {/* Interactive Tier 1–4 Node Buttons */}
          {branchNodes.map((node) => {
            const pos = branchNodeMap.get(node.id)!;
            const isUnlocked = unlockedSet.has(node.id);
            const check = canUnlockSkillTreeNode(node.id, unlockedNodes, availableSp);
            const isAvailable = check.reason === 'ok' || check.reason === 'no_sp';
            const isSelected = selectedNode.id === node.id;
            const isCapstone = node.tier === 4;

            return (
              <button
                key={node.id}
                type="button"
                onClick={() => setSelectedNodeId(node.id)}
                title={`${node.name} (Tier ${node.tier}) — ${node.statSummary}`}
                style={{
                  left: `${pos.x}%`,
                  top: `${pos.y}%`,
                  borderColor: isSelected
                    ? '#22E5FF'
                    : isUnlocked
                      ? node.accent
                      : isAvailable
                        ? '#6D5B9E'
                        : '#1F1A30',
                }}
                className={`group absolute flex -translate-x-1/2 -translate-y-1/2 cursor-pointer flex-col items-center focus-visible:outline-none`}
              >
                <div
                  className={`relative flex items-center justify-center border-2 transition-transform duration-150 group-hover:scale-110 ${
                    isCapstone ? 'h-12 w-12 rounded-xl' : 'h-11 w-11 rounded-lg'
                  } ${
                    isUnlocked
                      ? 'bg-[#21143A] shadow-[0_0_14px_rgba(179,71,255,0.45)]'
                      : isAvailable
                        ? 'bg-[#141024]'
                        : 'bg-[#090711] opacity-60'
                  } ${isSelected ? 'ring-2 ring-[#22E5FF] ring-offset-1 ring-offset-[#090712]' : ''}`}
                  style={{
                    borderColor: isUnlocked ? node.accent : isAvailable ? '#5B4D84' : '#252038',
                  }}
                >
                  <NodeGlyph node={node} size={isCapstone ? 28 : 24} />
                  <span
                    className={`absolute -bottom-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded border border-[#09090D] px-0.5 font-mono text-[8px] font-black ${
                      isUnlocked
                        ? 'bg-[#22C55E] text-[#09090D]'
                        : check.ok
                          ? 'bg-[#22E5FF] text-[#09090D]'
                          : 'bg-[#171226] text-[#94A3B8]'
                    }`}
                  >
                    {isUnlocked ? '✓' : check.ok ? '+' : `T${node.tier}`}
                  </span>
                </div>
                <span
                  className={`mt-1 max-w-[78px] truncate rounded bg-[#07050C]/90 px-1 py-0.5 font-mono text-[8.5px] font-bold leading-none ${
                    isUnlocked
                      ? 'text-[#FAF5FF]'
                      : isAvailable
                        ? 'text-[#CBD5E1]'
                        : 'text-[#64748B]'
                  }`}
                >
                  {node.name}
                </span>
              </button>
            );
          })}
        </div>

        {/* RIGHT: Node Inspector & Active Rune Tree Summary */}
        <div className="flex flex-col justify-between gap-3 rounded-xl border-2 border-[#09090D] bg-[#0B0914] p-3.5 lg:col-span-4">
          <div className="space-y-2.5">
            <div className="flex items-start gap-2.5">
              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border-2 bg-[#140F24]"
                style={{ borderColor: selectedNode.accent }}
              >
                <NodeGlyph node={selectedNode} size={30} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-mono text-[9.5px] font-bold tracking-wider text-[#94A3B8]">
                  TIER {selectedNode.tier} · {branchMeta.title.toUpperCase()} · {selectedNode.spCost} SP
                </div>
                <div className="font-serif text-base font-black leading-tight text-[#FAF5FF]">
                  {selectedNode.name}
                </div>
                <div
                  className={`mt-0.5 font-mono text-[9.5px] font-black ${
                    selectedIsUnlocked
                      ? 'text-[#4ADE80]'
                      : selectedStatus.ok
                        ? 'text-[#22E5FF]'
                        : 'text-[#F59E0B]'
                  }`}
                >
                  {selectedIsUnlocked
                    ? 'STATUS: UNLOCKED & ACTIVE'
                    : selectedStatus.ok
                      ? 'STATUS: READY TO UNLOCK'
                      : selectedStatus.reason === 'no_sp'
                        ? 'STATUS: NEEDS 1 SP (CLEAR BOUNTIES)'
                        : 'STATUS: LOCKED · REQUIRES PARENT NODE'}
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-[#241E38] bg-[#130E22] p-2.5 font-mono text-[11px] font-bold text-[#E9D5FF]">
              {selectedNode.statSummary}
            </div>

            <p className="text-xs leading-relaxed text-[#CBD5E1]">{selectedNode.description}</p>

            {selectedNode.requires.length > 0 && (
              <div className="space-y-1">
                <div className="font-mono text-[9px] font-bold tracking-widest text-[#94A3B8]">
                  PREREQUISITE PATH
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedNode.requires.map((reqId) => {
                    const parent = SKILL_TREE_NODE_MAP[reqId];
                    if (!parent) return null;
                    const met = unlockedSet.has(reqId);
                    return (
                      <button
                        key={reqId}
                        type="button"
                        onClick={() => setSelectedNodeId(reqId)}
                        className={`cursor-pointer rounded border px-2 py-0.5 font-mono text-[9.5px] font-bold transition ${
                          met
                            ? 'border-[#22C55E]/60 bg-[#12261C] text-[#4ADE80]'
                            : 'border-[#F59E0B]/50 bg-[#241910] text-[#FDE68A]'
                        }`}
                      >
                        {met ? '✓' : '○'} T{parent.tier} {parent.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-2.5 border-t border-[#1E1930] pt-2.5">
            {!readOnly && onUnlockNode ? (
              <button
                type="button"
                disabled={!selectedStatus.ok}
                onClick={() => onUnlockNode(selectedNode.id)}
                className={`gothic-btn w-full rounded-xl py-2.5 font-mono text-xs font-black tracking-wider transition ${
                  selectedIsUnlocked
                    ? 'cursor-default bg-[#14261D] text-[#4ADE80]'
                    : selectedStatus.ok
                      ? 'cursor-pointer bg-gradient-to-r from-[#9333EA] via-[#B347FF] to-[#22E5FF] text-white'
                      : 'cursor-not-allowed bg-[#171226] text-[#64748B]'
                }`}
              >
                {selectedIsUnlocked
                  ? 'NODE UNLOCKED'
                  : selectedStatus.ok
                    ? `UNLOCK NODE (${selectedNode.spCost} SP)`
                    : selectedStatus.reason === 'no_sp'
                      ? 'INSUFFICIENT SP'
                      : 'UNLOCK PREREQUISITE FIRST'}
              </button>
            ) : (
              <div className="rounded-lg border border-[#241E38] bg-[#130E22] px-3 py-2 text-center font-mono text-[10px] font-bold text-[#94A3B8]">
                SPEND PERSISTENT SP IN SANCTUARY CH-03
              </div>
            )}

            {/* Live Cumulative Tree Totals */}
            <div className="grid grid-cols-3 gap-1.5 font-mono text-[9.5px] tabular-nums">
              <div className="rounded border border-[#1E1930] bg-[#120E1E] px-2 py-1 text-center">
                <div className="text-[#94A3B8]">ATK</div>
                <div className="font-black text-[#F43F5E]">+{summary.attackPower}</div>
              </div>
              <div className="rounded border border-[#1E1930] bg-[#120E1E] px-2 py-1 text-center">
                <div className="text-[#94A3B8]">HP / MP</div>
                <div className="font-black text-[#22E5FF]">
                  +{summary.maxHp}/+{summary.maxMp}
                </div>
              </div>
              <div className="rounded border border-[#1E1930] bg-[#120E1E] px-2 py-1 text-center">
                <div className="text-[#94A3B8]">SIPHON</div>
                <div className="font-black text-[#4ADE80]">+{summary.siphonPerHit} MP</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
