import React from 'react';
import { GothicUnitKey, useGothicUnitThumb } from '../engine/GothicUnitSprites';

export type PaintedEmblemKind =
  | 'satchel'
  | 'astrolabe'
  | 'forge'
  | 'grimoire'
  | 'portal'
  | 'crest';

export type UtilityEmblemKind = 'bounty' | 'crew' | 'options' | 'pause' | 'effects';

export type GothicEmblemKind = PaintedEmblemKind | UtilityEmblemKind;

const PAINTED_EMBLEM_UNIT_KEY: Record<PaintedEmblemKind, GothicUnitKey> = {
  satchel: 'emblem_satchel',
  astrolabe: 'emblem_astrolabe',
  forge: 'emblem_forge',
  grimoire: 'emblem_grimoire',
  portal: 'emblem_portal',
  crest: 'emblem_crest',
};

const PAINTED_LABELS: Record<PaintedEmblemKind, string> = {
  satchel: 'Glitch-Satchel',
  astrolabe: 'Constellation Star-Map',
  forge: "Lager Bot's Forge",
  grimoire: 'Bestiary Grimoire',
  portal: 'Crypt Track Portal',
  crest: 'Survivor Crest',
};

interface GothicEmblemProps {
  kind: GothicEmblemKind;
  size?: number;
  active?: boolean;
  className?: string;
}

const PaintedCartoonGothicEmblem: React.FC<{
  pKind: PaintedEmblemKind;
  size: number;
  active: boolean;
  className: string;
}> = ({ pKind, size, active, className }) => {
  const thumbUrl = useGothicUnitThumb(PAINTED_EMBLEM_UNIT_KEY[pKind]);
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
      style={{
        width: size,
        height: size,
        filter: active
          ? 'drop-shadow(0 2px 4px rgba(0, 0, 0, 0.92)) brightness(1.06)'
          : 'drop-shadow(0 2px 3px rgba(0, 0, 0, 0.82))',
      }}
    >
      {thumbUrl && (
        <img
          src={thumbUrl}
          alt={PAINTED_LABELS[pKind]}
          draggable={false}
          referrerPolicy="no-referrer"
          className="h-full w-full object-contain"
        />
      )}
    </span>
  );
};

/**
 * BESPOKE CARTOON-GOTHIC EMBLEMS & SCULPTED RUNIC SIGILS
 * - Uses alpha-keyed cartoon-gothic emblem sprites (zero mix-blend-lighten so black ink & full colors pop!)
 */
export const GothicEmblem: React.FC<GothicEmblemProps> = ({
  kind,
  size = 28,
  active = false,
  className = '',
}) => {
  if (kind in PAINTED_EMBLEM_UNIT_KEY) {
    return (
      <PaintedCartoonGothicEmblem
        pKind={kind as PaintedEmblemKind}
        size={size}
        active={active}
        className={className}
      />
    );
  }

  // Bespoke gothic SVG sigils for secondary utility medallions (zero generic boxy strokes)
  const strokeMain = active ? '#FAF5FF' : '#DDD6F3';
  const accent =
    kind === 'bounty'
      ? '#F59E0B'
      : kind === 'effects'
        ? '#4ADE80'
        : kind === 'crew'
          ? '#C084FC'
          : '#E9D5FF';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
      style={{
        filter: 'drop-shadow(0 2px 3px rgba(0, 0, 0, 0.85))',
      }}
    >
      {kind === 'bounty' && (
        <g>
          {/* Gothic Wax-Sealed Parchment Scroll */}
          <path
            d="M8 6.5C8 5.1 9.1 4 10.5 4H23.5C24.9 4 26 5.1 26 6.5V9H23V24.5C23 26.4 21.4 28 19.5 28H8.5C6.6 28 5 26.4 5 24.5V22H8V6.5Z"
            fill="rgba(36, 26, 20, 0.9)"
            stroke={accent}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M11.5 10H19.5M11.5 14H18M11.5 18H16" stroke={strokeMain} strokeWidth="1.4" strokeLinecap="round" />
          {/* Crimson-Gold Wax Seal */}
          <circle cx="20.5" cy="21" r="3.6" fill="#991B1B" stroke="#FBBF24" strokeWidth="1.2" />
          <path d="M19.5 24.5L18.2 28.5L20.5 27.2L22.8 28.5L21.5 24.5" fill="#DC2626" />
        </g>
      )}

      {kind === 'crew' && (
        <g>
          {/* Gothic Runic Lantern / Speech Sigil */}
          <path
            d="M16 4L26 9.5V18.5L16 24L11 27.5L12 22.3L6 18.5V9.5L16 4Z"
            fill="rgba(26, 18, 44, 0.92)"
            stroke={accent}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M16 9.2L18.2 13.5L22.5 14.2L18.8 16.6L16 20.5L13.2 16.6L9.5 14.2L13.8 13.5L16 9.2Z"
            fill={accent}
            opacity="0.9"
          />
        </g>
      )}

      {kind === 'options' && (
        <g>
          {/* Gothic Astrolabe Calibration Wheel */}
          <circle cx="16" cy="16" r="8.5" fill="rgba(20, 16, 34, 0.9)" stroke={strokeMain} strokeWidth="1.5" />
          <circle cx="16" cy="16" r="3.2" fill={accent} />
          <path
            d="M16 3.5V7.5M16 24.5V28.5M3.5 16H7.5M24.5 16H28.5M7.2 7.2L10 10M22 22L24.8 24.8M24.8 7.2L22 10M10 22L7.2 24.8"
            stroke={accent}
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </g>
      )}

      {kind === 'pause' && (
        <g>
          {/* Twin Obsidian Gothic Pillars */}
          <path
            d="M10 7L12 5L14 7V25L12 27L10 25V7Z"
            fill="rgba(233, 213, 255, 0.92)"
            stroke="#A855F7"
            strokeWidth="1.1"
          />
          <path
            d="M18 7L20 5L22 7V25L20 27L18 25V7Z"
            fill="rgba(233, 213, 255, 0.92)"
            stroke="#A855F7"
            strokeWidth="1.1"
          />
        </g>
      )}

      {kind === 'effects' && (
        <g>
          {/* Arcane Rune Diamond & Spire */}
          <path
            d="M16 3.5L25.5 16L16 28.5L6.5 16L16 3.5Z"
            fill="rgba(16, 30, 26, 0.92)"
            stroke={accent}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M17.2 9L11.5 17H16L14.8 23L20.5 15H16L17.2 9Z"
            fill={accent}
          />
        </g>
      )}
    </svg>
  );
};
