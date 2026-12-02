import React, { useId } from 'react';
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

  // Ornate double-inked gothic filigree crests matching the painted cartoon-gothic emblems
  const uid = useId().replace(/:/g, '');
  const bronzeLight = active ? '#FDE68A' : '#DFC092';
  const bronzeMid = active ? '#D99B4E' : '#A98153';
  const bronzeDark = '#4A3422';
  const ink = '#090612';
  const accent =
    kind === 'bounty'
      ? '#F59E0B'
      : kind === 'effects'
        ? '#4ADE80'
        : kind === 'crew'
          ? '#C084FC'
          : kind === 'pause'
            ? '#D8B4FE'
            : '#E9D5FF';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
      style={{
        filter: active
          ? 'drop-shadow(0 2px 4px rgba(0, 0, 0, 0.94)) brightness(1.06)'
          : 'drop-shadow(0 2px 3px rgba(0, 0, 0, 0.86))',
      }}
    >
      <defs>
        <linearGradient id={`${uid}-metal`} x1="4" y1="3" x2="32" y2="33" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={bronzeLight} />
          <stop offset="48%" stopColor={bronzeMid} />
          <stop offset="100%" stopColor={bronzeDark} />
        </linearGradient>
        <radialGradient id={`${uid}-obsidian`} cx="45%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#2A2044" />
          <stop offset="65%" stopColor="#140E24" />
          <stop offset="100%" stopColor="#090612" />
        </radialGradient>
        <linearGradient id={`${uid}-parchment`} x1="9" y1="5" x2="26" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4A3728" />
          <stop offset="55%" stopColor="#2E2019" />
          <stop offset="100%" stopColor="#1B120F" />
        </linearGradient>
        <radialGradient id={`${uid}-gem`} cx="38%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
          <stop offset="32%" stopColor={accent} />
          <stop offset="100%" stopColor="#1E1030" />
        </radialGradient>
      </defs>

      {kind === 'bounty' && (
        <g>
          {/* Double-inked gothic shield-crest backing */}
          <path
            d="M18 2.2L29.5 6.8V19.2C29.5 26 24.4 30.8 18 33.6C11.6 30.8 6.5 26 6.5 19.2V6.8L18 2.2Z"
            fill={`url(#${uid}-obsidian)`}
            stroke={ink}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path
            d="M18 3.6L28.2 7.7V19C28.2 25.1 23.6 29.4 18 32C12.4 29.4 7.8 25.1 7.8 19V7.7L18 3.6Z"
            stroke={`url(#${uid}-metal)`}
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          {/* Scrolled Parchment Contract with Top & Bottom Rollers */}
          <path
            d="M11 8.5C11 7.4 11.9 6.5 13 6.5H24.2C25.3 6.5 26.2 7.4 26.2 8.5V10.5H23.8V24.6C23.8 26.2 22.5 27.5 20.9 27.5H11.4C9.8 27.5 8.5 26.2 8.5 24.6V22.5H11V8.5Z"
            fill={`url(#${uid}-parchment)`}
            stroke={ink}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path
            d="M11 8.5C11 7.4 11.9 6.5 13 6.5H24.2C25.3 6.5 26.2 7.4 26.2 8.5V10.5H23.8V24.6C23.8 26.2 22.5 27.5 20.9 27.5H11.4C9.8 27.5 8.5 26.2 8.5 24.6V22.5H11V8.5Z"
            stroke={bronzeLight}
            strokeWidth="1.05"
            strokeLinejoin="round"
          />
          {/* Inked Bounty Script Lines */}
          <path
            d="M13.6 12H21.2M13.6 15.6H20.2M13.6 19.2H18.2"
            stroke="#FDE68A"
            strokeWidth="1.35"
            strokeLinecap="round"
            opacity="0.88"
          />
          {/* Crimson-Gold Wax Seal & Forked Ribbons */}
          <path d="M21 25.2L19.4 30.8L22.2 29.1L25 30.8L23.4 25.2" fill="#DC2626" stroke={ink} strokeWidth="1" strokeLinejoin="round" />
          <circle cx="22.2" cy="22.8" r="4.1" fill="#991B1B" stroke={ink} strokeWidth="1.9" />
          <circle cx="22.2" cy="22.8" r="3.4" stroke="#FBBF24" strokeWidth="1.15" />
          <path d="M22.2 20.8L23 22.8L22.2 24.8L21.4 22.8Z" fill="#FEF08A" />
        </g>
      )}

      {kind === 'crew' && (
        <g>
          {/* Double-inked Gothic Heraldic Lantern / Speech Crest */}
          <path
            d="M18 2.4L21.2 6.2L29.6 10.6V21L21.4 25.6L14.2 31.8L15.4 25.2L6.4 21V10.6L14.8 6.2L18 2.4Z"
            fill={`url(#${uid}-obsidian)`}
            stroke={ink}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path
            d="M18 4L20.7 7.1L28.2 11.2V20.2L20.6 24.4L15.4 29L16.3 24.1L7.8 20.2V11.2L15.3 7.1L18 4Z"
            stroke={`url(#${uid}-metal)`}
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          {/* Inner Filigree Arch */}
          <path
            d="M11 12.6L18 9L25 12.6V19.2L18 22.8L11 19.2V12.6Z"
            fill="#1D1234"
            stroke={accent}
            strokeWidth="1.05"
            strokeOpacity="0.65"
          />
          {/* Radiant Amethyst Soul-Star Sigil */}
          <path
            d="M18 10.4L20 14.4L24.2 15.8L20 17.4L18 21.6L16 17.4L11.8 15.8L16 14.4L18 10.4Z"
            fill={`url(#${uid}-gem)`}
            stroke={ink}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <circle cx="18" cy="15.8" r="1.5" fill="#FAF5FF" />
        </g>
      )}

      {kind === 'options' && (
        <g>
          {/* Sculpted 8-Spire Gothic Astrolabe Gear Crest */}
          <path
            d="M18 2.5L20.3 6.8L25 4.8L25.4 9.5L30.2 10.2L28.2 14.8L32.8 18L28.2 21.2L30.2 25.8L25.4 26.5L25 31.2L20.3 29.2L18 33.5L15.7 29.2L11 31.2L10.6 26.5L5.8 25.8L7.8 21.2L3.2 18L7.8 14.8L5.8 10.2L10.6 9.5L11 4.8L15.7 6.8L18 2.5Z"
            fill={`url(#${uid}-metal)`}
            stroke={ink}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Recessed Obsidian Calibration Dial */}
          <circle cx="18" cy="18" r="9.4" fill={`url(#${uid}-obsidian)`} stroke={ink} strokeWidth="2.1" />
          <circle cx="18" cy="18" r="7.8" stroke={bronzeLight} strokeWidth="1.05" strokeDasharray="3.2 2.2" opacity="0.82" />
          {/* Cardinal Filigree Crosshairs */}
          <path
            d="M18 10.5V13.4M18 22.6V25.5M10.5 18H13.4M22.6 18H25.5"
            stroke={bronzeLight}
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          {/* Luminous Jewel Hub */}
          <circle cx="18" cy="18" r="4.1" fill={`url(#${uid}-gem)`} stroke={ink} strokeWidth="1.5" />
          <circle cx="17" cy="16.9" r="1.2" fill="#FFFFFF" opacity="0.9" />
        </g>
      )}

      {kind === 'pause' && (
        <g>
          {/* Pointed Gothic Filigree Arch Medallion */}
          <path
            d="M18 2.5L30.5 9.5V26.5L18 33.5L5.5 26.5V9.5L18 2.5Z"
            fill={`url(#${uid}-obsidian)`}
            stroke={ink}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path
            d="M18 4.2L29 10.4V25.6L18 31.8L7 25.6V10.4L18 4.2Z"
            stroke={`url(#${uid}-metal)`}
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          {/* Twin Sculpted Gothic Obelisk Pillars */}
          <path
            d="M11.2 10.8L13.8 7.8L16.4 10.8V25.2L13.8 28.2L11.2 25.2V10.8Z"
            fill={`url(#${uid}-gem)`}
            stroke={ink}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M13.8 10.4V25.6" stroke="#FAF5FF" strokeWidth="1.15" strokeLinecap="round" opacity="0.85" />
          <path
            d="M19.6 10.8L22.2 7.8L24.8 10.8V25.2L22.2 28.2L19.6 25.2V10.8Z"
            fill={`url(#${uid}-gem)`}
            stroke={ink}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M22.2 10.4V25.6" stroke="#FAF5FF" strokeWidth="1.15" strokeLinecap="round" opacity="0.85" />
        </g>
      )}

      {kind === 'effects' && (
        <g>
          {/* Faceted Gothic Reliquary Diamond Crest with Filigree Spurs */}
          <path
            d="M18 2L22.5 9.2L32 18L22.5 26.8L18 34L13.5 26.8L4 18L13.5 9.2L18 2Z"
            fill={`url(#${uid}-obsidian)`}
            stroke={ink}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path
            d="M18 4.2L21.8 10.2L29.8 18L21.8 25.8L18 31.8L14.2 25.8L6.2 18L14.2 10.2L18 4.2Z"
            stroke={`url(#${uid}-metal)`}
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          {/* Inner Emerald Reliquary Facet */}
          <path
            d="M18 7.4L26.2 18L18 28.6L9.8 18L18 7.4Z"
            fill="#0D2620"
            stroke={accent}
            strokeWidth="1.1"
            strokeOpacity="0.72"
          />
          {/* Double-Inked Alchemical Surge Sigil */}
          <path
            d="M19.6 9.8L12.6 18.6H17.6L16.2 26.2L23.4 17.2H18.4L19.6 9.8Z"
            fill={`url(#${uid}-gem)`}
            stroke={ink}
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          <path d="M18.8 12.2L15.2 17.2H18.2" stroke="#ECFDF5" strokeWidth="1" strokeLinecap="round" opacity="0.9" />
        </g>
      )}
    </svg>
  );
};
