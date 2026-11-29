import React from 'react';
import { projectIsometric } from '../../utils/gsMath';

/**
 * Shared SVG pattern definitions inspired by tactile architectural isometric ink-and-hatching illustrations.
 */
export const StudioSvgDefs: React.FC = () => (
  <defs>
    <pattern
      id="hatch-vermilion"
      width="8"
      height="8"
      patternUnits="userSpaceOnUse"
      patternTransform="rotate(45)"
    >
      <rect width="8" height="8" fill="var(--studio-surface)" />
      <line x1="0" y1="0" x2="0" y2="8" stroke="#DC5B3E" strokeWidth="3.2" />
    </pattern>

    <pattern
      id="hatch-cobalt"
      width="8"
      height="8"
      patternUnits="userSpaceOnUse"
      patternTransform="rotate(45)"
    >
      <rect width="8" height="8" fill="var(--studio-surface)" />
      <line x1="0" y1="0" x2="0" y2="8" stroke="#2563EB" strokeWidth="2.8" />
    </pattern>

    <pattern
      id="hatch-teal"
      width="8"
      height="8"
      patternUnits="userSpaceOnUse"
      patternTransform="rotate(45)"
    >
      <rect width="8" height="8" fill="var(--studio-surface)" />
      <line x1="0" y1="0" x2="0" y2="8" stroke="#0D9488" strokeWidth="2.8" />
    </pattern>

    <pattern
      id="hatch-amber"
      width="8"
      height="8"
      patternUnits="userSpaceOnUse"
      patternTransform="rotate(45)"
    >
      <rect width="8" height="8" fill="var(--studio-surface)" />
      <line x1="0" y1="0" x2="0" y2="8" stroke="#C67D1A" strokeWidth="2.8" />
    </pattern>

    <pattern
      id="hatch-subtle"
      width="7"
      height="7"
      patternUnits="userSpaceOnUse"
      patternTransform="rotate(-45)"
    >
      <line x1="0" y1="0" x2="0" y2="7" stroke="var(--studio-ink)" strokeOpacity="0.14" strokeWidth="1.5" />
    </pattern>

    <marker
      id="arrow-ink"
      viewBox="0 0 10 10"
      refX="8"
      refY="5"
      markerWidth="6"
      markerHeight="6"
      orient="auto-start-reverse"
    >
      <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="var(--studio-ink)" />
    </marker>

    <marker
      id="arrow-vermilion"
      viewBox="0 0 10 10"
      refX="8"
      refY="5"
      markerWidth="6"
      markerHeight="6"
      orient="auto-start-reverse"
    >
      <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="#DC5B3E" />
    </marker>

    <marker
      id="arrow-teal"
      viewBox="0 0 10 10"
      refX="8"
      refY="5"
      markerWidth="6"
      markerHeight="6"
      orient="auto-start-reverse"
    >
      <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="#0D9488" />
    </marker>

    <marker
      id="arrow-cobalt"
      viewBox="0 0 10 10"
      refX="8"
      refY="5"
      markerWidth="6"
      markerHeight="6"
      orient="auto-start-reverse"
    >
      <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="#2563EB" />
    </marker>
  </defs>
);

interface IsoBlockProps {
  x: number;
  y: number;
  z: number;
  dx: number;
  dy: number;
  dz: number;
  originX?: number;
  originY?: number;
  scale?: number;
  hatch?: 'vermilion' | 'cobalt' | 'teal' | 'amber' | 'subtle';
  topFill?: string;
  leftFill?: string;
  label?: string;
}

/**
 * Tactile isometric 3D block with solid ink left wall and hatched right wall.
 */
