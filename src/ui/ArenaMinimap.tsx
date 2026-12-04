import React, { useMemo } from 'react';
import {
  HandcraftedLevelLayout,
  LevelPoint,
  getLevelLayout,
  getRampHalfWidthAtT,
} from '../data/levelLayouts';

interface ArenaMinimapProps {
  trackId: string;
  heroX: number;
  heroZ: number;
  heroElevation: number;
  shrinePos: { x: number; z: number };
  shrineIgnited: boolean;
  extractionPos: { x: number; z: number };
  foes: Array<{ x: number; z: number; isBoss: boolean }>;
}

function toPath(pts: LevelPoint[]): string {
  if (pts.length === 0) return '';
  return `M ${pts.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' L ')} Z`;
}

const StaticArenaMapLayer = React.memo(({ layout }: { layout: HandcraftedLevelLayout }) => {
  const staticPaths = useMemo(() => {
    const islandPaths =
      layout.islandPolygons && layout.islandPolygons.length > 0
        ? layout.islandPolygons.map((poly) => toPath(poly))
        : null;
    const boundaryPath = islandPaths ? '' : toPath(layout.boundaryPolygon);
    const riverPaths = layout.riverZones.map((rv) => ({
      id: rv.id,
      d: toPath(rv.polygon),
    }));
    const elevationPaths = [...(layout.elevationZones ?? [])]
      .sort((a, b) => a.elevation - b.elevation)
      .map((ez) => ({
        id: ez.id,
        d: toPath(ez.polygon),
        isTier2: ez.elevation >= 1.75,
      }));
    const fissurePolylines = (layout.glitchFissures ?? []).map((gf) => ({
      id: gf.id,
      color: gf.color,
      points: gf.points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '),
    }));
    const bridgePaths = layout.bridgeSpans.map((br) => ({
      id: br.id,
      d: toPath(br.deckPolygon),
    }));
    const rampPaths = (layout.stairRamps ?? []).map((r) => {
      const dx = r.x2 - r.x1;
      const dy = r.y2 - r.y1;
      const len = Math.max(0.1, Math.hypot(dx, dy));
      const nx = -dy / len;
      const ny = dx / len;
      const w0 = getRampHalfWidthAtT(r, 0);
      const wMid = getRampHalfWidthAtT(r, 0.5);
      const w1 = getRampHalfWidthAtT(r, 1);
      const mx = (r.x1 + r.x2) * 0.5;
      const my = (r.y1 + r.y2) * 0.5;
      const pts: LevelPoint[] = [
        { x: r.x1 - nx * w0, y: r.y1 - ny * w0 },
        { x: mx - nx * wMid, y: my - ny * wMid },
        { x: r.x2 - nx * w1, y: r.y2 - ny * w1 },
        { x: r.x2 + nx * w1, y: r.y2 + ny * w1 },
        { x: mx + nx * wMid, y: my + ny * wMid },
        { x: r.x1 + nx * w0, y: r.y1 + ny * w0 },
      ];
      return {
        id: r.id,
        d: toPath(pts),
        fill: r.toElevation >= 1.75 ? '#FACC15' : '#38BDF8',
      };
    });
    const visibleObstacles = layout.obstacles
      .filter(
        (obs) =>
          !obs.visualHidden &&
          obs.role !== 'bridge_parapet' &&
          !obs.id.includes('_parapet') &&
          !obs.id.includes('_bridge_pillar_'),
      )
      .map((obs) => ({
        obs,
        polyPath: obs.shape === 'polygon' && obs.polygon ? toPath(obs.polygon) : '',
      }));

    return {
      islandPaths,
      boundaryPath,
      riverPaths,
      elevationPaths,
      fissurePolylines,
      bridgePaths,
      rampPaths,
      visibleObstacles,
    };
  }, [layout]);

  return (
    <>
      {/* Walkable Arena Silhouette(s) */}
      {staticPaths.islandPaths ? (
        staticPaths.islandPaths.map((d, idx) => (
          <path
            key={`island-${idx}`}
            d={d}
            fill="#1B162C"
            stroke="#7C3AED"
            strokeWidth={1.3}
          />
        ))
      ) : (
        <path
          d={staticPaths.boundaryPath}
          fill="#1B162C"
          stroke="#7C3AED"
          strokeWidth={1.3}
        />
      )}

      {/* Rivers */}
      {staticPaths.riverPaths.map((rv) => (
        <path
          key={rv.id}
          d={rv.d}
          fill="#0B2239"
          stroke="#22E5FF"
          strokeWidth={0.85}
          opacity={0.92}
        />
      ))}

      {/* Elevation Zones (Tier +1 Bastions & Tier +2 Spire Summits) */}
      {staticPaths.elevationPaths.map((ez) => (
        <path
          key={ez.id}
          d={ez.d}
          fill={ez.isTier2 ? '#4C1D95' : '#2D244E'}
          stroke={ez.isTier2 ? '#FACC15' : '#22E5FF'}
          strokeWidth={ez.isTier2 ? 1.15 : 0.95}
        />
      ))}

      {/* Glowing Glitch-Fissure Veins */}
      {staticPaths.fissurePolylines.map((gf) => (
        <polyline
          key={gf.id}
          points={gf.points}
          fill="none"
          stroke={gf.color}
          strokeWidth={1.15}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={0.62}
        />
      ))}

      {/* Angled & Axis-Aligned Bridges */}
      {staticPaths.bridgePaths.map((br) => (
        <path
          key={br.id}
          d={br.d}
          fill="#64748B"
          stroke="#E2E8F0"
          strokeWidth={0.85}
        />
      ))}

      {/* Flared Sculpted Stair Ramps */}
      {staticPaths.rampPaths.map((r) => (
        <path
          key={r.id}
          d={r.d}
          fill={r.fill}
          fillOpacity={0.82}
          stroke="#09090D"
          strokeWidth={0.5}
        />
      ))}

      {/* Scattered Mixed Hazards */}
      {layout.mistVents?.map((mv) => (
        <circle
          key={mv.id}
          cx={mv.x}
          cy={mv.y}
          r={mv.radius}
          fill="#84CC16"
          fillOpacity={0.22}
          stroke="#84CC16"
          strokeWidth={0.7}
          strokeOpacity={0.75}
        />
      ))}
      {layout.emberGrates?.map((eg) => (
        <rect
          key={eg.id}
          x={eg.x - eg.halfW}
          y={eg.y - eg.halfH}
          width={eg.halfW * 2}
          height={eg.halfH * 2}
          fill="#F97316"
          fillOpacity={0.35}
          stroke="#FB923C"
          strokeWidth={0.75}
        />
      ))}
      {layout.arcanePulseTraps?.map((ap) => (
        <circle
          key={ap.id}
          cx={ap.x}
          cy={ap.y}
          r={ap.radius}
          fill="#22E5FF"
          fillOpacity={0.14}
          stroke="#22E5FF"
          strokeWidth={0.75}
          strokeDasharray="2 1.5"
        />
      ))}

      {/* Obstacles */}
      {staticPaths.visibleObstacles.map(({ obs, polyPath }) => {
        if (obs.shape === 'circle' && obs.radius) {
          return (
            <circle
              key={obs.id}
              cx={obs.x}
              cy={obs.y}
              r={obs.radius}
              fill="#09090D"
              stroke="#475569"
              strokeWidth={0.6}
            />
          );
        }
        if (obs.shape === 'polygon' && polyPath) {
          return (
            <path
              key={obs.id}
              d={polyPath}
              fill="#09090D"
              stroke="#475569"
              strokeWidth={0.6}
            />
          );
        }
        return (
          <rect
            key={obs.id}
            x={obs.x - obs.halfW}
            y={obs.y - obs.halfH}
            width={obs.halfW * 2}
            height={obs.halfH * 2}
            fill="#09090D"
            stroke="#475569"
            strokeWidth={0.6}
          />
        );
      })}
    </>
  );
});

