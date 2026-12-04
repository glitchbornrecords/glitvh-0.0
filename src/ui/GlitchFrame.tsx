import React from 'react';
import vfxSheetUrl from '../assets/art/vfx_icons_skills_v2.jpg';
import itemSheetUrl from '../assets/art/ui_items_pickups_v2.jpg';

interface GlitchFrameProps {
  children: React.ReactNode;
  className?: string;
  accent?: 'violet' | 'cyan' | 'amber' | 'crimson' | 'none';
  compact?: boolean;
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
  compact = false,
}) => {
  return (
    <div className={`gothic-frame artifact-panel ${className}`}>
      {accent !== 'none' && (
        <div
          className={`pointer-events-none absolute inset-x-6 top-0 h-[2px] bg-gradient-to-r ${ACCENT_GRADIENTS[accent]} opacity-90`}
        />
      )}
      {/* Sculpted gothic corner brackets & wrought-iron rivets */}
      <span
        className={`pointer-events-none absolute border-l-2 border-t-2 border-[#C084FC]/60 ${
          compact ? 'left-1.5 top-1.5 h-2 w-2' : 'left-2 top-2 h-2.5 w-2.5'
        }`}
      />
      <span
        className={`pointer-events-none absolute border-r-2 border-t-2 border-[#C084FC]/60 ${
          compact ? 'right-1.5 top-1.5 h-2 w-2' : 'right-2 top-2 h-2.5 w-2.5'
        }`}
      />
      <span
        className={`pointer-events-none absolute border-b-2 border-l-2 border-[#22E5FF]/50 ${
          compact ? 'bottom-1.5 left-1.5 h-2 w-2' : 'bottom-2 left-2 h-2.5 w-2.5'
        }`}
      />
      <span
        className={`pointer-events-none absolute border-b-2 border-r-2 border-[#22E5FF]/50 ${
          compact ? 'bottom-1.5 right-1.5 h-2 w-2' : 'bottom-2 right-2 h-2.5 w-2.5'
        }`}
      />
      {!compact && (
        <>
          <span className="pointer-events-none absolute left-3 top-3 h-1.5 w-1.5 rounded-full border border-[#09090D] bg-[#8B7FA8]" />
          <span className="pointer-events-none absolute right-3 top-3 h-1.5 w-1.5 rounded-full border border-[#09090D] bg-[#8B7FA8]" />
        </>
      )}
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