export const IsoBlock: React.FC<IsoBlockProps> = ({
  x,
  y,
  z,
  dx,
  dy,
  dz,
  originX = 360,
  originY = 270,
  scale = 1,
  hatch = 'vermilion',
  topFill = 'var(--studio-surface)',
  leftFill = '#22262C',
  label,
}) => {
  const p = (px: number, py: number, pz: number) =>
    projectIsometric({ x: px, y: py, z: pz }, originX, originY, scale);

  const t0 = p(x, y + dy, z);
  const t1 = p(x + dx, y + dy, z);
  const t2 = p(x + dx, y + dy, z + dz);
  const t3 = p(x, y + dy, z + dz);

  const b1 = p(x + dx, y, z);
  const b2 = p(x + dx, y, z + dz);
  const b3 = p(x, y, z + dz);

  const topPts = `${t0.x},${t0.y} ${t1.x},${t1.y} ${t2.x},${t2.y} ${t3.x},${t3.y}`;
  const leftPts = `${t3.x},${t3.y} ${t2.x},${t2.y} ${b2.x},${b2.y} ${b3.x},${b3.y}`;
  const rightPts = `${t2.x},${t2.y} ${t1.x},${t1.y} ${b1.x},${b1.y} ${b2.x},${b2.y}`;

  const labelPos = {
    x: (t3.x + t2.x + b2.x + b3.x) / 4,
    y: (t3.y + t2.y + b2.y + b3.y) / 4,
  };

  return (
    <g>
      <polygon
        points={leftPts}
        fill={leftFill}
        stroke="var(--studio-ink)"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <polygon
        points={rightPts}
        fill={`url(#hatch-${hatch})`}
        stroke="var(--studio-ink)"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <polygon
        points={topPts}
        fill={topFill}
        stroke="var(--studio-ink)"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {label && (
        <text
          x={labelPos.x}
          y={labelPos.y + 4}
          textAnchor="middle"
          fill="#F9F7F2"
          fontSize="11.5"
          fontWeight="600"
          className="font-mono"
        >
          {label}
        </text>
      )}
    </g>
  );
};

interface CalloutTagProps {
  ax: number;
  ay: number;
  tx: number;
  ty: number;
  text: string;
  tone?: 'dark' | 'vermilion' | 'teal' | 'cobalt' | 'amber';
  width?: number;
}

/**
 * Crisp annotation callout with circular anchor dot, leader line, and high-contrast label box.
 */
export const CalloutTag: React.FC<CalloutTagProps> = ({
  ax,
  ay,
  tx,
  ty,
  text,
  tone = 'dark',
  width,
}) => {
  const fills: Record<string, string> = {
    dark: '#22262C',
    vermilion: '#DC5B3E',
    teal: '#0D9488',
    cobalt: '#2563EB',
    amber: '#B97316',
  };
  const computedWidth = width ?? Math.max(76, text.length * 9.6 + 22);
  const boxX = tx - computedWidth / 2;
  const boxY = ty - 14;

  return (
    <g className="pointer-events-none">
      <line
        x1={ax}
        y1={ay}
        x2={tx}
        y2={ty}
        stroke={tone === 'dark' ? 'var(--studio-ink)' : fills[tone]}
        strokeWidth="1.5"
      />
      <circle
        cx={ax}
        cy={ay}
        r="3.5"
        fill={tone === 'dark' ? 'var(--studio-ink)' : fills[tone]}
      />
      <rect
        x={boxX}
        y={boxY}
        width={computedWidth}
        height="28"
        rx="6"
        fill={fills[tone]}
      />
      <text
        x={tx}
        y={ty + 4}
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="11.5"
        fontWeight="600"
      >
        {text}
      </text>
    </g>
  );
};

interface IsoCameraIconProps {
  cx: number;
  cy: number;
  angleDeg?: number;
  color?: string;
  label?: string;
  fovLength?: number;
  fovSpread?: number;
}

/**
 * Crisp 2D/Isometric Camera body with optical frustum cone.
 */
export const IsoCameraIcon: React.FC<IsoCameraIconProps> = ({
  cx,
  cy,
  angleDeg = 0,
  color = '#DC5B3E',
  label,
  fovLength = 78,
  fovSpread = 28,
}) => (
  <g transform={`translate(${cx}, ${cy}) rotate(${angleDeg})`}>
    <polygon
      points={`10,0 ${fovLength},${-fovSpread} ${fovLength},${fovSpread}`}
      fill={color}
      fillOpacity="0.11"
      stroke={color}
      strokeWidth="1.3"
      strokeDasharray="4 3"
    />
    <rect
      x="-14"
      y="-10"
      width="24"
      height="20"
      rx="4"
      fill="#22262C"
      stroke="var(--studio-ink)"
      strokeWidth="1.6"
    />
    <polygon
      points="10,-5 17,-9 17,9 10,5"
      fill={color}
      stroke="var(--studio-ink)"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <circle cx="-2" cy="0" r="3.5" fill={color} />
    {label && (
      <g transform={`rotate(${-angleDeg})`}>
        <text
          x="0"
          y="28"
          textAnchor="middle"
          fill="var(--studio-ink)"
          fontSize="11.5"
          fontWeight="700"
        >
          {label}
        </text>
      </g>
    )}
  </g>
);

