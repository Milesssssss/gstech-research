import React from 'react';
import {
  applyBrownConradyDistortion,
  buildExtrinsicsW2C,
  computeCalibrationTriangulationError,
  computePinholeIntrinsics,
  computeStereoRayIntersection2D,
  projectWorldToPixel,
} from '../../utils/gsMath';
import { lerp, sampleTimeline, stepWeight } from '../../utils/scene3d';
import { CalloutTag, IsoCameraIcon, UnifiedSubject } from './SvgPrimitives';
import type { LiveVisualProps } from './AcquisitionVisuals';

/**
 * Lesson 02-1: Camera Intrinsics K, Distortion D, Extrinsics [R|t] & Error Propagation
 * Every coordinate, optical ray, matrix entry, and error bar is computed directly by gsMath.ts:
 * - Step 0: Real inverted CMOS (Z = -f) + Virtual upright image plane (Z = +f), sub-pixel (cx, cy), exact 3×3 K & v = fy*(Yc/Zc)+cy
 * - Step 1: 3-stage optical chain: P_c -> Normalized Plane (Z=1, r^2) -> Glass Lens D=[k1,k2,p1,p2] -> Pixel Plane (x K), comparing near-axis vs marginal ray
 * - Step 2: Live SO(3) R_w2c, explicit proof that C_w != t_w2c = -R·C_w, and live P_c = R·P_w + t
 * - Step 3: Exact 5-stage projection pipeline computed live from projectWorldToPixel() + Zhang DOF & RMS objective
 * - Step 4: Exact 2D stereo ray intersection via computeStereoRayIntersection2D() showing P_true vs P_est, wall ray miss & double-edge 3DGS ghosting
 */
