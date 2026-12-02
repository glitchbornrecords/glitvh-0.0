import React, { useEffect, useState } from 'react';
import { BackpackItemDef, GothicIconSheet } from '../data/types';
import { ITEM_DEF_MAP } from '../data/items';

import weaponsSheet from '../assets/images/gothic_weapons_sheet_1795997556661.jpg';
import stavesSheet from '../assets/images/gothic_staves_sheet_1795997557115.jpg';
import armorSheet from '../assets/images/gothic_armor_sheet_1795997558924.jpg';
import phialsSheet from '../assets/images/gothic_phials_sheet_1795997559805.jpg';
import scrollsSheet from '../assets/images/gothic_scrolls_sheet_1795997561631.jpg';
import relicsSheet from '../assets/images/gothic_relics_sheet_1795997561626.jpg';

const SHEET_URLS: Record<GothicIconSheet, string> = {
  weapons: weaponsSheet,
  staves: stavesSheet,
  armor: armorSheet,
  phials: phialsSheet,
  scrolls: scrollsSheet,
  relics: relicsSheet,
};

interface GothicItemIconProps {
  itemId?: string;
  def?: BackpackItemDef;
  size?: number;
  /** Optional soft radial aura glow behind the floating item silhouette */
  auraColor?: string;
  className?: string;
}

/**
 * Renders one frameless, soft-feathered floating relic silhouette from our 6 painted
 * 2x2 Gothic Glitchverse plates. Uses radial alpha masking + mix-blend-lighten so there
 * are ZERO sharp square/rectangular icon borders anywhere in the UI.
 */
export const GothicItemIcon: React.FC<GothicItemIconProps> = ({
  itemId,
  def: passedDef,
  size = 46,
  auraColor,
  className = '',
}) => {
  const [failed, setFailed] = useState(false);
  const def = passedDef ?? (itemId ? ITEM_DEF_MAP[itemId] : undefined);
  const resolvedSheet = def?.iconSheet;

  useEffect(() => {
    setFailed(false);
  }, [itemId, resolvedSheet]);

  if (!def || failed) {
    return (
      <div
        className={`relative flex items-center justify-center rounded-full text-[#c084fc] select-none shrink-0 ${className}`}
        style={{
          width: size,
          height: size,
          background: auraColor
            ? `radial-gradient(circle, ${auraColor}40 0%, transparent 72%)`
            : 'radial-gradient(circle, rgba(168,85,247,0.22) 0%, transparent 72%)',
        }}
      >
        <svg viewBox="0 0 24 24" className="w-3/5 h-3/5 drop-shadow" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M12 3l7 6-7 12L5 9l7-6z" />
          <path d="M5 9h14" />
        </svg>
      </div>
    );
  }

  const src = SHEET_URLS[def.iconSheet];
  const q = def.iconQuadrant;
  const posStyle: React.CSSProperties =
    q === 0
      ? { left: '2%', top: '2%' }
      : q === 1
        ? { right: '2%', top: '2%' }
        : q === 2
          ? { left: '2%', bottom: '2%' }
          : { right: '2%', bottom: '2%' };

  const featherMask =
    'radial-gradient(circle at 50% 50%, rgba(0,0,0,1) 52%, rgba(0,0,0,0.84) 70%, rgba(0,0,0,0) 96%)';

  return (
    <div
      className={`relative shrink-0 select-none flex items-center justify-center ${className}`}
      style={{ width: size, height: size }}
    >
      {auraColor && (
        <div
          className="pointer-events-none absolute inset-0 rounded-full"
          style={{
            background: `radial-gradient(circle at 50% 50%, ${auraColor}44 0%, ${auraColor}14 52%, transparent 78%)`,
          }}
        />
      )}
      <div
        className="relative w-full h-full overflow-hidden"
        style={{
          WebkitMaskImage: featherMask,
          maskImage: featherMask,
        }}
      >
        <img
          src={src}
          alt={def.displayName}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          draggable={false}
          className="absolute max-w-none pointer-events-none mix-blend-lighten"
          style={{
            width: '218%',
            height: '218%',
            objectFit: 'cover',
            filter: 'contrast(1.08) saturate(1.12) drop-shadow(0 3px 6px rgba(0,0,0,0.75))',
            ...posStyle,
          }}
        />
      </div>
    </div>
  );
};