export interface UnifiedSubjectProps {
  /** Render representation of the unified 2-tier Hero Pavilion (红顶双层示范亭) */
  mode?: 'iso' | 'elevation' | 'wireframe' | 'splats';
  /** Anchor X in SVG coordinates (bottom-center footprint) */
  originX?: number;
  /** Anchor Y in SVG coordinates (bottom-center footprint) */
  originY?: number;
  /** Uniform scale multiplier (1.0 ≈ 96px tall in iso, 78px tall in elevation) */
  scale?: number;
  /** Visual tint variation for lighting, alignment, or ghosting comparisons */
  tint?: 'default' | 'teal' | 'warm' | 'cool' | 'ghost';
  /** Switch stroke contrast for dark viewfinder/sensor backgrounds */
  darkBg?: boolean;
  /** Show the signature roof-corner landmark beacon P* */
  showLandmark?: boolean;
  /** Optional concise badge/caption drawn neatly below the plinth */
  label?: string;
}

/**
 * Unified Capture Subject — 「红顶双层示范建筑 (Hero Pavilion)」
 * Used consistently across Modules 01–05 so learners trace ONE unmistakable physical landmark
 * from initial RGB/LiDAR capture through camera calibration, SfM, 3DGS training, and diagnostics.
 * Signature visual anatomy:
 *   1. Stone plinth + Cobalt-hatched lower main pavilion body with dark recessed doorway & windows
 *   2. Stepped Vermilion-hatched upper lantern crown + dark roof capstone
 *   3. Optional roof landmark beacon P* at the spire corner
 */
