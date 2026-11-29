import React from 'react';
import { alphaBlendSplats, computeSplat2DEllipse } from '../../utils/gsMath';
import {
  lerp,
  projectPoint3D,
  sampleTimeline,
  smoothstep,
  stepWeight,
} from '../../utils/scene3d';
import { CalloutTag, IsoBlock } from './SvgPrimitives';
import type { LiveVisualProps } from './AcquisitionVisuals';

/**
 * Lesson 03-1: 3D Gaussian Anatomy (59 Parameters)
 * Continuous Choreography: One persistent rotatable 3D Gaussian Ellipsoid glides & morphs across all 5 steps!
 */
export const GaussianAnatomyVisual: React.FC<LiveVisualProps> = ({
  smoothStep,
  controlValue,
  time,
  orbitYaw,
  orbitPitch,
}) => {
  const w0 = stepWeight(smoothStep, 0);
  const w1 = stepWeight(smoothStep, 1);
  const w2 = stepWeight(smoothStep, 2);
  const w3 = stepWeight(smoothStep, 3);
  const w4 = stepWeight(smoothStep, 4);

  const yaw = orbitYaw + time * 0.45;
  const pitch = orbitPitch;

  // Persistent Hero 3D Gaussian Ellipsoid position & shape track across all 5 steps!
  const heroCx = sampleTimeline(smoothStep, [122, 588, 360, 360, 360]);
  const heroCy = sampleTimeline(smoothStep, [218, 222, 212, 225, 265]);
  const ratio = w2 > 0.05 ? controlValue || 3.5 : 2.6;
  const targetRx = Math.min(176, 48 + ratio * 16);
  const targetRy = Math.max(15, 72 / Math.sqrt(ratio));

  const heroRx = sampleTimeline(smoothStep, [54, 78, targetRx, 34, 76]);
  const heroRy = sampleTimeline(smoothStep, [30, 32, targetRy, 34, 76]);
  const heroRot = sampleTimeline(smoothStep, [
    -24 + Math.sin(time * 1.4) * 8,
    -32 + Math.sin(time * 1.6) * 10,
    -18 + Math.sin(yaw) * 18,
    0,
    0,
  ]);
  const heroOpacity = 1 - w3 * 0.92;

  // Projected 3D Principal Axes on the persistent ellipsoid
  const axisScale = sampleTimeline(smoothStep, [0.55, 0.72, 1.0, 0.0, 0.78]);
  const axO = projectPoint3D({ x: 0, y: 0, z: 0 }, yaw, pitch, heroCx, heroCy, 190, 4.6);
  const axX = projectPoint3D({ x: 1.55 * axisScale, y: 0, z: 0 }, yaw, pitch, heroCx, heroCy, 190, 4.6);
  const axY = projectPoint3D({ x: 0, y: 0.8 * axisScale, z: 0 }, yaw, pitch, heroCx, heroCy, 190, 4.6);
  const axZ = projectPoint3D({ x: 0, y: 0, z: 0.75 * axisScale }, yaw, pitch, heroCx, heroCy, 190, 4.6);

  // Step 0 parameter stack bars (shifted right to share stage harmoniously with floating 3D Gaussian!)
  const stacks = [
    { x: 248, label: 'μ (3)', sub: '位置', h: 30, hatch: 'cobalt' as const },
    { x: 342, label: 's (3)', sub: '缩放', h: 32, hatch: 'teal' as const },
    { x: 436, label: 'q (4)', sub: '旋转', h: 38, hatch: 'amber' as const },
    { x: 526, label: 'α (1)', sub: '透明度', h: 22, hatch: 'cobalt' as const },
    { x: 626, label: 'SH (48)', sub: '占 81%!', h: 146, hatch: 'vermilion' as const },
  ];

  // Step 2 Anisotropy classification
  const anisoDesc =
    ratio < 1.8
      ? '近似球体 (适合树冠/初始态)'
      : ratio < 5.2
        ? '扁平盘片 Surfel (最适合墙面与桌面)'
        : '极细针刺 (适合电线，但易引发拉丝伪影)';

  // Step 3 Live sweeping sampling ray across Gaussian bell curve (-2.5σ .. +2.5σ)
  const curvePts = Array.from({ length: 41 })
    .map((_, i) => {
      const u = -2.5 + (i / 40) * 5;
      const g = Math.exp(-0.5 * u * u);
      return `${(140 + i * 11).toFixed(1)},${(305 - g * 165).toFixed(1)}`;
    })
    .join(' ');
  const sampleU = Math.sin(time * 1.55) * 2.25;
  const sampleG = Math.exp(-0.5 * sampleU * sampleU);
  const sampleX = 360 + (sampleU / 2.5) * 220;
  const sampleY = 305 - sampleG * 165;

  // Step 4 View-dependent SH specular highlight (interactive slider + subtle continuous orbit)
  const angle = w4 > 0.05 ? controlValue + Math.sin(time * 1.2) * 8 : 15;
  const rad = ((angle - 90) * Math.PI) / 180;
  const camX = 360 + Math.cos(rad) * 165;
  const camY = 265 + Math.sin(rad) * 140;
  const specIntensity = Math.max(0.15, Math.cos(((angle - 20) * Math.PI) / 90));
  const highlightOffsetX = -angle * 0.45;

  return (
    <g>
      {/* STEP 0: 59-Dim Isometric Parameter Bars */}
      {w0 > 0.01 && (
        <g opacity={w0}>
          <line x1="176" y1="218" x2="218" y2="218" stroke="#DC5B3E" strokeWidth="2.2" className="anim-flow" markerEnd="url(#arrow-vermilion)" />
          <text x="122" y="294" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="var(--studio-ink)">单颗 3D 高斯</text>
          <text x="122" y="312" textAnchor="middle" fontSize="10.5" fill="var(--studio-ink-muted)" className="font-mono">拖拽可旋转</text>
          {stacks.map((s, idx) => {
            const breathe = Math.sin(time * 2.4 + idx * 0.7) * 3;
            const curH = s.h + breathe;
            return (
              <g key={s.label}>
                <IsoBlock x={-23} y={0} z={-23} dx={46} dy={curH} dz={46} originX={s.x} originY={312} hatch={s.hatch} />
                <text
                  x={s.x}
                  y={312 - curH - 28}
                  textAnchor="middle"
                  fontSize="11.5"
                  fontWeight="700"
                  fill={s.hatch === 'vermilion' ? '#DC5B3E' : 'var(--studio-ink)'}
                  className="font-mono"
                >
                  {s.label}
                </text>
                <text x={s.x} y={358} textAnchor="middle" fontSize="11.5" fontWeight="700" fill="var(--studio-ink)">{s.sub}</text>
              </g>
            );
          })}
          <CalloutTag ax={652} ay={192} tx={482} ty={82} text="总计 59 维 float32 / 颗高斯" tone="vermilion" width={206} />
        </g>
      )}

      {/* STEP 1: Unit Sphere -> Scale S -> Rotate R(q) -> Persistent Hero Ellipsoid (with Live Morphing Ghost!) */}
      {w1 > 0.01 && (() => {
        const mT = (time * 0.45) % 1;
        const ghostX = mT < 0.5 ? lerp(135, 355, mT * 2) : lerp(355, 588, (mT - 0.5) * 2);
        const ghostRx = mT < 0.5 ? lerp(54, 82, mT * 2) : lerp(82, 78, (mT - 0.5) * 2);
        const ghostRy = mT < 0.5 ? lerp(54, 34, mT * 2) : lerp(34, 32, (mT - 0.5) * 2);
        const ghostRot = mT < 0.5 ? 0 : lerp(0, -32, (mT - 0.5) * 2);
        return (
          <g opacity={w1}>
            <circle cx="135" cy="222" r="54" fill="var(--studio-surface)" stroke="var(--studio-ink)" strokeWidth="2" />
            <ellipse cx="135" cy="222" rx="54" ry="18" fill="none" stroke="var(--studio-ink)" strokeDasharray="4 3" />
            <text x="135" y="305" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--studio-ink)">1. 单位球体</text>

            <line x1="200" y1="222" x2="255" y2="222" stroke="#0D9488" strokeWidth="2.4" className="anim-flow" markerEnd="url(#arrow-teal)" />
            <text x="228" y="208" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#0D9488" className="font-mono">× S</text>

            <ellipse
              cx="355"
              cy="222"
              rx={82}
              ry={34}
              fill="url(#hatch-teal)"
              stroke="var(--studio-ink)"
              strokeWidth="2"
            />
            <line x1="273" y1="222" x2="437" y2="222" stroke="#0D9488" strokeWidth="1.8" />
            <line x1="355" y1="188" x2="355" y2="256" stroke="#2563EB" strokeWidth="1.8" />
            <text x="355" y="305" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--studio-ink)">2. 轴向拉伸 exp(s)</text>

            <line x1="448" y1="222" x2="500" y2="222" stroke="#DC5B3E" strokeWidth="2.4" className="anim-flow" markerEnd="url(#arrow-vermilion)" />
            <text x="474" y="208" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#DC5B3E" className="font-mono">× R(q)</text>
            <text x="588" y="305" textAnchor="middle" fontSize="12" fontWeight="700" fill="#DC5B3E">3. Σ = R S Sᵀ Rᵀ</text>

            {/* Live continuous transformation ghost: Sphere -> Stretched -> Rotated Ellipsoid */}
            <ellipse
              cx={ghostX}
              cy="222"
              rx={ghostRx}
              ry={ghostRy}
              transform={`rotate(${ghostRot} ${ghostX} 222)`}
              fill="none"
              stroke="#DC5B3E"
              strokeWidth="2.4"
              strokeDasharray="6 4"
              strokeOpacity="0.85"
            />
          </g>
        );
      })()}

      {/* STEP 2: Interactive Anisotropy Labels */}
      {w2 > 0.01 && (
        <g opacity={w2}>
          <CalloutTag ax={360} ay={212} tx={360} ty={82} text={`各向异性纵横比 = ${ratio.toFixed(1)} : 1 (可拖拽旋转)`} tone="vermilion" width={262} />
          <CalloutTag ax={360} ay={275} tx={360} ty={368} text={anisoDesc} tone={ratio >= 5.2 ? 'amber' : 'teal'} width={285} />
        </g>
      )}

      {/* STEP 3: Live Gaussian Bell Falloff Rising Directly from Ellipsoid Cross-Section + Sweeping Ray */}
      {w3 > 0.01 && (
        <g opacity={w3}>
          {/* Ghosted 2D ellipsoid base cross-section at y=305 showing exact origin of the 1D bell profile */}
          <ellipse cx="360" cy="305" rx="220" ry="18" fill="#DC5B3E" fillOpacity="0.12" stroke="#DC5B3E" strokeOpacity="0.45" strokeDasharray="5 4" />
          <line x1="115" y1="305" x2="610" y2="305" stroke="var(--studio-ink)" strokeWidth="2" />
          <line x1="360" y1="305" x2="360" y2="110" stroke="var(--studio-ink)" strokeOpacity="0.35" strokeDasharray="4 4" />
          <polygon points={`140,305 ${curvePts} 580,305`} fill="url(#hatch-vermilion)" fillOpacity="0.42" />
          <polyline points={curvePts} fill="none" stroke="#DC5B3E" strokeWidth="3" />

          {/* Animated sweeping sample ray */}
          <line x1={sampleX} y1="305" x2={sampleX} y2={sampleY} stroke="#0D9488" strokeWidth="2.4" strokeDasharray="4 3" />
          <circle cx={sampleX} cy={sampleY} r="7" fill="#0D9488" stroke="#FFF" strokeWidth="2" />

          {/* Synchronized 2D Splat Opacity Preview Card */}
          <rect x="86" y="92" width="144" height="92" rx="10" fill="#1B1F24" stroke="var(--studio-ink)" strokeWidth="1.6" />
          <text x="158" y="114" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#CBD5E1">实时采样不透明度</text>
          <circle cx="158" cy="144" r="20" fill="#DC5B3E" fillOpacity={0.1 + sampleG * 0.85} stroke="#DC5B3E" strokeWidth="1.4" />
          <text x="158" y="175" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#2DD4BF" className="font-mono">
            α(x) = {(sampleG * 0.92).toFixed(2)}
          </text>

          <circle cx="360" cy="140" r="5" fill="#DC5B3E" />
          <text x="360" y="330" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="var(--studio-ink)" className="font-mono">中心 μ</text>
          <text x="200" y="330" textAnchor="middle" fontSize="11" fill="var(--studio-ink-muted)" className="font-mono">-3σ (截断)</text>
          <text x="520" y="330" textAnchor="middle" fontSize="11" fill="var(--studio-ink-muted)" className="font-mono">+3σ (截断)</text>

          <CalloutTag ax={360} ay={140} tx={525} ty={115} text="峰值 α = sigmoid(o)" tone="vermilion" width={165} />
          <CalloutTag ax={450} ay={250} tx={548} ty={230} text="边缘软衰减无缝融合" tone="teal" width={155} />
        </g>
      )}

      {/* STEP 4: View-Dependent SH Specular Orbit */}
      {w4 > 0.01 && (
        <g opacity={w4}>
          <path d="M 215 190 A 165 140 0 0 1 505 190" fill="none" stroke="var(--studio-ink)" strokeOpacity="0.25" strokeWidth="1.6" strokeDasharray="5 4" />
          <line x1={camX} y1={camY} x2="360" y2="265" stroke="#DC5B3E" strokeWidth="2.2" className="anim-flow-reverse" />
          <circle cx={camX} cy={camY} r="10" fill="#1B1F24" stroke="#DC5B3E" strokeWidth="2.5" />
          <CalloutTag ax={camX} ay={camY} tx={camX > 360 ? 575 : 145} ty={104} text={`观察角 ${Math.round(angle)}° · SH 高光 ${Math.round(specIntensity * 100)}%`} tone="vermilion" width={218} />
          <CalloutTag ax={360} ay={341} tx={360} ty={382} text="同一颗高斯在不同视角下呈现不同金属高光" tone="dark" width={280} />
        </g>
      )}

      {/* PERSISTENT ROTATABLE 3D GAUSSIAN ELLIPSOID — Smoothly glides & transforms across ALL 5 steps! */}
      {heroOpacity > 0.02 && (
        <g opacity={heroOpacity}>
          <g transform={`translate(${heroCx}, ${heroCy}) rotate(${heroRot})`}>
            <ellipse
              cx="0"
              cy="0"
              rx={heroRx * 1.2}
              ry={heroRy * 1.2}
              fill={w4 > 0.5 ? '#2563EB' : '#DC5B3E'}
              fillOpacity="0.11"
              stroke={w4 > 0.5 ? '#2563EB' : '#DC5B3E'}
              strokeWidth="1.2"
              strokeDasharray="5 4"
            />
            <ellipse
              cx="0"
              cy="0"
              rx={heroRx}
              ry={heroRy}
              fill={w4 > 0.5 ? '#2563EB' : 'url(#hatch-vermilion)'}
              fillOpacity={w4 > 0.5 ? 0.42 : 1}
              stroke="var(--studio-ink)"
              strokeWidth="2.3"
            />
            <ellipse
              cx="0"
              cy="0"
              rx={heroRx * 0.58}
              ry={heroRy * 0.58}
              fill={w4 > 0.5 ? '#2563EB' : 'var(--studio-surface)'}
              fillOpacity={w4 > 0.5 ? 0.5 : 0.78}
              stroke={w4 > 0.5 ? '#93C5FD' : '#DC5B3E'}
              strokeWidth="1.4"
            />
          </g>

          {/* Dynamic SH Specular Highlight gliding on the Persistent Sphere in Step 4 */}
          {w4 > 0.1 && (
            <ellipse
              cx={heroCx + highlightOffsetX}
              cy={heroCy - 18}
              rx={26 * specIntensity + 10}
              ry={18 * specIntensity + 7}
              fill="#FDFCFA"
              fillOpacity={(0.25 + specIntensity * 0.72) * w4}
              stroke="#DC5B3E"
              strokeWidth="1.5"
              opacity={w4}
            />
          )}

          {/* Live 3D Rotatable Principal Axes Overlay (Steps 0, 1, 2) */}
          {axisScale > 0.05 && w4 < 0.6 && (
            <g opacity={1 - w4}>
              <line x1={axO.x} y1={axO.y} x2={axX.x} y2={axX.y} stroke="#DC5B3E" strokeWidth="2.2" />
              <line x1={axO.x} y1={axO.y} x2={axY.x} y2={axY.y} stroke="#0D9488" strokeWidth="2.2" />
              <line x1={axO.x} y1={axO.y} x2={axZ.x} y2={axZ.y} stroke="#2563EB" strokeWidth="2.2" />
              <circle cx={axO.x} cy={axO.y} r="4.5" fill="#1B1F24" stroke="#FFF" strokeWidth="1.2" />
            </g>
          )}
        </g>
      )}
    </g>
  );
};

