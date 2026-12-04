import React from 'react';
import vfxSheetUrl from '../assets/art/vfx_icons_skills_v2.jpg';
import itemSheetUrl from '../assets/art/ui_items_pickups_v2.jpg';

interface GlitchFrameProps {
  children: React.ReactNode;
  className?: string;
  accent?: 'violet' | 'cyan' | 'amber' | 'crimson' | 'none';
}

const ACCENT_GRADIENTS: Record<NonNullable<GlitchFrameProps['accent']>, string> = {
  violet: 'from-transparent via-[#B347FF] to-transparent',
  cyan: 'from-transparent via-[#22E5FF] to-transparent',
  amber: 'from-transparent via-[#FF8A2B] to-transparent',
  crimson: 'from-transparent via-[#EF4444] to-transparent',
  none: '',
};

/**
 * Custom GlitchBorn Gothic-CRT wrought-iron panel with corner rivets and subtle broadcast edge glow.
 */
export const GlitchFrame: React.FC<GlitchFrameProps> = ({
  children,
  className = '',
  accent = 'violet',
}) => {
  return (
    <div className={`gothic-frame rounded-xl ${className}`}>
      {accent !== 'none' && (
        <div
          className={`pointer-events-none absolute inset-x-4 top-0 h-[2px] bg-gradient-to-r ${ACCENT_GRADIENTS[accent]} opacity-80`}
        />
      )}
      {/* Four wrought-iron corner rivets */}
      <span className="pointer-events-none absolute left-1.5 top-1.5 h-1.5 w-1.5 rounded-full border border-[#09090D] bg-[#6B6285]" />
      <span className="pointer-events-none absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full border border-[#09090D] bg-[#6B6285]" />
      <span className="pointer-events-none absolute bottom-1.5 left-1.5 h-1.5 w-1.5 rounded-full border border-[#09090D] bg-[#6B6285]" />
      <span className="pointer-events-none absolute bottom-1.5 right-1.5 h-1.5 w-1.5 rounded-full border border-[#09090D] bg-[#6B6285]" />
      {children}
    </div>
  );
};

interface SpriteSheetIconProps {
  sheet: 'vfx' | 'items';
  col: number;
  row: number;
  className?: string;
  sizePx?: number;
}

export const SpriteSheetIcon: React.FC<SpriteSheetIconProps> = ({
  sheet,
  col,
  row,
  className = '',
  sizePx = 44,
}) => {
  const url = sheet === 'vfx' ? vfxSheetUrl : itemSheetUrl;
  const cols = sheet === 'vfx' ? 3 : 4;
  const rows = 2;
  const posX = cols > 1 ? (col / (cols - 1)) * 100 : 0;
  const posY = rows > 1 ? (row / (rows - 1)) * 100 : 0;

  return (
    <div
      className={`shrink-0 rounded-md border border-[#09090D] bg-[#09090D] bg-no-repeat ${className}`}
      style={{
        width: sizePx,
        height: sizePx,
        backgroundImage: `url(${url})`,
        backgroundSize: `${cols * 100}% ${rows * 100}%`,
        backgroundPosition: `${posX}% ${posY}%`,
      }}
    />
  );
};
