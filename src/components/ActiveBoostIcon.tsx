import React from 'react';
import { ActiveBoostKind } from '../data/types';
import activeBoostsPlateUrl from '../assets/images/gl_active_boosts_plate_1796237942914.jpg';

export const ACTIVE_BOOST_PLATE_URL = activeBoostsPlateUrl;

interface BoostMedallionSpec {
  col: 0 | 1 | 2;
  row: 0 | 1;
  color: string;
  label: string;
}

const BOOST_MEDALLION_MAP: Record<ActiveBoostKind, BoostMedallionSpec> = {
  CrimsonBolt: { col: 0, row: 0, color: '#E11D48', label: 'Crimson Bolt' },
  GlitchArc: { col: 1, row: 0, color: '#38BDF8', label: 'Glitch Arc' },
  OrbitalSaw: { col: 2, row: 0, color: '#E2E8F0', label: 'Orbital Saw' },
  AcidMist: { col: 0, row: 1, color: '#4ADE80', label: 'Acid Mist' },
  FeedShard: { col: 1, row: 1, color: '#F43F5E', label: 'Feed Shard' },
  OverclockSurge: { col: 2, row: 1, color: '#A855F7', label: 'Overclock Surge' },
};

const COL_POS: Record<0 | 1 | 2, string> = {
  0: '3.5%',
  1: '50%',
  2: '96.5%',
};

const ROW_POS: Record<0 | 1, string> = {
  0: '6%',
  1: '94%',
};

interface ActiveBoostIconProps {
  kind: ActiveBoostKind;
  size?: number;
  active?: boolean;
  dimmed?: boolean;
  className?: string;
}

/**
 * Cohesive Cartoon-Gothic Active Boost Medallion
 * Slices the 3x2 painted obsidian medallion plate (zero bright neon edges, crisp dark comic ink).
 */
export const ActiveBoostIcon: React.FC<ActiveBoostIconProps> = ({
  kind,
  size = 44,
  active = true,
  dimmed = false,
  className = '',
}) => {
  const spec = BOOST_MEDALLION_MAP[kind] ?? BOOST_MEDALLION_MAP.OverclockSurge;

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full select-none ${className}`}
      style={{
        width: size,
        height: size,
        backgroundColor: '#06050D',
        boxShadow: active
          ? `0 0 ${Math.round(size * 0.34)}px ${spec.color}42, inset 0 0 ${Math.round(size * 0.24)}px rgba(5,4,10,0.84)`
          : 'inset 0 0 10px rgba(4,3,9,0.88)',
        opacity: dimmed ? 0.52 : 1,
      }}
      title={spec.label}
    >
      <span
        className="absolute inset-0 rounded-full"
        style={{
          backgroundImage: `url(${activeBoostsPlateUrl})`,
          backgroundSize: '316% 218%',
          backgroundPosition: `${COL_POS[spec.col]} ${ROW_POS[spec.row]}`,
          backgroundRepeat: 'no-repeat',
          filter: dimmed ? 'saturate(0.35) brightness(0.76)' : 'contrast(1.06) saturate(1.08)',
        }}
      />
      <span
        className="pointer-events-none absolute inset-0 rounded-full"
        style={{
          boxShadow: active
            ? `inset 0 0 ${Math.max(5, Math.round(size * 0.2))}px rgba(5,4,10,0.86), inset 0 0 ${Math.max(2, Math.round(size * 0.08))}px ${spec.color}36`
            : `inset 0 0 ${Math.max(5, Math.round(size * 0.22))}px rgba(5,4,10,0.92)`,
        }}
      />
    </span>
  );
};