/**
 * Lesson 03-2: EWA Splatting & Tile-Based Differentiable Rasterization
 * Continuous Choreography: Projected 2D Splat zooms into 16x16 GPU Tile Grid -> Streams into Animated Radix Sort -> Flows into Alpha Blending Ray & Backward Wave!
 */
export const RasterizationVisual: React.FC<LiveVisualProps> = ({
  smoothStep,
  controlValue,
  time,
  orbitYaw,
}) => {
  const w0 = stepWeight(smoothStep, 0);
  const w1 = stepWeight(smoothStep, 1);
  const w2 = stepWeight(smoothStep, 2);
  const w3 = stepWeight(smoothStep, 3);
  const w4 = stepWeight(smoothStep, 4);

  // Persistent Projected 2D Splat glides smoothly from Step 0 Screen Plane -> Step 1 GPU Tile Grid!
  const splatOpacity = Math.max(w0, w1);
  const splatX = lerp(320, 322, Math.max(0, Math.min(1, smoothStep)));
  const splatY = lerp(224, 236, Math.max(0, Math.min(1, smoothStep)));
  const splatRx = lerp(18, 78, Math.max(0, Math.min(1, smoothStep)));
  const splatRy = lerp(44, 48, Math.max(0, Math.min(1, smoothStep)));
  const splatRot = lerp(-10, -14, Math.max(0, Math.min(1, smoothStep)));

  // Step 0 rotating 3D ellipsoid -> real 2D EWA covariance [[a, b], [b, c]] + 0.3I anti-aliasing
  const ellipRot = -25 + Math.sin(time * 1.4 + orbitYaw) * 18;
  const ellipRad = (ellipRot * Math.PI) / 180;
  const cosE = Math.cos(ellipRad);
  const sinE = Math.sin(ellipRad);
  // Rotate canonical 2D variances (varU=28 px^2, varV=6.5 px^2) + EWA +0.3I low-pass filter
  const covA = 28 * cosE * cosE + 6.5 * sinE * sinE + 0.3;
  const covB = (28 - 6.5) * cosE * sinE;
  const covC = 28 * sinE * sinE + 6.5 * cosE * cosE + 0.3;
  const ewa2d = computeSplat2DEllipse(covA, covB, covC);
  const ewaRadiusPx = Math.ceil(3 * ewa2d.rx);

  // Step 1 live GPU tile scanner sweeping across the 5 touched tiles
  const touchedOrder = ['1-1', '2-1', '1-2', '2-2', '3-2'];
  const touchedTiles = new Set(touchedOrder);
  const activeTileKey = touchedOrder[Math.floor(time * 2.2) % touchedOrder.length];

  // Step 2 live animated Radix Sort card interpolation (smoothly cycles unsorted -> sorted -> hold -> reset)
  const sortCycle = (time * 0.42) % 2.4;
  const sortT = sortCycle < 1 ? smoothstep(0.1, 0.9, sortCycle) : sortCycle < 2.0 ? 1 : 1 - smoothstep(2.0, 2.4, sortCycle);
  const sortCards = [
    { id: 'c0', tile: 'T04', z: '4.2m', c: '#2563EB', fromIdx: 0, toIdx: 3 },
    { id: 'c1', tile: 'T01', z: '3.1m', c: '#DC5B3E', fromIdx: 1, toIdx: 1 },
    { id: 'c2', tile: 'T04', z: '1.3m', c: '#2563EB', fromIdx: 2, toIdx: 2 },
    { id: 'c3', tile: 'T01', z: '1.1m', c: '#DC5B3E', fromIdx: 3, toIdx: 0 },
  ];

  // Step 3 live photon alpha blending
  const a1 = w3 > 0.05 ? controlValue || 0.6 : 0.6;
  const layers = [
    { name: '高斯 1 (红)', color: [220, 91, 62] as [number, number, number], hex: '#DC5B3E', alpha: a1 },
    { name: '高斯 2 (青)', color: [13, 148, 136] as [number, number, number], hex: '#0D9488', alpha: 0.7 },
    { name: '高斯 3 (蓝)', color: [37, 99, 235] as [number, number, number], hex: '#2563EB', alpha: 0.8 },
  ];
  const res = alphaBlendSplats(
    layers.map((l) => ({ color: l.color, alpha: l.alpha })),
    [244, 241, 234]
  );
  const outHex = `rgb(${Math.round(res.color[0])}, ${Math.round(res.color[1])}, ${Math.round(res.color[2])})`;
  const tValues = [1.0, 1 - a1, (1 - a1) * 0.3];
  const photonProgress = (time * 0.55) % 1;
  const photonX = 72 + photonProgress * 485;

  // Step 4 forward teal wave -> Early-Stop bounce -> backward vermilion gradient wave!
  // Exact α=[0.85, 0.94, 0.99] => T=[1.000, 0.150, 0.009, 0.00009 < 1e-4 Early Stop!]
  const step4Alphas = [0.85, 0.94, 0.99, 0.8, 0.75];
  const step4TBefore: number[] = [];
  let runningT = 1.0;
  for (let i = 0; i < step4Alphas.length; i++) {
    step4TBefore.push(runningT);
    runningT *= 1 - step4Alphas[i];
  }
  const step4Blend = alphaBlendSplats(
    step4Alphas.map((a) => ({ color: [1, 1, 1] as [number, number, number], alpha: a })),
    [0, 0, 0],
    0.0001
  );
  const waveCycle = (time * 0.85) % 2; // 0..1 forward, 1..2 backward
  const isForward = waveCycle < 1;
  const waveActiveIdx = isForward ? Math.min(2, Math.floor(waveCycle * 3.3)) : Math.max(0, 2 - Math.floor((waveCycle - 1) * 3.3));

  return (
    <g>
      {/* STEP 0: 3D Ellipsoid -> Jacobian Projection onto 2D Plane */}
      {w0 > 0.01 && (
        <g opacity={w0}>
          <circle cx="110" cy="225" r="7" fill="#1B1F24" />
          <text x="110" y="250" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="var(--studio-ink)">光心 O</text>
          <line x1="110" y1="225" x2="540" y2="140" stroke="#2563EB" strokeOpacity="0.45" className="anim-flow-reverse" />
          <line x1="110" y1="225" x2="540" y2="310" stroke="#2563EB" strokeOpacity="0.45" className="anim-flow-reverse" />
          <polygon points="295,120 345,148 345,326 295,298" fill="var(--studio-surface)" stroke="var(--studio-ink)" strokeWidth="2.2" />
          <text x="320" y="350" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#DC5B3E">2D 屏幕椭圆 Σ&apos;</text>
          <g transform={`translate(530, 224) rotate(${ellipRot})`}>
            <ellipse cx="0" cy="0" rx="76" ry="42" fill="url(#hatch-cobalt)" stroke="var(--studio-ink)" strokeWidth="2.2" />
            <circle cx="0" cy="0" r="4.5" fill="#2563EB" />
          </g>
          <text x="530" y="314" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#2563EB">3D 高斯椭球 Σ</text>
          {/* Live EWA eigenvalue & 3-sigma bounding radius readout */}
          <rect x="404" y="340" width="286" height="58" rx="9" fill="#1B1F24" stroke="#2563EB" strokeWidth="1.6" />
          <text x="547" y="362" textAnchor="middle" fontSize="10.2" fontWeight="700" fill="#2DD4BF" className="font-mono">
            λ_max={(ewa2d.rx * ewa2d.rx).toFixed(1)}px² → 3σ 半径 r = ceil(3√λ) = {ewaRadiusPx}px
          </text>
          <text x="547" y="382" textAnchor="middle" fontSize="9.4" fill="#9BA3AE" className="font-mono">
            视锥雅可比钳位: t_x ∈ ±1.3·tan(fov/2)·t_z
          </text>
          <CalloutTag ax={320} ay={176} tx={430} ty={92} text="Σ' = (J R_w2c Σ R_w2cᵀ Jᵀ)[:2,:2] + 0.3I" tone="dark" width={276} />
        </g>
      )}

      {/* STEP 1: 16x16 GPU Tile Grid Expanding Around Persistent 2D Splat */}
      {w1 > 0.01 && (
        <g opacity={w1}>
          {Array.from({ length: 4 }).map((_, r) =>
            Array.from({ length: 6 }).map((__, c) => {
              const key = `${c}-${r}`;
              const hit = touchedTiles.has(key);
              const isScan = key === activeTileKey;
              return (
                <g key={key}>
                  <rect
                    x={162 + c * 64}
                    y={104 + r * 64}
                    width="64"
                    height="64"
                    fill={isScan ? '#DC5B3E' : hit ? '#FAE8E2' : 'var(--studio-surface)'}
                    fillOpacity={isScan ? 0.32 : 1}
                    stroke={isScan ? '#DC5B3E' : 'var(--studio-ink)'}
                    strokeOpacity={hit ? 0.9 : 0.3}
                    strokeWidth={isScan ? 2.6 : hit ? 1.8 : 1}
                  />
                  <text
                    x={162 + c * 64 + 8}
                    y={104 + r * 64 + 16}
                    fontSize="9.5"
                    fontWeight={isScan ? '700' : '500'}
                    fill={hit ? '#DC5B3E' : 'var(--studio-ink-muted)'}
                    className="font-mono"
                  >
                    T{r * 6 + c}
                  </text>
                </g>
              );
            })
          )}
          <CalloutTag ax={322} ay={188} tx={525} ty={78} text="仅向触碰的 5 个 16×16 Tile 发送索引" tone="vermilion" width={246} />
          <CalloutTag ax={194} ay={328} tx={360} ty={390} text="每个 16×16 Tile = 1 个 GPU 线程块 (256 线程)" tone="dark" width={295} />
        </g>
      )}

      {/* PERSISTENT 2D SPLAT (Glides & Expands seamlessly from Step 0 Screen Plane -> Step 1 Tile Grid!) */}
      {splatOpacity > 0.01 && (
        <g opacity={splatOpacity}>
          <ellipse
            cx={splatX}
            cy={splatY}
            rx={splatRx}
            ry={splatRy}
            transform={`rotate(${splatRot} ${splatX} ${splatY})`}
            fill={w1 > 0.5 ? '#DC5B3E' : 'url(#hatch-vermilion)'}
            fillOpacity={w1 > 0.5 ? 0.28 : 0.9}
            stroke="#DC5B3E"
            strokeWidth="2.5"
          />
          <circle cx={splatX} cy={splatY} r="4.5" fill="#DC5B3E" />
        </g>
      )}

      {/* STEP 2: Live Animated GPU Radix Sort */}
      {w2 > 0.01 && (
        <g opacity={w2}>
          <rect x="138" y="64" width="222" height="40" rx="6" fill="#1B1F24" />
          <text x="249" y="88" textAnchor="middle" fill="#FFF" fontSize="12" fontWeight="700" className="font-mono">高 32 bit: Tile ID</text>
          <rect x="362" y="64" width="222" height="40" rx="6" fill="#DC5B3E" />
          <text x="473" y="88" textAnchor="middle" fill="#FFF" fontSize="12" fontWeight="700" className="font-mono">低 32 bit: View Depth z</text>

          <text x="165" y="142" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--studio-ink-muted)">输入乱序槽位</text>
          <text x="555" y="142" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0D9488">排序输出 (按块且从近到远)</text>

          {/* Ghost slot tracks */}
          {[0, 1, 2, 3].map((i) => (
            <g key={i}>
              <rect x="88" y={156 + i * 50} width="154" height="38" rx="7" fill="none" stroke="var(--studio-border)" strokeDasharray="4 3" />
              <rect x="478" y={156 + i * 50} width="154" height="38" rx="7" fill="none" stroke="#0D9488" strokeOpacity="0.35" strokeDasharray="4 3" />
            </g>
          ))}

          {/* Center GPU Radix Sort Engine */}
          <rect x="292" y="206" width="136" height="82" rx="10" fill="#1B1F24" stroke="#0D9488" strokeWidth="2" />
          <text x="360" y="242" textAnchor="middle" fill="#FFF" fontSize="12.5" fontWeight="700">GPU 基数排序</text>
          <text x="360" y="264" textAnchor="middle" fill="#2DD4BF" fontSize="11" className="font-mono">Radix Sort</text>

          {/* Live gliding cards physically sorting across the GPU! */}
          {sortCards.map((item) => {
            const x = lerp(88, 478, sortT);
            const y = lerp(156 + item.fromIdx * 50, 156 + item.toIdx * 50, sortT);
            return (
              <g key={item.id} transform={`translate(${x}, ${y})`}>
                <rect width="154" height="38" rx="7" fill="var(--studio-surface)" stroke={item.c} strokeWidth="2" />
                <text x="77" y="23" textAnchor="middle" fontSize="12" fontWeight="700" fill={item.c} className="font-mono">
                  {item.tile} | z = {item.z}
                </text>
              </g>
            );
          })}
        </g>
      )}

      {/* STEP 3: Interactive Front-to-Back Volumetric Alpha Blending with Shrinking Photon Ray */}
      {w3 > 0.01 && (
        <g opacity={w3}>
          {/* Ray segments whose strokeWidth physically shrinks proportional to remaining Transmittance T! */}
          <line x1="65" y1="205" x2="185" y2="205" stroke="var(--studio-ink)" strokeWidth="6" strokeOpacity="0.85" />
          <line x1="185" y1="205" x2="310" y2="205" stroke="var(--studio-ink)" strokeWidth={Math.max(1.5, tValues[1] * 6)} strokeOpacity="0.75" />
          <line x1="310" y1="205" x2="435" y2="205" stroke="var(--studio-ink)" strokeWidth={Math.max(1.2, tValues[2] * 6)} strokeOpacity="0.65" />
          <line x1="435" y1="205" x2="552" y2="205" stroke="var(--studio-ink)" strokeWidth="1.5" markerEnd="url(#arrow-ink)" />
          <text x="95" y="184" fontSize="11.5" fontWeight="700" fill="var(--studio-ink)">视线光子衰减</text>

          {/* Animated photon pulse traveling along the ray */}
          <circle
            cx={photonX}
            cy="205"
            r={photonX < 185 ? 6.5 : photonX < 310 ? 5 : 3.5}
            fill="#DC5B3E"
            stroke="#FFF"
            strokeWidth="1.5"
          />

          {layers.map((l, i) => {
            const x = 185 + i * 125;
            const weight = l.alpha * tValues[i];
            const hit = Math.abs(photonX - x) < 28;
            return (
              <g key={l.name}>
                <ellipse
                  cx={x}
                  cy="205"
                  rx={hit ? 32 : 28}
                  ry="74"
                  fill={l.hex}
                  fillOpacity={l.alpha * 0.72}
                  stroke={l.hex}
                  strokeWidth={hit ? 3.2 : 2.4}
                />
                <text x={x} y="114" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={l.hex}>{l.name}</text>
                <text x={x} y="302" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--studio-ink)" className="font-mono">α={l.alpha.toFixed(2)}</text>
                <text x={x} y="322" textAnchor="middle" fontSize="10.5" fill="var(--studio-ink-muted)" className="font-mono">T={tValues[i].toFixed(2)}</text>
                <text x={x} y="340" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={l.hex} className="font-mono">权重 {Math.round(weight * 100)}%</text>
              </g>
            );
          })}

          <rect x="560" y="152" width="110" height="108" rx="12" fill={outHex} stroke="var(--studio-ink)" strokeWidth="2.4" />
          <text x="615" y="284" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--studio-ink)">最终像素色</text>
          <text x="615" y="304" textAnchor="middle" fontSize="10.5" fill="var(--studio-ink-muted)" className="font-mono">剩余 T={res.finalTransmittance.toFixed(3)}</text>
        </g>
      )}

      {/* STEP 4: Dual Animated Forward Wave -> Early Stop Wall -> Reverse O(1) Backward Gradient Wave */}
      {w4 > 0.01 && (
        <g opacity={w4}>
          <text x="72" y="106" fontSize="12" fontWeight="700" fill="#0D9488">
            前向渲染 (Forward)：精确递推 T_(i+1) = T_i·(1−α_i)，T &lt; 0.0001 立刻早停
          </text>
          {step4Alphas.map((alphaVal, i) => {
            const stopped = i >= step4Blend.layersUsed;
            const hot = isForward && i === waveActiveIdx;
            const tVal = step4TBefore[i];
            return (
              <g key={i} transform={`translate(${72 + i * 118}, 124)`}>
                <rect
                  width="96"
                  height="58"
                  rx="8"
                  fill={stopped ? 'var(--studio-surface-muted)' : '#0D9488'}
                  fillOpacity={stopped ? 1 : hot ? 0.92 : 0.14}
                  stroke={stopped ? 'var(--studio-border)' : '#0D9488'}
                  strokeWidth={hot ? 2.8 : 2}
                />
                <text x="48" y="21" textAnchor="middle" fontSize="11" fontWeight="700" fill={hot ? '#FFF' : stopped ? 'var(--studio-ink-muted)' : '#0D9488'} className="font-mono">
                  G_{i + 1} (α={alphaVal.toFixed(2)})
                </text>
                <text x="48" y="42" textAnchor="middle" fontSize="10" fontWeight="700" fill={hot ? '#CCFBF1' : stopped ? '#DC5B3E' : 'var(--studio-ink)'} className="font-mono">
                  {stopped ? '早停跳过!' : `T=${tVal.toFixed(3)}`}
                </text>
                {i < step4Blend.layersUsed - 1 && (
                  <line x1="98" y1="29" x2="114" y2="29" stroke="#0D9488" strokeWidth="2.2" className="anim-flow" markerEnd="url(#arrow-teal)" />
                )}
              </g>
            );
          })}
          <line x1="415" y1="114" x2="415" y2="196" stroke="#DC5B3E" strokeWidth="2.6" strokeDasharray="5 4" />
          <text x="415" y="212" textAnchor="middle" fontSize="10.2" fontWeight="700" fill="#DC5B3E" className="font-mono">
            T_final = {step4Blend.finalTransmittance.toFixed(5)} &lt; 0.0001 (Early Stop!)
          </text>

          <text x="72" y="266" fontSize="12" fontWeight="700" fill="#DC5B3E">
            反向传播 (Backward)：由 T_final 倒序恢复 T_i = T_(i+1) / (1−α_i)，O(1) 显存！
          </text>
          {[0, 1, 2].map((i) => {
            const hot = !isForward && i === waveActiveIdx;
            const alphaVal = step4Alphas[i];
            const recoveredT = step4TBefore[i];
            return (
              <g key={i} transform={`translate(${72 + i * 118}, 284)`}>
                <rect
                  width="96"
                  height="58"
                  rx="8"
                  fill="#DC5B3E"
                  fillOpacity={hot ? 0.92 : 0.14}
                  stroke="#DC5B3E"
                  strokeWidth={hot ? 2.8 : 2}
                />
                <text x="48" y="21" textAnchor="middle" fontSize="11" fontWeight="700" fill={hot ? '#FFF' : '#DC5B3E'} className="font-mono">
                  ∂L/∂G_{i + 1}
                </text>
                <text x="48" y="42" textAnchor="middle" fontSize="9.8" fontWeight="700" fill={hot ? '#FEE2E2' : 'var(--studio-ink)'} className="font-mono">
                  ÷{(1 - alphaVal).toFixed(2)}→{recoveredT.toFixed(3)}
                </text>
                {i > 0 && <line x1="-2" y1="29" x2="-18" y2="29" stroke="#DC5B3E" strokeWidth="2.2" className="anim-flow" markerEnd="url(#arrow-vermilion)" />}
              </g>
            );
          })}
          <rect x="442" y="284" width="222" height="58" rx="9" fill="#1B1F24" stroke="#DC5B3E" strokeWidth="1.6" />
          <text x="553" y="307" textAnchor="middle" fontSize="10.2" fontWeight="700" fill="#F2EFE9">仅缓存标量 T_final 与截断索引</text>
          <text x="553" y="328" textAnchor="middle" fontSize="9.8" fill="#2DD4BF" className="font-mono">α≤0.99 保证 1−α ≥ 0.01 不除零</text>
        </g>
      )}
    </g>
  );
};