export const ArenaMinimap: React.FC<ArenaMinimapProps> = ({
  trackId,
  heroX,
  heroZ,
  heroElevation,
  shrinePos,
  shrineIgnited,
  extractionPos,
  foes,
}) => {
  const layout = useMemo(() => getLevelLayout(trackId), [trackId]);

  const bounds = useMemo(() => {
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const p of layout.boundaryPolygon) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    const pad = 4;
    return {
      x: minX - pad,
      y: minY - pad,
      w: Math.max(20, maxX - minX + pad * 2),
      h: Math.max(20, maxY - minY + pad * 2),
    };
  }, [layout]);

  const tierLabel =
    heroElevation >= 1.75 ? 'TIER +2' : heroElevation >= 0.65 ? 'TIER +1' : 'BASE';
  const tierColorClass =
    heroElevation >= 1.75
      ? 'text-[#FACC15]'
      : heroElevation >= 0.65
        ? 'text-[#22E5FF]'
        : 'text-[#94A3B8]';

  return (
    <div className="pointer-events-none hidden overflow-hidden rounded-xl border-2 border-[#09090D] bg-[#0B0814]/92 p-1.5 shadow-[4px_4px_0_#09090D] ring-1 ring-[#B347FF]/30 sm:block">
      <div className="mb-1 flex items-center justify-between px-1 font-mono text-[9px] font-bold tracking-wider text-[#C4B5FD]">
        <span className="truncate max-w-[118px]">{layout.arenaName.split('—')[0].trim()}</span>
        <span className={tierColorClass}>{tierLabel}</span>
      </div>
      <svg
        viewBox={`${bounds.x} ${bounds.y} ${bounds.w} ${bounds.h}`}
        className="h-[106px] w-[168px] rounded border border-[#1E1832] bg-[#06040B]"
        aria-label="Arena tactical minimap"
      >
        <StaticArenaMapLayer layout={layout} />

        {/* Risk Shrine & Extraction Arch */}
        <circle
          cx={shrinePos.x}
          cy={shrinePos.z}
          r={2.1}
          fill={shrineIgnited ? '#D946EF' : '#F43F5E'}
          stroke="#09090D"
          strokeWidth={0.6}
        />
        <rect
          x={extractionPos.x - 2.4}
          y={extractionPos.z - 1.5}
          width={4.8}
          height={3.0}
          rx={0.6}
          fill="#A855F7"
          stroke="#FAF5FF"
          strokeWidth={0.6}
        />

        {/* Hostiles */}
        {foes.map((f, idx) => (
          <circle
            key={idx}
            cx={f.x}
            cy={f.z}
            r={f.isBoss ? 2.5 : 1.1}
            fill={f.isBoss ? '#FF8A2B' : '#FB7185'}
            stroke="#09090D"
            strokeWidth={f.isBoss ? 0.7 : 0.3}
          />
        ))}

        {/* Hero Marker */}
        <circle
          cx={heroX}
          cy={heroZ}
          r={2.1}
          fill="#22E5FF"
          stroke="#09090D"
          strokeWidth={0.75}
        />
      </svg>
    </div>
  );
};