export const UnifiedSubject: React.FC<UnifiedSubjectProps> = ({
  mode = 'iso',
  originX = 360,
  originY = 260,
  scale = 1,
  tint = 'default',
  darkBg = false,
  showLandmark = false,
  label,
}) => {
  const strokeInk = darkBg ? '#E2E8F0' : 'var(--studio-ink)';
  const baseHatch: 'cobalt' | 'teal' | 'amber' =
    tint === 'teal' ? 'teal' : tint === 'warm' ? 'amber' : 'cobalt';
  const crownHatch: 'vermilion' | 'amber' | 'cobalt' =
    tint === 'cool' ? 'cobalt' : tint === 'warm' ? 'amber' : 'vermilion';
  const leftWallFill =
    tint === 'warm'
      ? '#4A3525'
      : tint === 'cool'
        ? '#1E293B'
        : tint === 'ghost'
          ? 'none'
          : '#22262C';
  const roofFill =
    tint === 'warm'
      ? '#FEF3C7'
      : tint === 'cool'
        ? '#DBEAFE'
        : tint === 'ghost'
          ? 'none'
          : 'var(--studio-surface)';

  if (mode === 'elevation') {
    const bodyFill =
      tint === 'ghost'
        ? 'none'
        : tint === 'warm'
          ? '#FEF3C7'
          : tint === 'cool'
            ? '#DBEAFE'
            : darkBg
              ? '#2A3649'
              : '#E7E2D6';
    const crownFill =
      tint === 'ghost'
        ? 'none'
        : tint === 'cool'
          ? '#60A5FA'
          : tint === 'warm'
            ? '#F59E0B'
            : '#DC5B3E';
    const sideAccent =
      tint === 'teal' ? '#0D9488' : tint === 'warm' ? '#C67D1A' : '#2563EB';
    const strokeCol = tint === 'ghost' ? '#DC5B3E' : strokeInk;
    const dash = tint === 'ghost' ? '4 3' : undefined;

    return (
      <g transform={`translate(${originX}, ${originY}) scale(${scale})`}>
        {/* Stone plinth */}
        <rect
          x="-38"
          y="-6"
          width="76"
          height="6"
          rx="1.5"
          fill={tint === 'ghost' ? 'none' : darkBg ? '#475569' : '#22262C'}
          stroke={strokeCol}
          strokeWidth="1.4"
          strokeDasharray={dash}
        />
        {/* Lower main pavilion facade */}
        <rect
          x="-33"
          y="-44"
          width="66"
          height="38"
          fill={bodyFill}
          stroke={strokeCol}
          strokeWidth="1.8"
          strokeDasharray={dash}
        />
        {/* Subtle left/right architectural pilasters */}
        {tint !== 'ghost' && (
          <>
            <rect x="-33" y="-44" width="8" height="38" fill={sideAccent} fillOpacity={darkBg ? 0.45 : 0.25} />
            <rect x="25" y="-44" width="8" height="38" fill={sideAccent} fillOpacity={darkBg ? 0.45 : 0.25} />
            {/* Center recessed doorway */}
            <rect x="-7" y="-26" width="14" height="20" rx="1.5" fill={darkBg ? '#0F172A' : '#1B1F24'} />
            {/* Twin symmetric side windows */}
            <rect x="-22" y="-34" width="9" height="11" rx="1" fill={darkBg ? '#93C5FD' : '#2563EB'} fillOpacity="0.82" stroke={strokeCol} strokeWidth="1" />
            <rect x="13" y="-34" width="9" height="11" rx="1" fill={darkBg ? '#93C5FD' : '#2563EB'} fillOpacity="0.82" stroke={strokeCol} strokeWidth="1" />
          </>
        )}
        {/* Lower eave cornice overhang */}
        <rect
          x="-37"
          y="-48"
          width="74"
          height="5"
          rx="1"
          fill={tint === 'ghost' ? 'none' : darkBg ? '#334155' : '#22262C'}
          stroke={strokeCol}
          strokeWidth="1.4"
          strokeDasharray={dash}
        />
        {/* Upper stepped vermilion crown */}
        <rect
          x="-18"
          y="-72"
          width="36"
          height="24"
          fill={crownFill}
          fillOpacity={tint === 'ghost' ? 0 : darkBg ? 0.88 : 0.86}
          stroke={strokeCol}
          strokeWidth="1.8"
          strokeDasharray={dash}
        />
        {tint !== 'ghost' && (
          <rect x="-5" y="-65" width="10" height="11" rx="1" fill="#F9F7F2" stroke={strokeCol} strokeWidth="1" />
        )}
        {/* Upper capstone roof */}
        <polygon
          points="-22,-72 0,-80 22,-72"
          fill={tint === 'ghost' ? 'none' : darkBg ? '#F49A83' : '#1B1F24'}
          stroke={strokeCol}
          strokeWidth="1.6"
          strokeLinejoin="round"
          strokeDasharray={dash}
        />
        {/* Signature Roof Landmark P* */}
        {showLandmark && (
          <g>
            <circle cx="0" cy="-80" r="6" fill="#DC5B3E" fillOpacity="0.28" />
            <circle cx="0" cy="-80" r="3.4" fill="#DC5B3E" stroke="#FFF" strokeWidth="1.2" />
          </g>
        )}
        {label && (
          <text
            x="0"
            y="16"
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="700"
            fill={darkBg ? '#F2EFE9' : 'var(--studio-ink)'}
            className="font-mono"
          >
            {label}
          </text>
        )}
      </g>
    );
  }

  if (mode === 'wireframe') {
    const p = (px: number, py: number, pz: number) =>
      projectIsometric({ x: px, y: py, z: pz }, 0, 0, 1);
    const drawWireBox = (x: number, y: number, z: number, dx: number, dy: number, dz: number, color: string) => {
      const t0 = p(x, y + dy, z);
      const t1 = p(x + dx, y + dy, z);
      const t2 = p(x + dx, y + dy, z + dz);
      const t3 = p(x, y + dy, z + dz);
      const b1 = p(x + dx, y, z);
      const b2 = p(x + dx, y, z + dz);
      const b3 = p(x, y, z + dz);
      return (
        <g stroke={color} strokeWidth="1.6" strokeDasharray="4 3" fill="none" strokeLinejoin="round">
          <polygon points={`${t0.x},${t0.y} ${t1.x},${t1.y} ${t2.x},${t2.y} ${t3.x},${t3.y}`} />
          <polyline points={`${t3.x},${t3.y} ${b3.x},${b3.y} ${b2.x},${b2.y} ${b1.x},${b1.y} ${t1.x},${t1.y}`} />
          <line x1={t2.x} y1={t2.y} x2={b2.x} y2={b2.y} />
        </g>
      );
    };
    return (
      <g transform={`translate(${originX}, ${originY}) scale(${scale})`}>
        {drawWireBox(-28, 0, -26, 56, 38, 52, '#2563EB')}
        {drawWireBox(-15, 38, -14, 30, 26, 28, '#DC5B3E')}
        {showLandmark && (
          <circle cx="0" cy="-78" r="4.2" fill="#DC5B3E" stroke="#FFF" strokeWidth="1.2" />
        )}
      </g>
    );
  }

  if (mode === 'splats') {
    // 3DGS Gaussian-ellipse splat rendering of the EXACT same 2-tier Cobalt-Body + Vermilion-Crown Pavilion
    const lowerSplats = [
      { cx: -26, cy: -14, rx: 16, ry: 11, rot: -24, c: '#22262C' },
      { cx: -10, cy: -6, rx: 17, ry: 11, rot: -18, c: '#2563EB' },
      { cx: 10, cy: -6, rx: 17, ry: 11, rot: 22, c: '#2563EB' },
      { cx: 26, cy: -15, rx: 15, ry: 11, rot: 26, c: '#0D9488' },
      { cx: -22, cy: -28, rx: 16, ry: 10, rot: -20, c: '#22262C' },
      { cx: 0, cy: -24, rx: 19, ry: 11, rot: 0, c: '#2563EB' },
      { cx: 22, cy: -28, rx: 16, ry: 10, rot: 20, c: '#2563EB' },
      { cx: 0, cy: -38, rx: 24, ry: 11, rot: 0, c: '#93C5FD' },
    ];
    const crownSplats = [
      { cx: -11, cy: -52, rx: 12, ry: 9, rot: -22, c: '#22262C' },
      { cx: 11, cy: -52, rx: 12, ry: 9, rot: 22, c: '#DC5B3E' },
      { cx: 0, cy: -60, rx: 15, ry: 9, rot: 0, c: '#DC5B3E' },
      { cx: 0, cy: -69, rx: 13, ry: 7, rot: 0, c: '#F49A83' },
    ];
    return (
      <g transform={`translate(${originX}, ${originY}) scale(${scale})`}>
        {lowerSplats.map((s, i) => (
          <ellipse
            key={`l-${i}`}
            cx={s.cx}
            cy={s.cy}
            rx={s.rx}
            ry={s.ry}
            transform={`rotate(${s.rot} ${s.cx} ${s.cy})`}
            fill={s.c}
            fillOpacity="0.62"
            stroke={s.c}
            strokeWidth="1.2"
          />
        ))}
        {crownSplats.map((s, i) => (
          <ellipse
            key={`c-${i}`}
            cx={s.cx}
            cy={s.cy}
            rx={s.rx}
            ry={s.ry}
            transform={`rotate(${s.rot} ${s.cx} ${s.cy})`}
            fill={s.c}
            fillOpacity="0.72"
            stroke="#DC5B3E"
            strokeWidth="1.2"
          />
        ))}
        {showLandmark && (
          <circle cx="0" cy="-76" r="4.2" fill="#DC5B3E" stroke="#FFF" strokeWidth="1.3" />
        )}
        {label && (
          <text
            x="0"
            y="24"
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="700"
            fill="var(--studio-ink)"
            className="font-mono"
          >
            {label}
          </text>
        )}
      </g>
    );
  }

  // Default mode === 'iso': Crisp 3D Isometric 2-Tier Hero Pavilion (Cobalt Base + Vermilion Crown)
  const p = (px: number, py: number, pz: number) =>
    projectIsometric({ x: px, y: py, z: pz }, 0, 0, 1);

  // Architectural doorway on the front-left dark wall (z = +26, x = -8..+8, y = 0..20)
  const d0 = p(-8, 20, 26);
  const d1 = p(8, 20, 26);
  const d2 = p(8, 0, 26);
  const d3 = p(-8, 0, 26);
  // Twin crisp windows on the right hatched facade (x = +28, z = -14..-2 & +4..+16, y = 16..28)
  const wA0 = p(28, 28, -14);
  const wA1 = p(28, 28, -2);
  const wA2 = p(28, 16, -2);
  const wA3 = p(28, 16, -14);
  const wB0 = p(28, 28, 4);
  const wB1 = p(28, 28, 16);
  const wB2 = p(28, 16, 16);
  const wB3 = p(28, 16, 4);
  // Roof landmark P* sitting directly at the peak center of the upper crown roof
  const peakPt = p(0, 66, 0);

  return (
    <g transform={`translate(${originX}, ${originY}) scale(${scale})`}>
      {/* Ground stone plinth */}
      <IsoBlock
        x={-32}
        y={-5}
        z={-30}
        dx={64}
        dy={5}
        dz={60}
        originX={0}
        originY={0}
        hatch="subtle"
        leftFill="#1B1F24"
        topFill="#DFD9CC"
      />
      {/* Lower Main Pavilion Body (Cobalt/Teal Hatched Right Wall + Deep Ink Left Wall) */}
      <IsoBlock
        x={-28}
        y={0}
        z={-26}
        dx={56}
        dy={38}
        dz={52}
        originX={0}
        originY={0}
        hatch={baseHatch}
        leftFill={leftWallFill}
        topFill={roofFill}
      />
      {/* Recessed Doorway & Side Windows giving unmistakable architectural identity */}
      {tint !== 'ghost' && (
        <>
          <polygon
            points={`${d0.x},${d0.y} ${d1.x},${d1.y} ${d2.x},${d2.y} ${d3.x},${d3.y}`}
            fill="#F4F1EA"
            fillOpacity="0.88"
            stroke="var(--studio-ink)"
            strokeWidth="1.2"
          />
          <polygon
            points={`${wA0.x},${wA0.y} ${wA1.x},${wA1.y} ${wA2.x},${wA2.y} ${wA3.x},${wA3.y}`}
            fill="#1B1F24"
            fillOpacity="0.85"
            stroke="var(--studio-ink)"
            strokeWidth="1"
          />
          <polygon
            points={`${wB0.x},${wB0.y} ${wB1.x},${wB1.y} ${wB2.x},${wB2.y} ${wB3.x},${wB3.y}`}
            fill="#1B1F24"
            fillOpacity="0.85"
            stroke="var(--studio-ink)"
            strokeWidth="1"
          />
        </>
      )}
      {/* Upper Stepped Red Crown / Lantern Tier */}
      <IsoBlock
        x={-15}
        y={38}
        z={-14}
        dx={30}
        dy={26}
        dz={28}
        originX={0}
        originY={0}
        hatch={crownHatch}
        leftFill={tint === 'warm' ? '#7C2D12' : '#9F2B16'}
        topFill={tint === 'cool' ? '#DBEAFE' : '#FBEAE4'}
      />
      {/* Capstone spire trim */}
      <IsoBlock
        x={-6}
        y={64}
        z={-6}
        dx={12}
        dy={4}
        dz={12}
        originX={0}
        originY={0}
        hatch="vermilion"
        leftFill="#1B1F24"
        topFill="#DC5B3E"
      />
      {/* Optional Roof Landmark Beacon P* */}
      {showLandmark && (
        <g>
          <circle cx={peakPt.x} cy={peakPt.y - 4} r="8" fill="#DC5B3E" fillOpacity="0.22" />
          <circle cx={peakPt.x} cy={peakPt.y - 4} r="4.2" fill="#DC5B3E" stroke="#FFF" strokeWidth="1.4" />
        </g>
      )}
      {label && (
        <g>
          <rect x="-42" y="25" width="84" height="20" rx="5" fill="#1B1F24" />
          <text
            x="0"
            y="39"
            textAnchor="middle"
            fontSize="10.2"
            fontWeight="700"
            fill="#F9F7F2"
            className="font-mono"
          >
            {label}
          </text>
        </g>
      )}
    </g>
  );
};