export const CameraCalibVisual: React.FC<LiveVisualProps> = ({
  smoothStep,
  controlValue,
  time,
}) => {
  const w0 = stepWeight(smoothStep, 0);
  const w1 = stepWeight(smoothStep, 1);
  const w2 = stepWeight(smoothStep, 2);
  const w3 = stepWeight(smoothStep, 3);
  const w4 = stepWeight(smoothStep, 4);

  // --- Step 0 math: Physical Full-Frame 16:9 CMOS (36×20.25mm, 1920×1080, 18.75μm) + realistic sub-pixel principal point ---
  const focalMm = w0 > 0.05 ? controlValue || 28 : 28;
  const kSpec = computePinholeIntrinsics(focalMm, 18.75, 1920, 1080, 1.8, -1.6);
  const opticalCenterX = 292;
  const opticalCenterY = 198;
  const fVisualDist = 74 + ((focalMm - 18) / (70 - 18)) * 52;
  const realCmosX = opticalCenterX - fVisualDist;
  const virtPlaneX = opticalCenterX + fVisualDist;

  // Live 3D point in OpenCV camera frame (+Y down, +Z forward): negative Y_c sits above optical axis
  const zc0 = 3.0;
  const yc0 = -0.62 + Math.sin(time * 1.35) * 0.24;
  const exactV0 = kSpec.fy * (yc0 / zc0) + kSpec.cy;
  const s0PointX = 588;
  const s0PointY = opticalCenterY + yc0 * 112; // negative Y_c -> higher on screen (smaller SVG y)
  const slope0 = (s0PointY - opticalCenterY) / (s0PointX - opticalCenterX);
  const virtHitY = Math.max(118, Math.min(278, opticalCenterY + slope0 * (virtPlaneX - opticalCenterX)));
  const realHitY = Math.max(118, Math.min(278, opticalCenterY + slope0 * (realCmosX - opticalCenterX)));
  const rayPulse0 = (time * 0.72) % 1;

  // --- Step 1 math: Normalized Plane (Z=1) -> Brown-Conrady D=[k1,k2,p1,p2] -> Pixel Plane (x K) ---
  const k1 = w1 > 0.05 ? controlValue : -0.25;
  const k2 = k1 < 0 ? Number((Math.abs(k1) * 0.22).toFixed(3)) : Number((-k1 * 0.12).toFixed(3));
  const p1 = 0.008;
  const ynNear = -0.2;
  const ynEdge = -0.72;
  const distNear = applyBrownConradyDistortion(0, ynNear, k1, k2, p1, 0);
  const distEdge = applyBrownConradyDistortion(0, ynEdge, k1, k2, p1, 0);

  const s1CenterY = 204;
  const scaleNormY = 128;
  const normEdgeY = s1CenterY + ynEdge * scaleNormY;
  const normNearY = s1CenterY + ynNear * scaleNormY;
  const idealEdgeSensorY = normEdgeY;
  const distEdgeSensorY = Math.max(88, Math.min(320, s1CenterY + distEdge.y * scaleNormY));
  const distNearSensorY = Math.max(88, Math.min(320, s1CenterY + distNear.y * scaleNormY));

  const deltaVEdgePx = kSpec.fy * (distEdge.y - ynEdge);
  const deltaVNearPx = kSpec.fy * (distNear.y - ynNear);
  const rayPulse1 = (time * 0.68) % 1;

  // --- Step 2 math: Exact SO(3) Extrinsics [R | t] with explicit C_w != t_w2c proof ---
  const yawDeg = w2 > 0.05 ? controlValue : 12 + Math.sin(time * 0.85) * 14;
  const yawRad = (yawDeg * Math.PI) / 180;
  const camPosW = {
    x: Number((Math.sin(yawRad) * 1.2).toFixed(2)),
    y: 0,
    z: Number(((1 - Math.cos(yawRad)) * 0.85).toFixed(2)),
  };
  const pWorld2 = { x: 1.4, y: -0.6, z: 4.0 };
  const ext2 = buildExtrinsicsW2C(camPosW, yawDeg, 0);
  const proj2 = projectWorldToPixel(
    pWorld2,
    { camPosWorld: camPosW, yawDeg, pitchDeg: 0 },
    kSpec,
    0
  );
  const camWorldX = 236 + camPosW.x * 46;
  const camWorldY = 296 - camPosW.z * 38;

  // --- Step 3 math: Exact 5-Stage Projection Pipeline computed LIVE via projectWorldToPixel ---
  const proj3 = projectWorldToPixel(
    { x: 1.4, y: -0.6, z: 4.0 },
    { camPosWorld: { x: 0.6, y: 0, z: 0.2 }, yawDeg: 8, pitchDeg: 0 },
    kSpec,
    -0.18,
    0.04,
    0.004,
    0
  );
  const pipeT = (time * 0.42) % 1;
  const tokenX = lerp(84, 636, pipeT);
  const activeGate = Math.min(4, Math.floor(pipeT * 5));
  const activeCalibShot = Math.floor(time * 0.85) % 3;

  // --- Step 4 math: Exact 2D Stereo Ray Intersection from computeStereoRayIntersection2D ---
  const errLevel = w4 > 0.05 ? controlValue : 0.2;
  const focalErrPct = Number((errLevel * 0.95).toFixed(2));
  const yawErrDeg = Number((errLevel * 0.55).toFixed(2));
  const baselineM = 1.2;
  const trueDepthM = 6.0;
  const stereo = computeStereoRayIntersection2D(baselineM, trueDepthM, focalErrPct, yawErrDeg);
  const impact = computeCalibrationTriangulationError(
    baselineM,
    trueDepthM,
    focalErrPct,
    yawErrDeg,
    kSpec.fx
  );

  // Exact world (X, Z) -> SVG top-down projection for Step 4
  const mapStereoX = (xm: number) => Math.max(92, Math.min(628, 360 + xm * 185));
  const mapStereoZ = (zm: number) => Math.max(92, Math.min(308, 312 - (zm / trueDepthM) * 164));

  const camASvgX = mapStereoX(stereo.camAX); // 249
  const camBSvgX = mapStereoX(stereo.camBX); // 471
  const camSvgY = mapStereoZ(0); // 312
  const trueSvgX = mapStereoX(0); // 360
  const trueSvgY = mapStereoZ(trueDepthM); // 148
  const rayAWallSvgX = mapStereoX(stereo.rayAAtWallX);
  const rayBWallSvgX = mapStereoX(stereo.rayBAtWallX);
  const estSvgX = mapStereoX(stereo.xEst);
  const estSvgY = mapStereoZ(stereo.zEst);
  const rayPulse4 = (time * 0.7) % 1;

  // --- PERSISTENT HERO 3D POINT P — Anchors causal continuity across ALL 5 steps ---
  const heroPx = sampleTimeline(smoothStep, [s0PointX, 588, 368, 84, trueSvgX]);
  const heroPy = sampleTimeline(smoothStep, [s0PointY, normEdgeY, 146, 128, trueSvgY]);
  const heroOpacity = 1 - w3 * 0.2;

  // --- PERSISTENT HERO CAMERA BODY — Glides causally across Steps 0 -> 2 -> 4 ---
  const heroCamOpacity = Math.max(w0 * 0.95, w2, w4);
  const heroCamX = sampleTimeline(smoothStep, [opticalCenterX, 304, camWorldX, 185, camASvgX]);
  const heroCamY = sampleTimeline(smoothStep, [opticalCenterY, s1CenterY, camWorldY, 310, camSvgY]);
  const heroCamAng = sampleTimeline(smoothStep, [0, 0, -64 + yawDeg * 0.9, -45, -56 + yawErrDeg * 4.5]);

  return (
    <g>
      {/* ==================== STEP 0: REAL CMOS (Z=-f) + VIRTUAL PLANE (Z=+f) -> MATRIX K ==================== */}
      {w0 > 0.01 && (
        <g opacity={w0}>
          {/* Optical axis Z_c */}
          <line x1="68" y1={opticalCenterY} x2="646" y2={opticalCenterY} stroke="var(--studio-ink)" strokeOpacity="0.32" strokeWidth="1.4" strokeDasharray="5 4" />
          <text x="496" y={opticalCenterY + 15} textAnchor="middle" fontSize="10" fill="var(--studio-ink-muted)" className="font-mono">+Z_c 光轴</text>

          {/* 1. Physical CMOS Sensor Plane at Z = -f (Real Inverted Image) */}
          <rect
            x={realCmosX - 6}
            y={opticalCenterY - 76}
            width="12"
            height="152"
            rx="3"
            fill="#1B1F24"
            stroke="#DC5B3E"
            strokeWidth="1.9"
          />
          {Array.from({ length: 9 }).map((_, idx) => (
            <line
              key={idx}
              x1={realCmosX - 5}
              y1={opticalCenterY - 64 + idx * 16}
              x2={realCmosX + 5}
              y2={opticalCenterY - 64 + idx * 16}
              stroke="#64748B"
              strokeWidth="1"
            />
          ))}
          <text x={realCmosX} y={opticalCenterY - 86} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#DC5B3E">
            物理 CMOS (Z=-f)
          </text>
          <text x={realCmosX} y={opticalCenterY + 92} textAnchor="middle" fontSize="9.5" fill="var(--studio-ink-muted)" className="font-mono">
            倒立实像 · 18.75μm
          </text>

          {/* 2. Virtual Upright Image Plane at Z = +f (OpenCV / 3DGS Projection Convention!) */}
          <line
            x1={virtPlaneX}
            y1={opticalCenterY - 76}
            x2={virtPlaneX}
            y2={opticalCenterY + 76}
            stroke="#0D9488"
            strokeWidth="2.4"
            strokeDasharray="6 3"
          />
          <text x={virtPlaneX} y={opticalCenterY - 86} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0D9488">
            虚拟像面 (Z=+f)
          </text>
          <text x={virtPlaneX} y={opticalCenterY + 92} textAnchor="middle" fontSize="9.5" fill="#0D9488" className="font-mono">
            OpenCV 正立像
          </text>

          {/* Pinhole Aperture at Optical Center O */}
          <line x1={opticalCenterX} y1={opticalCenterY - 76} x2={opticalCenterX} y2={opticalCenterY - 12} stroke="var(--studio-ink)" strokeWidth="3.2" />
          <line x1={opticalCenterX} y1={opticalCenterY + 12} x2={opticalCenterX} y2={opticalCenterY + 76} stroke="var(--studio-ink)" strokeWidth="3.2" />
          <text x={opticalCenterX} y={opticalCenterY - 102} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="var(--studio-ink)">光心 O</text>

          {/* Unified Hero Pavilion standing at Z_c = 3.00m with spire peak anchored directly at live 3D point P_c */}
          <g opacity="0.92">
            <UnifiedSubject mode="elevation" originX={s0PointX} originY={s0PointY + 56} scale={0.7} />
          </g>

          {/* Exact Straight Pinhole Ray: P_c -> Virtual Plane (Z=+f) -> Pinhole O -> Real CMOS (Z=-f) */}
          <line x1={s0PointX} y1={s0PointY} x2={realCmosX} y2={realHitY} stroke="#DC5B3E" strokeWidth="2.3" />
          <circle
            cx={lerp(s0PointX, realCmosX, rayPulse0)}
            cy={lerp(s0PointY, realHitY, rayPulse0)}
            r="4.6"
            fill="#DC5B3E"
            stroke="#FFF"
            strokeWidth="1.4"
          />
          {/* Virtual upright hit dot (teal) & Real inverted hit dot (vermilion) */}
          <circle cx={virtPlaneX} cy={virtHitY} r="5.5" fill="#0D9488" stroke="#FFF" strokeWidth="1.6" />
          <circle cx={realCmosX} cy={realHitY} r="5" fill="#DC5B3E" stroke="#FFF" strokeWidth="1.4" />
          {/* Optical axis principal point dots (sub-pixel cx, cy) */}
          <circle cx={virtPlaneX} cy={opticalCenterY} r="3.2" fill="#2563EB" />
          <circle cx={realCmosX} cy={opticalCenterY} r="3.2" fill="#2563EB" />

          {/* Focal length dimension brackets: -f and +f */}
          <line x1={realCmosX} y1="322" x2={opticalCenterX} y2="322" stroke="#DC5B3E" strokeWidth="1.8" markerStart="url(#arrow-vermilion)" markerEnd="url(#arrow-vermilion)" />
          <line x1={opticalCenterX} y1="322" x2={virtPlaneX} y2="322" stroke="#0D9488" strokeWidth="1.8" strokeDasharray="4 3" markerEnd="url(#arrow-teal)" />
          <rect x={(realCmosX + opticalCenterX) / 2 - 38} y="310" width="76" height="22" rx="4" fill="var(--studio-surface)" stroke="#DC5B3E" strokeWidth="1.3" />
          <text x={(realCmosX + opticalCenterX) / 2} y="325" textAnchor="middle" fontSize="11" fontWeight="700" fill="#DC5B3E" className="font-mono">
            f={focalMm}mm
          </text>
          <text x={(opticalCenterX + virtPlaneX) / 2} y="340" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#0D9488" className="font-mono">
            +f (等价正立)
          </text>

          {/* Exact 3x3 Intrinsic Matrix K + Live Projection Verification Card */}
          <rect x="446" y="246" width="248" height="142" rx="11" fill="#1B1F24" stroke="var(--studio-ink)" strokeWidth="1.8" />
          <text x="570" y="266" textAnchor="middle" fontSize="11" fontWeight="700" fill="#F2EFE9">
            精确 3×3 内参矩阵 K (含主点封装偏移)
          </text>
          <text x="466" y="288" fontSize="10.5" fontWeight="700" fill="#F49A83" className="font-mono whitespace-pre">
            {`[ ${kSpec.fx.toFixed(1).padStart(6)}    0.0    ${kSpec.cx.toFixed(1)} ]`}
          </text>
          <text x="466" y="306" fontSize="10.5" fontWeight="700" fill="#2DD4BF" className="font-mono whitespace-pre">
            {`[    0.0  ${kSpec.fy.toFixed(1).padStart(6)}    ${kSpec.cy.toFixed(1)} ]`}
          </text>
          <text x="466" y="324" fontSize="10.5" fill="#9BA3AE" className="font-mono whitespace-pre">
            {`[    0.0     0.0      1.0 ]`}
          </text>
          <line x1="460" y1="336" x2="680" y2="336" stroke="#334155" strokeWidth="1" />
          <text x="570" y="355" textAnchor="middle" fontSize="10" fill="#93C5FD" className="font-mono">
            v = fy·(Yc/Zc)+cy = {exactV0.toFixed(1)} px
          </text>
          <text x="570" y="374" textAnchor="middle" fontSize="9.5" fill="#CBD5E1" className="font-mono">
            FOVx = {kSpec.fovXDeg.toFixed(1)}° · Yc = {yc0.toFixed(2)}m, Zc = 3.00m
          </text>

          <CalloutTag ax={s0PointX} ay={s0PointY} tx={554} ty={70} text={`P_c = (0.00, ${yc0.toFixed(2)}, 3.00) m`} tone="dark" width={202} />
        </g>
      )}

      {/* ==================== STEP 1: NORMALIZED PLANE (Z=1) -> LENS D(k1,k2,p1) -> PIXEL PLANE ==================== */}
      {w1 > 0.01 && (
        <g opacity={w1}>
          {/* Optical axis */}
          <line x1="74" y1={s1CenterY} x2="646" y2={s1CenterY} stroke="var(--studio-ink)" strokeOpacity="0.28" strokeWidth="1.4" strokeDasharray="5 4" />

          {/* Stage 3 (Left): Pixel Sensor Plane (x K) */}
          <rect x="118" y="84" width="14" height="240" rx="3" fill="#1B1F24" stroke="var(--studio-ink)" strokeWidth="1.8" />
          <text x="125" y="72" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="var(--studio-ink)">像素平面 (×K)</text>

          {/* Stage 2 (Middle): Curved Glass Lens Element D = [k1, k2, p1, p2] */}
          <path
            d="M 284 98 Q 312 204 284 310 Q 256 204 284 98 Z"
            fill="#2563EB"
            fillOpacity="0.14"
            stroke="#2563EB"
            strokeWidth="2.2"
          />
          <text x="284" y="332" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#2563EB">玻璃镜片 D(k₁,k₂,p₁)</text>

          {/* Stage 1 (Mid-Right): Explicit Normalized Image Plane Z_c = 1 (clear of bottom-right card!) */}
          <line x1="418" y1="94" x2="418" y2="314" stroke="#0D9488" strokeWidth="2.2" strokeDasharray="6 3" />
          <text x="418" y="72" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0D9488">归一化平面 Z_c=1</text>
          <text x="418" y="86" textAnchor="middle" fontSize="9.2" fill="#0D9488" className="font-mono">(x_n, y_n) = (X/Z, Y/Z)</text>

          {/* Unified Hero Pavilion standing on the optical axis so marginal ray = roof spire & near-axis ray = doorway */}
          <g opacity="0.92">
            <UnifiedSubject mode="elevation" originX={606} originY={s1CenterY} scale={1.15} />
          </g>

          {/* Ray A: Near-axis ray (r = 0.20 -> r^2 = 0.04, almost ZERO distortion!) */}
          <line x1="588" y1={normNearY} x2="125" y2={normNearY} stroke="#0D9488" strokeOpacity="0.55" strokeWidth="1.5" strokeDasharray="4 3" />
          <path
            d={`M 588 ${normNearY} L 284 ${normNearY} Q 204 ${(normNearY + distNearSensorY) / 2} 125 ${distNearSensorY}`}
            fill="none"
            stroke="#C67D1A"
            strokeWidth="1.9"
          />
          <circle cx="418" cy={normNearY} r="4" fill="#C67D1A" />
          <circle cx="125" cy={distNearSensorY} r="4" fill="#C67D1A" stroke="#FFF" strokeWidth="1" />
          <text x="582" y={normNearY - 7} textAnchor="end" fontSize="9.5" fontWeight="700" fill="#C67D1A" className="font-mono">
            近轴 r=0.20 (r²=0.04)
          </text>

          {/* Ray B: Marginal corner ray (r = 0.72 -> r^2 = 0.518, strong nonlinear bending!) */}
          <line x1="588" y1={normEdgeY} x2="125" y2={idealEdgeSensorY} stroke="#0D9488" strokeWidth="1.9" strokeDasharray="6 4" />
          <circle cx="418" cy={normEdgeY} r="4.8" fill="#0D9488" stroke="#FFF" strokeWidth="1.2" />
          <circle cx="125" cy={idealEdgeSensorY} r="5" fill="none" stroke="#0D9488" strokeWidth="2.2" />
          <text x="106" y={idealEdgeSensorY + 4} textAnchor="end" fontSize="10" fontWeight="700" fill="#0D9488" className="font-mono">理想 v</text>

          <path
            d={`M 588 ${normEdgeY} L 284 ${normEdgeY} Q 204 ${(normEdgeY + distEdgeSensorY) / 2} 125 ${distEdgeSensorY}`}
            fill="none"
            stroke="#DC5B3E"
            strokeWidth="2.8"
          />
          <circle
            cx={rayPulse1 < 0.5 ? lerp(588, 284, rayPulse1 * 2) : lerp(284, 125, (rayPulse1 - 0.5) * 2)}
            cy={rayPulse1 < 0.5 ? normEdgeY : lerp(normEdgeY, distEdgeSensorY, (rayPulse1 - 0.5) * 2)}
            r="4.8"
            fill="#DC5B3E"
            stroke="#FFF"
            strokeWidth="1.4"
          />
          <circle cx="125" cy={distEdgeSensorY} r="5.8" fill="#DC5B3E" stroke="#FFF" strokeWidth="1.5" />
          <text x="106" y={distEdgeSensorY + 4} textAnchor="end" fontSize="10" fontWeight="700" fill="#DC5B3E" className="font-mono">畸变 v_d</text>

          {/* Red error arrow between ideal & distorted marginal pixel */}
          {Math.abs(distEdgeSensorY - idealEdgeSensorY) > 4 && (
            <line
              x1="142"
              y1={idealEdgeSensorY}
              x2="142"
              y2={distEdgeSensorY}
              stroke="#DC5B3E"
              strokeWidth="2.5"
              markerEnd="url(#arrow-vermilion)"
            />
          )}

          {/* Nonlinear r^2 Distortion Telemetry Box */}
          <rect x="466" y="232" width="226" height="150" rx="11" fill="#1B1F24" stroke="#DC5B3E" strokeWidth="1.8" />
          <text x="579" y="254" textAnchor="middle" fontSize="11" fontWeight="700" fill="#F2EFE9">
            归一化面畸变 (r² 非线性放大)
          </text>
          <text x="480" y="276" fontSize="10" fill="#CBD5E1" className="font-mono">
            k₁={k1.toFixed(2)}, k₂={k2.toFixed(2)}, p₁=0.008
          </text>
          <text x="480" y="297" fontSize="10.5" fontWeight="700" fill="#F49A83" className="font-mono">
            边缘 r=0.72: y_d={distEdge.y.toFixed(3)}
          </text>
          <text x="480" y="317" fontSize="12" fontWeight="700" fill="#DC5B3E" className="font-mono">
            Δv_边缘 = {deltaVEdgePx >= 0 ? '+' : ''}{deltaVEdgePx.toFixed(1)} px
          </text>
          <text x="480" y="337" fontSize="10.5" fontWeight="700" fill="#F59E0B" className="font-mono">
            近轴 r=0.20: Δv = {deltaVNearPx >= 0 ? '+' : ''}{deltaVNearPx.toFixed(1)} px
          </text>
          <line x1="480" y1="349" x2="678" y2="349" stroke="#334155" strokeWidth="1" />
          <text x="579" y="368" textAnchor="middle" fontSize="10" fontWeight="700" fill="#2DD4BF">
            {k1 < -0.02 ? '桶形畸变：r² 越大向心收缩越剧烈' : k1 > 0.02 ? '枕形畸变：边缘被强烈向外拉伸' : 'D≈0：近似理想针孔 (仅切向 p₁)'}
          </text>
        </g>
      )}

      {/* ==================== STEP 2: EXTRINSICS [R|t] — LIVE SO(3) R & C_w != t_w2c PROOF ==================== */}
      {w2 > 0.01 && (
        <g opacity={w2}>
          {/* World Ground Plane Reference Grid (FIXED in World Space) */}
          <polygon
            points="64,332 372,356 604,264 300,242"
            fill="var(--studio-surface-muted)"
            fillOpacity="0.6"
            stroke="var(--studio-border)"
            strokeWidth="1.4"
          />
          {/* World Coordinate Origin Frame {W} */}
          <g transform="translate(122, 316)">
            <line x1="0" y1="0" x2="58" y2="5" stroke="#DC5B3E" strokeWidth="2.5" markerEnd="url(#arrow-vermilion)" />
            <line x1="0" y1="0" x2="0" y2="-58" stroke="#0D9488" strokeWidth="2.5" markerEnd="url(#arrow-teal)" />
            <line x1="0" y1="0" x2="44" y2="-30" stroke="#2563EB" strokeWidth="2.5" markerEnd="url(#arrow-cobalt)" />
            <circle cx="0" cy="0" r="5" fill="#1B1F24" />
            <text x="4" y="21" fontSize="11" fontWeight="700" fill="var(--studio-ink)">世界原点 O_w</text>
          </g>

          {/* Unified Hero Pavilion standing fixed in World Space with roof peak P_w = (1.40, -0.60, 4.00)m */}
          <UnifiedSubject mode="iso" originX={368} originY={220} scale={1.08} />
          <line x1="368" y1="248" x2="368" y2="286" stroke="var(--studio-ink)" strokeOpacity="0.35" strokeDasharray="4 4" strokeWidth="1.5" />
          <circle cx="368" cy="286" r="4" fill="var(--studio-ink)" fillOpacity="0.45" />
          <text x="430" y="122" textAnchor="end" fontSize="11" fontWeight="700" fill="#DC5B3E" className="font-mono">
            P_w = (1.40, -0.60, 4.00)m [示范亭顶]
          </text>

          {/* Camera Center vector C_w from World Origin -> Moving Camera */}
          <line
            x1="122"
            y1="316"
            x2={camWorldX}
            y2={camWorldY}
            stroke="#C67D1A"
            strokeWidth="2.4"
            className="anim-flow"
            markerEnd="url(#arrow-ink)"
          />
          <text x={(122 + camWorldX) / 2 - 6} y={(316 + camWorldY) / 2 - 12} textAnchor="middle" fontSize="10" fontWeight="700" fill="#C67D1A" className="font-mono">
            C_w = -Rᵀt
          </text>

          {/* Line of Sight from Moving Camera to Fixed World Point Pw */}
          <line
            x1={camWorldX}
            y1={camWorldY}
            x2="368"
            y2="146"
            stroke="#0D9488"
            strokeWidth="2.2"
            strokeDasharray="5 3"
          />

          {/* Live Rigorous SO(3) [R | t] vs C_w Matrix Card */}
          <rect x="444" y="54" width="250" height="232" rx="12" fill="#1B1F24" stroke="#0D9488" strokeWidth="1.8" />
          <text x="569" y="76" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#FFF">
            实时外参 W2C: [R | t] (Yaw={yawDeg >= 0 ? '+' : ''}{Math.round(yawDeg)}°)
          </text>
          <text x="458" y="98" fontSize="9.8" fill="#9BA3AE" className="font-mono">R_w2c ∈ SO(3) (det=+1):</text>
          <text x="458" y="115" fontSize="10" fill="#93C5FD" className="font-mono whitespace-pre">
            {`[${ext2.R[0][0].toFixed(2).padStart(5)},  0.00, ${ext2.R[0][2].toFixed(2).padStart(5)}]`}
          </text>
          <text x="458" y="131" fontSize="10" fill="#93C5FD" className="font-mono whitespace-pre">
            {`[${ext2.R[2][0].toFixed(2).padStart(5)},  0.00, ${ext2.R[2][2].toFixed(2).padStart(5)}] (X,Z行)`}
          </text>

          <line x1="458" y1="143" x2="680" y2="143" stroke="#334155" strokeWidth="1" />
          <text x="458" y="162" fontSize="10.2" fontWeight="700" fill="#F59E0B" className="font-mono">
            C_w   = ({camPosW.x.toFixed(2)}, 0.00, {camPosW.z.toFixed(2)}) m
          </text>
          <text x="458" y="180" fontSize="10.2" fontWeight="700" fill="#F49A83" className="font-mono">
            t_w2c = ({ext2.t.x.toFixed(2)}, 0.00, {ext2.t.z.toFixed(2)}) m
          </text>
          <text x="458" y="196" fontSize="9.2" fill="#9BA3AE">
            注意: t_w2c = -R·C_w ≠ C_w (经典易错点!)
          </text>

          <line x1="458" y1="208" x2="680" y2="208" stroke="#334155" strokeWidth="1" />
          <text x="458" y="228" fontSize="10.5" fontWeight="700" fill="#2DD4BF" className="font-mono">
            P_c = ({proj2.pCam.x.toFixed(2)}, {proj2.pCam.y.toFixed(2)}, {proj2.pCam.z.toFixed(2)})m
          </text>
          <text x="458" y="248" fontSize="10.5" fontWeight="700" fill="#F2EFE9" className="font-mono">
            → 像素 u = {proj2.pixelIdeal.x.toFixed(1)} px
          </text>
          <text x="458" y="268" fontSize="9.5" fill="#9BA3AE" className="font-mono">
            v = {proj2.pixelIdeal.y.toFixed(1)} px · K 保持恒定
          </text>

          <CalloutTag ax={camWorldX} ay={camWorldY + 14} tx={355} ty={386} text="移动拍 N 帧：共享 1 套硬件内参 K，产生 N 组独立外参 [Rᵢ | tᵢ]" tone="dark" width={376} />
        </g>
      )}

      {/* ==================== STEP 3: EXACT 5-STAGE PROJECTION PIPELINE + ZHANG DOF MATH ==================== */}
      {w3 > 0.01 && (
        <g opacity={w3}>
          <text x="360" y="70" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--studio-ink)">
            完整五阶透视成像链：s·[u, v, 1]ᵀ = K · D( π([R|t]·P_w) )  (齐次尺度 s = Z_c = {proj3.pCam.z.toFixed(2)}m)
          </text>

          <line x1="84" y1="126" x2="636" y2="126" stroke="var(--studio-ink)" strokeOpacity="0.25" strokeWidth="2.8" />
          {[
            { x: 84, title: '1. 世界 P_w', sub: '(1.40,-0.60,4.0)', c: '#0D9488' },
            { x: 222, title: '2. 外参 [R|t]', sub: `(${proj3.pCam.x.toFixed(2)},${proj3.pCam.y.toFixed(2)},${proj3.pCam.z.toFixed(2)})`, c: '#C67D1A' },
            { x: 360, title: '3. ÷Z_c 归一', sub: `(${proj3.normalized.x.toFixed(3)},${proj3.normalized.y.toFixed(3)})`, c: '#2563EB' },
            { x: 498, title: '4. 畸变 D(k,p)', sub: `(${proj3.distorted.x.toFixed(3)},${proj3.distorted.y.toFixed(3)})`, c: '#7C3AED' },
            { x: 636, title: '5. ×K 像素', sub: `(${proj3.pixelDistorted.x.toFixed(0)}, ${proj3.pixelDistorted.y.toFixed(0)})px`, c: '#DC5B3E' },
          ].map((g, idx) => {
            const hot = idx === activeGate;
            return (
              <g key={g.title}>
                <rect
                  x={g.x - 58}
                  y="96"
                  width="116"
                  height="60"
                  rx="8"
                  fill={hot ? g.c : 'var(--studio-surface)'}
                  stroke={g.c}
                  strokeWidth={hot ? 2.5 : 1.7}
                />
                <text x={g.x} y="120" textAnchor="middle" fontSize="10.8" fontWeight="700" fill={hot ? '#FFF' : g.c}>
                  {g.title}
                </text>
                <text x={g.x} y="142" textAnchor="middle" fontSize="9.3" fill={hot ? '#F8FAFC' : 'var(--studio-ink-muted)'} className="font-mono">
                  {g.sub}
                </text>
              </g>
            );
          })}

          {/* Traveling coordinate packet transforming along the 5 stages */}
          <circle cx={tokenX} cy="166" r="5.5" fill="#DC5B3E" stroke="#FFF" strokeWidth="1.6" />

          {/* Bottom Left: Zhang's Checkerboard Calibration with Explicit DOF & RMS Formula */}
          <rect x="36" y="192" width="342" height="188" rx="12" fill="var(--studio-surface)" stroke="var(--studio-ink)" strokeWidth="1.8" />
          <text x="207" y="214" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="var(--studio-ink)">
            张正友棋盘格标定：自由度与重投影目标
          </text>
          {/* Crisp 4x3 checkerboard */}
          <g transform="translate(242, 228)">
            {Array.from({ length: 3 }).map((_, r) =>
              Array.from({ length: 4 }).map((__, c) => (
                <rect
                  key={`${r}-${c}`}
                  x={c * 24}
                  y={r * 21}
                  width="24"
                  height="21"
                  fill={(r + c) % 2 === 0 ? '#1B1F24' : '#F4F1EA'}
                  stroke="#1B1F24"
                  strokeWidth="0.8"
                />
              ))
            )}
            <text x="48" y="78" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#0D9488" className="font-mono">
              Z_board=0 · 25.00mm
            </text>
          </g>
          {/* 3 Multi-angle calibration cameras pulsing sequentially */}
          {[
            { cx: 108, cy: 242, ang: 10, lbl: 'R₁,t₁' },
            { cx: 92, cy: 282, ang: -10, lbl: 'R₂,t₂' },
            { cx: 124, cy: 316, ang: -26, lbl: 'R₃,t₃' },
          ].map((shot, i) => {
            const hot = i === activeCalibShot;
            return (
              <g key={shot.lbl} opacity={hot ? 1 : 0.42}>
                {hot && <line x1={shot.cx + 12} y1={shot.cy} x2="242" y2="260" stroke="#DC5B3E" strokeWidth="1.9" className="anim-flow" />}
                <IsoCameraIcon cx={shot.cx} cy={shot.cy} angleDeg={shot.ang} color={hot ? '#DC5B3E' : '#2563EB'} fovLength={hot ? 50 : 30} fovSpread={15} />
                <text x={shot.cx - 26} y={shot.cy + 4} textAnchor="end" fontSize="9.2" fontWeight="700" fill={hot ? '#DC5B3E' : 'var(--studio-ink-muted)'} className="font-mono">
                  {shot.lbl}
                </text>
              </g>
            );
          })}
          <text x="207" y="346" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#2563EB" className="font-mono">
            未知数 = 1×(K,D)[8~9维] + M×[Rᵢ|tᵢ][6M维]
          </text>
          <text x="207" y="366" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#0D9488" className="font-mono">
            RMS = √(1/N Σ‖π(K,D,Rᵢ,tᵢ,Xⱼ)−xᵢⱼ‖²) &lt; 0.15px
          </text>

          {/* Bottom Right: Multi-Sensor Rigid Extrinsic Chain */}
          <rect x="394" y="192" width="290" height="188" rx="12" fill="#1B1F24" stroke="#2563EB" strokeWidth="1.8" />
          <text x="539" y="214" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#FFF">
            多传感器硬件刚体外参链 (出厂/靶标固化)
          </text>
          {[
            { y: 250, from: 'RTK 天线', to: 'IMU 中心', tag: 'Lever-Arm (±2mm)', c: '#F59E0B' },
            { y: 298, from: 'LiDAR {L}', to: 'Camera {C}', tag: 'T_C←L (<0.1°)', c: '#2DD4BF' },
            { y: 346, from: 'IMU {I}', to: 'Camera {C}', tag: 'T_C←I + Δt<1ms', c: '#93C5FD' },
          ].map((row) => (
            <g key={row.tag}>
              <rect x="410" y={row.y - 14} width="76" height="28" rx="5" fill="#2A3038" stroke={row.c} strokeWidth="1.2" />
              <text x="448" y={row.y + 4} textAnchor="middle" fontSize="9.8" fontWeight="700" fill="#FFF">{row.from}</text>
              <line x1="488" y1={row.y} x2="584" y2={row.y} stroke={row.c} strokeWidth="2" className="anim-flow" />
              <text x="536" y={row.y - 5} textAnchor="middle" fontSize="9.2" fontWeight="700" fill={row.c} className="font-mono">{row.tag}</text>
              <rect x="588" y={row.y - 14} width="80" height="28" rx="5" fill="#2A3038" stroke={row.c} strokeWidth="1.2" />
              <text x="628" y={row.y + 4} textAnchor="middle" fontSize="9.8" fontWeight="700" fill="#FFF">{row.to}</text>
            </g>
          ))}
        </g>
      )}

      {/* ==================== STEP 4: EXACT 2D STEREO TRIANGULATION RAY INTERSECTION ==================== */}
      {w4 > 0.01 && (
        <g opacity={w4}>
          {/* True Architectural Surface Wall at Z = 6.00m + Unified Pavilion silhouette */}
          <line x1="112" y1={trueSvgY} x2="608" y2={trueSvgY} stroke="#0D9488" strokeWidth="3.6" />
          <g opacity="0.88">
            <UnifiedSubject mode="elevation" originX={trueSvgX} originY={trueSvgY} scale={0.56} tint="teal" />
          </g>
          <text x="112" y={trueSvgY - 10} fontSize="10.2" fontWeight="700" fill="#0D9488" className="font-mono">
            示范亭真实立面 Z_true = 6.00m
          </text>

          {/* Ghosted Double-Edge 3DGS Reconstruction at the exact triangulated depth drift! */}
          {errLevel > 0.15 && (
            <g opacity={Math.min(0.95, 0.36 + errLevel * 0.28)}>
              <line
                x1="140"
                y1={estSvgY}
                x2="580"
                y2={estSvgY}
                stroke="#DC5B3E"
                strokeWidth="2.4"
                strokeDasharray="7 4"
              />
              <UnifiedSubject mode="elevation" originX={estSvgX} originY={estSvgY} scale={0.56} tint="ghost" />
              <ellipse cx={estSvgX} cy={estSvgY} rx="20" ry="9" fill="#DC5B3E" fillOpacity="0.34" stroke="#DC5B3E" strokeWidth="1.6" />
              <circle cx={estSvgX} cy={estSvgY} r="4.2" fill="#DC5B3E" stroke="#FFF" strokeWidth="1.2" />
              <rect
                x={Math.min(460, estSvgX + 26)}
                y={estSvgY - 22}
                width="132"
                height="20"
                rx="4"
                fill="var(--studio-surface)"
                stroke="#DC5B3E"
                strokeWidth="1.2"
              />
              <text
                x={Math.min(460, estSvgX + 26) + 66}
                y={estSvgY - 8}
                textAnchor="middle"
                fontSize="9.8"
                fontWeight="700"
                fill="#DC5B3E"
                className="font-mono"
              >
                P_est (Z={stereo.zEst.toFixed(2)}m{stereo.divergent ? '+' : ''})
              </text>
            </g>
          )}

          {/* Ideal True Rays (faint teal reference converging cleanly at P_true) */}
          <line x1={camASvgX} y1={camSvgY} x2={trueSvgX} y2={trueSvgY} stroke="#0D9488" strokeOpacity="0.35" strokeWidth="1.6" strokeDasharray="4 4" />
          <line x1={camBSvgX} y1={camSvgY} x2={trueSvgX} y2={trueSvgY} stroke="#0D9488" strokeOpacity="0.35" strokeWidth="1.6" strokeDasharray="4 4" />

          {/* Exact Perturbed Miscalibrated Rays from Cam A & Cam B through their exact wall hits to P_est */}
          <line
            x1={camASvgX}
            y1={camSvgY}
            x2={estSvgX}
            y2={estSvgY}
            stroke={errLevel < 0.3 ? '#0D9488' : '#DC5B3E'}
            strokeWidth="2.4"
          />
          <line
            x1={camBSvgX}
            y1={camSvgY}
            x2={estSvgX}
            y2={estSvgY}
            stroke={errLevel < 0.3 ? '#2563EB' : '#DC5B3E'}
            strokeWidth="2.4"
          />

          {/* Traveling triangulation photons along exact perturbed rays */}
          <circle
            cx={lerp(camASvgX, estSvgX, rayPulse4)}
            cy={lerp(camSvgY, estSvgY, rayPulse4)}
            r="4.2"
            fill={errLevel < 0.3 ? '#0D9488' : '#DC5B3E'}
          />
          <circle
            cx={lerp(camBSvgX, estSvgX, rayPulse4)}
            cy={lerp(camSvgY, estSvgY, rayPulse4)}
            r="4.2"
            fill={errLevel < 0.3 ? '#2563EB' : '#DC5B3E'}
          />

          {/* Exact Lateral Miss Gap on the Physical Wall (Z = 6.00m) — Label placed cleanly outside rays! */}
          {Math.abs(rayAWallSvgX - rayBWallSvgX) > 3 && (
            <g>
              <line
                x1={rayAWallSvgX}
                y1={trueSvgY}
                x2={rayBWallSvgX}
                y2={trueSvgY}
                stroke="#DC5B3E"
                strokeWidth="4.4"
              />
              <circle cx={rayAWallSvgX} cy={trueSvgY} r="3.6" fill="#DC5B3E" />
              <circle cx={rayBWallSvgX} cy={trueSvgY} r="3.6" fill="#DC5B3E" />
              <line
                x1={Math.max(rayAWallSvgX, rayBWallSvgX) + 4}
                y1={trueSvgY + 12}
                x2={Math.max(438, Math.max(rayAWallSvgX, rayBWallSvgX) + 28)}
                y2={trueSvgY + 12}
                stroke="#DC5B3E"
                strokeOpacity="0.6"
                strokeWidth="1.2"
              />
              <text
                x={Math.max(444, Math.max(rayAWallSvgX, rayBWallSvgX) + 32)}
                y={trueSvgY + 16}
                textAnchor="start"
                fontSize="9.8"
                fontWeight="700"
                fill="#DC5B3E"
                className="font-mono"
              >
                墙面脱靶间距 = {impact.rayMissCm} cm
              </text>
            </g>
          )}

          {/* Baseline dimension bracket B = 1.20m */}
          <line x1={camASvgX} y1={camSvgY + 18} x2={camBSvgX} y2={camSvgY + 18} stroke="var(--studio-ink)" strokeOpacity="0.45" strokeWidth="1.2" strokeDasharray="3 3" />
          <text x="360" y={camSvgY + 14} textAnchor="middle" fontSize="9.8" fontWeight="700" fill="var(--studio-ink-muted)" className="font-mono">
            基线 B = 1.20 m
          </text>

          {/* Second Camera B */}
          <IsoCameraIcon
            cx={camBSvgX}
            cy={camSvgY}
            angleDeg={-124 - yawErrDeg * 4.5}
            color={errLevel < 0.3 ? '#2563EB' : '#DC5B3E'}
            label="Cam B"
            fovLength={68}
            fovSpread={20}
          />

          {/* Live Error Propagation Telemetry Strip */}
          <rect x="52" y="346" width="616" height="58" rx="10" fill="#1B1F24" stroke={impact.severity === '精准标定' ? '#0D9488' : impact.severity === '轻度偏移' ? '#C67D1A' : '#DC5B3E'} strokeWidth="2" />
          <text x="134" y="369" textAnchor="middle" fontSize="9.8" fill="#9BA3AE">注入参数偏差</text>
          <text x="134" y="390" textAnchor="middle" fontSize="11" fontWeight="700" fill="#F2EFE9" className="font-mono">
            Δf={focalErrPct}% · Δθ={yawErrDeg}°
          </text>

          <text x="284" y="369" textAnchor="middle" fontSize="9.8" fill="#9BA3AE">重投影误差</text>
          <text x="284" y="390" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={impact.reprojErrorPx < 1 ? '#2DD4BF' : '#F49A83'} className="font-mono">
            {impact.reprojErrorPx} px
          </text>

          <text x="444" y="369" textAnchor="middle" fontSize="9.8" fill="#9BA3AE">三角化深度 Z_est (ΔZ)</text>
          <text x="444" y="390" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={impact.depthErrorCm < 5 ? '#2DD4BF' : '#F59E0B'} className="font-mono">
            {stereo.zEst.toFixed(2)}m (Δ{impact.depthErrorCm}cm)
          </text>

          <text x="596" y="369" textAnchor="middle" fontSize="9.8" fill="#9BA3AE">3DGS 画质代价</text>
          <text x="596" y="390" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={impact.severity === '精准标定' ? '#2DD4BF' : '#DC5B3E'} className="font-mono">
            {impact.psnrDropDb <= 0.1 ? '锐利无损' : `-${impact.psnrDropDb} dB`}
          </text>

          <CalloutTag
            ax={trueSvgX}
            ay={trueSvgY}
            tx={360}
            ty={64}
            text={
              impact.severity === '精准标定'
                ? '内外参精准：双目射线精确交汇于 P_true (6.00m) · 几何零重影'
                : `标定失准 (${impact.severity})：Z 漂移 ${impact.depthErrorCm}cm → 3DGS 双层鬼影!`
            }
            tone={impact.severity === '精准标定' ? 'teal' : impact.severity === '轻度偏移' ? 'amber' : 'vermilion'}
            width={362}
          />
        </g>
      )}

      {/* ==================== PERSISTENT HERO CAMERA BODY (Steps 0 -> 2 -> 4) ==================== */}
      {heroCamOpacity > 0.01 && w1 < 0.6 && w3 < 0.6 && (
        <g opacity={heroCamOpacity * (1 - w1) * (1 - w3)}>
          <IsoCameraIcon
            cx={heroCamX}
            cy={heroCamY}
            angleDeg={heroCamAng}
            color="#DC5B3E"
            label={w4 > 0.5 ? 'Cam A' : w2 > 0.5 ? '相机 {C}' : undefined}
            fovLength={w0 > 0.5 ? 0 : 72}
            fovSpread={22}
          />
        </g>
      )}

      {/* ==================== PERSISTENT HERO 3D POINT P — Anchors causality across ALL 5 steps ==================== */}
      <g opacity={heroOpacity}>
        <circle cx={heroPx} cy={heroPy} r={10 + Math.sin(time * 3.2) * 2.2} fill="#DC5B3E" fillOpacity="0.18" />
        <circle cx={heroPx} cy={heroPy} r="5.8" fill="#DC5B3E" stroke="var(--studio-surface)" strokeWidth="1.8" />
      </g>
    </g>
  );
};
