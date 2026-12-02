import React, { useEffect, useState } from 'react';
import { CoreSkillId } from '../data/types';
import plateAUrl from '../assets/images/cg_skills_plate_a_1796230592417.jpg';
import plateBUrl from '../assets/images/cg_skills_plate_b_1796230593871.jpg';
import plateCUrl from '../assets/images/cg_skills_plate_c_1796230595031.jpg';

export const SKILL_MEDALLION_PLATE_URLS: string[] = [plateAUrl, plateBUrl, plateCUrl].filter(
  (url): url is string => typeof url === 'string' && url.length > 0,
);

export type SkillSpriteKey = CoreSkillId | 'Vitals' | 'Offense' | 'Extraction';

export interface SkillVisualSpec {
  key: SkillSpriteKey;
  label: string;
  shortLabel: string;
  color: string;
  glowBg: string;
  plateUrl: string;
  quadrant: 0 | 1 | 2 | 3;
}

export const SKILL_VISUALS: Record<SkillSpriteKey, SkillVisualSpec> = {
  GlitchBolt: {
    key: 'GlitchBolt',
    label: 'Glitch Bolt',
    shortLabel: 'Bolt',
    color: '#A855F7',
    glowBg: 'rgba(168, 85, 247, 0.20)',
    plateUrl: plateAUrl,
    quadrant: 0,
  },
  PhysicalStab: {
    key: 'PhysicalStab',
    label: 'Physical Stab',
    shortLabel: 'Stab',
    color: '#F43F5E',
    glowBg: 'rgba(244, 63, 94, 0.20)',
    plateUrl: plateAUrl,
    quadrant: 1,
  },
  VoidSpark: {
    key: 'VoidSpark',
    label: 'Void Spark',
    shortLabel: 'Spark',
    color: '#38BDF8',
    glowBg: 'rgba(56, 189, 248, 0.20)',
    plateUrl: plateAUrl,
    quadrant: 2,
  },
  EmberHex: {
    key: 'EmberHex',
    label: 'Ember Hex',
    shortLabel: 'Ember',
    color: '#F59E0B',
    glowBg: 'rgba(245, 158, 11, 0.20)',
    plateUrl: plateAUrl,
    quadrant: 3,
  },
  BlightOrb: {
    key: 'BlightOrb',
    label: 'Blight Orb',
    shortLabel: 'Blight',
    color: '#22C55E',
    glowBg: 'rgba(34, 197, 94, 0.20)',
    plateUrl: plateBUrl,
    quadrant: 0,
  },
  RiftPulse: {
    key: 'RiftPulse',
    label: 'Rift Pulse',
    shortLabel: 'Rift',
    color: '#818CF8',
    glowBg: 'rgba(129, 140, 248, 0.22)',
    plateUrl: plateBUrl,
    quadrant: 1,
  },
  PhantomOrbit: {
    key: 'PhantomOrbit',
    label: 'Phantom Orbit',
    shortLabel: 'Orbit',
    color: '#2DD4BF',
    glowBg: 'rgba(45, 212, 191, 0.20)',
    plateUrl: plateBUrl,
    quadrant: 2,
  },
  RivetShot: {
    key: 'RivetShot',
    label: 'Rivet Shot',
    shortLabel: 'Rivet',
    color: '#FB923C',
    glowBg: 'rgba(251, 146, 60, 0.20)',
    plateUrl: plateBUrl,
    quadrant: 3,
  },
  CableLash: {
    key: 'CableLash',
    label: 'Cable Lash',
    shortLabel: 'Lash',
    color: '#34D399',
    glowBg: 'rgba(52, 211, 153, 0.20)',
    plateUrl: plateCUrl,
    quadrant: 0,
  },
  Vitals: {
    key: 'Vitals',
    label: 'Vitals Ward',
    shortLabel: 'Vitals',
    color: '#F43F5E',
    glowBg: 'rgba(244, 63, 94, 0.18)',
    plateUrl: plateCUrl,
    quadrant: 1,
  },
  Offense: {
    key: 'Offense',
    label: 'Astral Arms',
    shortLabel: 'Offense',
    color: '#A855F7',
    glowBg: 'rgba(168, 85, 247, 0.18)',
    plateUrl: plateCUrl,
    quadrant: 2,
  },
  Extraction: {
    key: 'Extraction',
    label: 'Rift Extraction',
    shortLabel: 'Rift',
    color: '#F59E0B',
    glowBg: 'rgba(245, 158, 11, 0.18)',
    plateUrl: plateCUrl,
    quadrant: 3,
  },
};

