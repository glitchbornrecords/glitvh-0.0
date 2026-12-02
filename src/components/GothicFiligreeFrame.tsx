import React from 'react';
import { X } from 'lucide-react';
import { GothicEmblem, GothicEmblemKind } from './GothicEmblem';

export type GothicPanelId =
  | 'character'
  | 'pack'
  | 'tree'
  | 'effects'
  | 'forge'
  | 'lexicon'
  | 'bounties'
  | 'portal';

export type DiegeticShapeVariant =
  | 'default'
  | 'satchel'
  | 'starmap'
  | 'anvil'
  | 'crest'
  | 'grimoire'
  | 'scroll'
  | 'portal';

export interface QuickSwitchItem {
  id: GothicPanelId;
  label: string;
  count?: string;
}

const DEFAULT_PANELS: QuickSwitchItem[] = [
  { id: 'character', label: 'Hero' },
  { id: 'pack', label: 'Satchel' },
  { id: 'tree', label: 'Stars' },
  { id: 'effects', label: 'Effects' },
  { id: 'forge', label: 'Forge' },
  { id: 'lexicon', label: 'Bestiary' },
  { id: 'bounties', label: 'Bounties' },
  { id: 'portal', label: 'Portal' },
];

const PANEL_EMBLEM: Record<GothicPanelId, GothicEmblemKind> = {
  character: 'crest',
  pack: 'satchel',
  tree: 'astrolabe',
  effects: 'effects',
  forge: 'forge',
  lexicon: 'grimoire',
  bounties: 'bounty',
  portal: 'portal',
};

const VARIANT_EMBLEM: Record<DiegeticShapeVariant, GothicEmblemKind> = {
  default: 'crest',
  satchel: 'satchel',
  starmap: 'astrolabe',
  anvil: 'forge',
  crest: 'crest',
  grimoire: 'grimoire',
  scroll: 'bounty',
  portal: 'portal',
};

const SHAPE_CLASS: Record<DiegeticShapeVariant, string> = {
  default: 'diegetic-shell',
  satchel: 'diegetic-shell diegetic-satchel',
  starmap: 'diegetic-shell diegetic-starmap',
  anvil: 'diegetic-shell diegetic-anvil',
  crest: 'diegetic-shell diegetic-crest',
  grimoire: 'diegetic-shell diegetic-grimoire',
  scroll: 'diegetic-shell diegetic-scroll',
  portal: 'diegetic-shell diegetic-portal',
};

interface GothicFiligreeFrameProps {
  title: string;
  subtitle?: string;
  accentHex?: string;
  shapeVariant?: DiegeticShapeVariant;
  onClose?: () => void;
  closeLabel?: string;
  activePanel?: GothicPanelId;
  onSwitchPanel?: (panel: GothicPanelId) => void;
  availablePanels?: QuickSwitchItem[];
  headerRight?: React.ReactNode;
  maxWidthClass?: string;
  fullViewport?: boolean;
  bodyScrollable?: boolean;
  noPadding?: boolean;
  children: React.ReactNode;
}

/**
 * Full-Screen Zero-Scroll Android Diegetic Panel Shell
 * - Bespoke painted gothic emblems & sculpted bronze/obsidian frames
 * - Fits cleanly inside 100dvh with zero outer page scrolling
 * - Slim compact header + dedicated Slim Bottom Switch Bar (<= 15% height, >= 44px touch targets)
 */
export const GothicFiligreeFrame: React.FC<GothicFiligreeFrameProps> = ({
  title,
  subtitle,
  shapeVariant = 'default',
  onClose,
  closeLabel = 'Close',
  activePanel,
  onSwitchPanel,
  availablePanels,
  headerRight,
  maxWidthClass = 'max-w-5xl',
  fullViewport = false,
  bodyScrollable = false,
  noPadding = false,
  children,
}) => {
  const panels = availablePanels ?? DEFAULT_PANELS;
  const heightCls = fullViewport ? 'h-full' : 'max-h-[94%]';
  const headerEmblem = activePanel ? PANEL_EMBLEM[activePanel] : VARIANT_EMBLEM[shapeVariant];

  return (
    <div
      className={`${SHAPE_CLASS[shapeVariant]} w-full ${maxWidthClass} ${heightCls} flex flex-col overflow-hidden text-[#F1EEF9]`}
    >
      {/* Slim Compact Gothic Header with Painted Artifact Emblem */}
      <div className="pt-safe relative z-10 flex shrink-0 items-center justify-between gap-2 border-b border-[#C49A6C]/15 bg-gradient-to-b from-[#1A1429]/96 to-[#0E0B18]/88 px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <div className="relic-medallion flex h-9 w-9 shrink-0 items-center justify-center border border-[#C49A6C]/25">
            <GothicEmblem kind={headerEmblem} size={28} />
          </div>
          <div className="min-w-0">
            <h2 className="font-display truncate text-sm font-bold tracking-wide text-[#FAF5FF]">
              {title}
            </h2>
            {subtitle && (
              <p className="truncate text-[10px] text-[#A49AB9]">{subtitle}</p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {headerRight}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label={closeLabel}
              className="gothic-medallion-btn flex h-10 w-10 items-center justify-center text-[#EAE4F8] cursor-pointer"
            >
              <X className="h-4 w-4 text-[#D8B4FE]" />
            </button>
          )}
        </div>
      </div>

      {/* Main Content Area (Portrait-native, internal scroll only) */}
      <div
        className={`relative z-10 flex min-h-0 flex-1 flex-col ${
          bodyScrollable ? 'overflow-y-auto' : 'overflow-hidden'
        } ${noPadding ? '' : 'p-2.5'}`}
      >
        {children}
      </div>

      {/* Slim Bottom Switch Bar (Sculpted Gothic Emblem Tabs) */}
      {activePanel && onSwitchPanel && (
        <nav
          aria-label="Sanctuary panels"
          className="pb-safe relative z-20 flex shrink-0 items-center gap-1 overflow-x-auto border-t border-[#C49A6C]/15 bg-[#0A0814]/98 px-2 py-1.5"
        >
          {panels.map((p) => {
            const isActive = p.id === activePanel;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onSwitchPanel(p.id)}
                className={`flex min-h-[46px] min-w-[54px] flex-1 flex-col items-center justify-center gap-0.5 px-1.5 py-1 text-[10px] font-display font-semibold tracking-wide whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'gothic-ribbon-tab-active text-[#FAF5FF]'
                    : 'gothic-ribbon-tab text-[#9C95B4] hover:text-[#F1EEF9]'
                }`}
              >
                <GothicEmblem
                  kind={PANEL_EMBLEM[p.id]}
                  size={20}
                  active={isActive}
                />
                <span>{p.label}</span>
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
};