const QUADRANT_POS: Record<0 | 1 | 2 | 3, string> = {
  0: '3% 3%',
  1: '97% 3%',
  2: '3% 97%',
  3: '97% 97%',
};

interface SkillSpriteIconProps {
  spriteKey?: SkillSpriteKey | string;
  size?: number;
  ringColor?: string;
  active?: boolean;
  dimmed?: boolean;
  className?: string;
}

export const SkillSpriteIcon: React.FC<SkillSpriteIconProps> = ({
  spriteKey,
  size = 40,
  ringColor,
  active = true,
  dimmed = false,
  className = '',
}) => {
  const spec =
    (spriteKey && SKILL_VISUALS[spriteKey as SkillSpriteKey]) || SKILL_VISUALS.Offense;
  const safeSize = Number.isFinite(size) && size > 0 ? Math.round(size) : 40;
  const stroke = ringColor ?? spec.color ?? '#A855F7';
  const quadPos = QUADRANT_POS[spec.quadrant] ?? QUADRANT_POS[0];
  const plateUrl = typeof spec.plateUrl === 'string' && spec.plateUrl.length > 0 ? spec.plateUrl : '';

  const [imgFailed, setImgFailed] = useState(!plateUrl);

  useEffect(() => {
    setImgFailed(!plateUrl);
  }, [plateUrl]);

  const fallbackGlyph = (spec.shortLabel || spec.label || 'ST').slice(0, 2).toUpperCase();

  return (
    <span
      className={`relative inline-flex items-center justify-center rounded-full shrink-0 overflow-hidden select-none ${className}`}
      style={{
        width: safeSize,
        height: safeSize,
        boxShadow: active
          ? `0 0 ${Math.round(safeSize * 0.38)}px ${stroke}48, inset 0 0 ${Math.round(safeSize * 0.28)}px rgba(6,5,12,0.78)`
          : 'inset 0 0 10px rgba(0,0,0,0.82)',
        backgroundColor: '#0A0812',
        opacity: dimmed ? 0.52 : 1,
      }}
      title={spec.label}
    >
      {plateUrl && !imgFailed ? (
        <>
          <img
            src={plateUrl}
            alt=""
            aria-hidden="true"
            decoding="async"
            onError={() => setImgFailed(true)}
            className="pointer-events-none absolute h-px w-px opacity-0"
          />
          <span
            className="absolute inset-0 rounded-full"
            style={{
              backgroundImage: `url(${plateUrl})`,
              backgroundSize: '212% 212%',
              backgroundPosition: quadPos,
              backgroundRepeat: 'no-repeat',
              filter: dimmed ? 'saturate(0.35) brightness(0.75)' : 'contrast(1.04) saturate(1.06)',
            }}
          />
        </>
      ) : (
        <span
          className="absolute inset-0 flex items-center justify-center rounded-full font-display font-extrabold tracking-tight"
          style={{
            background: `radial-gradient(circle at 38% 32%, ${stroke}52 0%, rgba(16, 12, 28, 0.94) 72%, #07050E 100%)`,
            color: '#FAF5FF',
            fontSize: Math.max(9, Math.round(safeSize * 0.32)),
            textShadow: `0 0 8px ${stroke}`,
          }}
        >
          {fallbackGlyph}
        </span>
      )}
      <span
        className="pointer-events-none absolute inset-0 rounded-full"
        style={{
          boxShadow: active
            ? `inset 0 0 ${Math.max(5, Math.round(safeSize * 0.2))}px rgba(6,5,12,0.88), inset 0 0 ${Math.max(3, Math.round(safeSize * 0.1))}px ${stroke}38`
            : `inset 0 0 ${Math.max(5, Math.round(safeSize * 0.2))}px rgba(6,5,12,0.9)`,
        }}
      />
    </span>
  );
};
