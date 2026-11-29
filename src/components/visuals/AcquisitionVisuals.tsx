import React from 'react';
import { applyBrownConradyDistortion } from '../../utils/gsMath';
import { lerp, sampleTimeline, stepWeight } from '../../utils/scene3d';
import { CalloutTag, IsoBlock, IsoCameraIcon, UnifiedSubject } from './SvgPrimitives';

export interface LiveVisualProps {
  stepIndex: number;
  smoothStep: number;
  controlValue: number;
  time: number;
  orbitYaw: number;
  orbitPitch: number;
}

/**
 * Lesson 01-1: Pinhole RGB Camera Capture & Multi-view Parallax
 * Continuous Choreography: Persistent Hero Building + Camera A glide across all 5 steps.
 */
export const RgbPinholeVisual: React.FC<LiveVisualProps> = ({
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

  // Persistent Unified Hero Pavilion glides seamlessly across every step of Lesson 01-1
  const bldX = sampleTimeline(smoothStep, [240, 360, 523, 435, 154]);
  const bldY = sampleTimeline(smoothStep, [196, 262, 232, 242, 282]);
  const bldScale = sampleTimeline(smoothStep, [1.05, 1.18, 0.92, 0.82, 1.08]);

  // Step 0 live parameters
  const baseline = w0 > 0.05 ? controlValue || 1.3 : 1.3;
  const offset = Math.round(baseline * 54);
  const centerX = 240;
  const cam1X = centerX - offset;
  const cam2X = centerX + offset;
  const targetX = centerX;
  const targetY = 122;
  const angleDeg = Math.round((2 * Math.atan(offset / 205) * 180) / Math.PI);
  const disparityPx = Math.round(baseline * 46);
  const pulseT = (time * 0.65) % 1;
  const dotShift = Math.min(44, baseline * 18);

  // Step 1 live orbit camera coordinates + previous keyframe frustum (for real overlap wedge!)
  const orbitAngle = time * 0.85 + orbitYaw;
  const prevOrbitAngle = orbitAngle - 0.52; // ~30 deg behind => ~75% overlap
  const orbitCamX = 360 + Math.cos(orbitAngle) * 205;
  const orbitCamY = 232 + Math.sin(orbitAngle) * 82;
  const prevCamX = 360 + Math.cos(prevOrbitAngle) * 205;
  const prevCamY = 232 + Math.sin(prevOrbitAngle) * 82;
  const orbitLookDeg = (Math.atan2(232 - orbitCamY, 360 - orbitCamX) * 180) / Math.PI;
  const flash = Math.pow(Math.max(0, Math.sin(time * 5)), 8);

  // Persistent Hero Camera glides between Step 0 (Cam A) -> Step 1 (Orbiting Cam) -> Step 3 (Optical Center)
  const heroCamOpacity = Math.max(w0, w1, w3);
  const heroCamX =
    smoothStep <= 1
      ? lerp(cam1X, orbitCamX, smoothStep)
      : smoothStep <= 3
        ? lerp(orbitCamX, 115, Math.min(1, (smoothStep - 1) / 2))
        : 115;
  const heroCamY =
    smoothStep <= 1
      ? lerp(322, orbitCamY, smoothStep)
      : smoothStep <= 3
        ? lerp(orbitCamY, 215, Math.min(1, (smoothStep - 1) / 2))
        : 215;
  const heroCamAngle =
    smoothStep <= 1
      ? lerp(-90 + Math.atan2(offset, 200) * 57.3, orbitLookDeg, smoothStep)
      : lerp(orbitLookDeg, 0, Math.min(1, (smoothStep - 1) / 2));

  // Step 2 live AE flicker
  const aeWave = Math.sin(time * 2.6);
  const jitterX = Math.sin(time * 9) * 8;
  const bgLuminance = Math.round(195 + aeWave * 52);
  const aeHex = `rgb(${bgLuminance}, ${bgLuminance - 6}, ${bgLuminance - 14})`;

  // Step 3 live focal length bench
  const focalMm = w3 > 0.05 ? controlValue || 28 : 28;
  const planeDist = 52 + ((focalMm - 16) / (85 - 16)) * 112;
  const planeX = 115 + planeDist;
  const fovDeg = Math.round((2 * Math.atan(18 / focalMm) * 180) / Math.PI);
  const halfH = Math.min(110, 76 * (28 / focalMm));
  const zoomScale = focalMm / 28;

  // Step 4 walking pedestrian & scanner
  const walkX = 236 + Math.sin(time * 1.6) * 28;
  const scanY = 144 + ((time * 75) % 156);

  return (
    <g>
      {/* STEP 0 BACKGROUND / RIGHT DUAL SENSOR VIEW */}
      {w0 > 0.01 && (
        <g opacity={w0}>
          <circle cx={targetX} cy={targetY} r={11 + Math.sin(time * 3) * 3} fill="#DC5B3E" fillOpacity="0.18" />
          <line x1={cam1X} y1={322} x2={targetX} y2={targetY} stroke="#DC5B3E" strokeWidth="2.2" className="anim-flow-reverse" />
          <line x1={cam2X} y1={322} x2={targetX} y2={targetY} stroke="#2563EB" strokeWidth="2.2" className="anim-flow-reverse" />
          <circle cx={targetX + (cam1X - targetX) * pulseT} cy={targetY + (322 - targetY) * pulseT} r="4.5" fill="#DC5B3E" />
          <circle cx={targetX + (cam2X - targetX) * pulseT} cy={targetY + (322 - targetY) * pulseT} r="4.5" fill="#2563EB" />
          <circle cx={targetX} cy={targetY} r="5.5" fill="#DC5B3E" stroke="var(--studio-surface)" strokeWidth="2" />

          <line x1={cam1X} y1={382} x2={cam2X} y2={382} stroke="var(--studio-ink)" strokeWidth="2" markerStart="url(#arrow-ink)" markerEnd="url(#arrow-ink)" />
          <rect x={centerX - 46} y={369} width="92" height="24" rx="5" fill="var(--studio-surface)" stroke="var(--studio-ink)" strokeWidth="1.5" />
          <text x={centerX} y="385" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="var(--studio-ink)" className="font-mono">
            B = {baseline.toFixed(1)}m
          </text>

          <IsoCameraIcon cx={cam2X} cy={322} angleDeg={-90 - Math.atan2(offset, 200) * 57.3} color="#2563EB" label="Cam B" fovLength={88} fovSpread={28} />
          <CalloutTag ax={targetX} ay={targetY} tx={centerX + 108} ty={66} text={`交会角 θ = ${angleDeg}°`} tone={angleDeg < 14 ? 'amber' : 'teal'} width={124} />

          <rect x="466" y="64" width="218" height="316" rx="14" fill="var(--studio-surface)" stroke="var(--studio-ink)" strokeWidth="1.8" />
          <text x="575" y="90" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--studio-ink)">实时成像对比 (视差 d)</text>

          <rect x="486" y="106" width="178" height="86" rx="8" fill="#1B1F24" stroke="#DC5B3E" strokeWidth="1.8" />
          <line x1="575" y1="106" x2="575" y2="192" stroke="#64748B" strokeDasharray="3 3" strokeWidth="1" />
          <UnifiedSubject
            mode="elevation"
            originX={575 + dotShift}
            originY={184}
            scale={0.56}
            darkBg
            showLandmark
          />
          <text x="496" y="124" fontSize="10.5" fontWeight="700" fill="#F49A83" className="font-mono">Cam A 画面</text>

          <rect x="486" y="208" width="178" height="86" rx="8" fill="#1B1F24" stroke="#2563EB" strokeWidth="1.8" />
          <line x1="575" y1="208" x2="575" y2="294" stroke="#64748B" strokeDasharray="3 3" strokeWidth="1" />
          <UnifiedSubject
            mode="elevation"
            originX={575 - dotShift}
            originY={286}
            scale={0.56}
            darkBg
            showLandmark
          />
          <text x="496" y="226" fontSize="10.5" fontWeight="700" fill="#93C5FD" className="font-mono">Cam B 画面</text>

          <rect x="486" y="308" width="178" height="56" rx="8" fill="var(--studio-surface-muted)" stroke="var(--studio-border)" />
          <text x="575" y="330" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#DC5B3E" className="font-mono">
            像素视差 d = {disparityPx} px
          </text>
          <text x="575" y="350" textAnchor="middle" fontSize="10.5" fill={angleDeg < 14 ? '#C67D1A' : '#0D9488'}>
            {angleDeg < 14 ? '基线过短：深度噪声极大' : '视差充足：三角化精准稳定'}
          </text>
        </g>
      )}

      {/* STEP 1 BACKGROUND: 3-TIER ORBIT RINGS */}
      {w1 > 0.01 && (
        <g opacity={w1}>
          <ellipse cx="360" cy="286" rx="236" ry="96" fill="none" stroke="var(--studio-ink)" strokeOpacity="0.18" strokeWidth="1.4" strokeDasharray="6 4" />
          <ellipse cx="360" cy="232" rx="205" ry="82" fill="none" stroke="#DC5B3E" strokeWidth="2.2" strokeOpacity="0.65" />
          <ellipse cx="360" cy="168" rx="146" ry="54" fill="none" stroke="#0D9488" strokeWidth="1.6" strokeDasharray="5 4" />
          {/* Previous keyframe frustum k-1 (teal) + Current frame k (vermilion) showing real 75% overlap wedge! */}
          <polygon
            points={`${prevCamX},${prevCamY} ${360 - Math.sin(prevOrbitAngle) * 44},${228 + Math.cos(prevOrbitAngle) * 22} ${360 + Math.sin(prevOrbitAngle) * 44},${228 - Math.cos(prevOrbitAngle) * 22}`}
            fill="#0D9488"
            fillOpacity="0.14"
            stroke="#0D9488"
            strokeWidth="1.2"
            strokeDasharray="4 3"
          />
          <polygon
            points={`${orbitCamX},${orbitCamY} ${360 - Math.sin(orbitAngle) * 44},${228 + Math.cos(orbitAngle) * 22} ${360 + Math.sin(orbitAngle) * 44},${228 - Math.cos(orbitAngle) * 22}`}
            fill="#DC5B3E"
            fillOpacity={0.16 + flash * 0.22}
            stroke="#DC5B3E"
            strokeWidth="1.4"
          />
          {Array.from({ length: 12 }).map((_, i) => {
            const a = (i / 12) * Math.PI * 2;
            const covered = ((orbitAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) >= a;
            return (
              <circle
                key={i}
                cx={360 + Math.cos(a) * 205}
                cy={232 + Math.sin(a) * 82}
                r={covered ? 5.5 : 3.5}
                fill={covered ? '#0D9488' : 'var(--studio-surface)'}
                stroke={covered ? '#0D9488' : 'var(--studio-ink-muted)'}
                strokeWidth="1.6"
              />
            );
          })}
          {flash > 0.25 && (
            <circle cx={orbitCamX} cy={orbitCamY} r={18 + flash * 16} fill="none" stroke="#DC5B3E" strokeWidth="2" strokeOpacity={flash} />
          )}
          <CalloutTag ax={565} ay={232} tx={592} ty={110} text="帧 k-1 与帧 k 重叠 75% 闭环" tone="vermilion" width={175} />
          <CalloutTag ax={506} ay={168} tx={148} ty={104} text="低-中-高三层全覆盖" tone="teal" width={152} />
        </g>
      )}

      {/* STEP 2 FRAMES: BAD AE + ROLLING SHUTTER SKEW VS LOCKED M-MODE (Hero Building lands cleanly inside Right M-Mode Card!) */}
      {w2 > 0.01 && (
        <g opacity={w2}>
          <rect x="52" y="76" width="290" height="292" rx="14" fill="var(--studio-surface)" stroke="#DC5B3E" strokeWidth="2" />
          <rect x="52" y="76" width="290" height="36" rx="14" fill="#DC5B3E" />
          <text x="197" y="99" textAnchor="middle" fill="#FFF" fontSize="12.5" fontWeight="700">自动曝光 AE + 卷帘快门果冻效应</text>

          <rect x="82" y="130" width="230" height="148" rx="10" fill={aeHex} stroke="var(--studio-ink)" strokeWidth="1.6" />
          {/* Physically skewed rolling-shutter distortion of our Unified Pavilion */}
          <g transform={`translate(${197 + jitterX}, 238) skewX(${Math.sin(time * 3.8) * 15})`}>
            <g opacity="0.28" transform="translate(-8, 0)">
              <UnifiedSubject mode="elevation" originX={0} originY={0} scale={0.95} />
            </g>
            <g opacity="0.28" transform="translate(8, 0)">
              <UnifiedSubject mode="elevation" originX={0} originY={0} scale={0.95} />
            </g>
            <UnifiedSubject mode="elevation" originX={0} originY={0} scale={0.95} />
          </g>
          {/* Rolling shutter progressive row readout scanline */}
          <line x1="84" y1={134 + ((time * 90) % 138)} x2="310" y2={134 + ((time * 90) % 138)} stroke="#DC5B3E" strokeWidth="1.8" strokeDasharray="4 3" />
          <ellipse cx={125 + Math.sin(time * 2) * 12} cy="160" rx="22" ry="12" fill="#22262C" fillOpacity="0.28" />
          <text x="197" y="264" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1A1D21" className="font-mono">
            EV 漂移: {aeWave >= 0 ? '+' : ''}{(aeWave * 1.4).toFixed(1)} · 逐行倾斜扭曲
          </text>
          <text x="197" y="316" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#DC5B3E">
            后果：亮度跳变 + 几何扭曲 → 空中浮云
          </text>

          <rect x="378" y="76" width="290" height="292" rx="14" fill="var(--studio-surface)" stroke="#0D9488" strokeWidth="2" />
          <rect x="378" y="76" width="290" height="36" rx="14" fill="#0D9488" />
          <text x="523" y="99" textAnchor="middle" fill="#FFF" fontSize="12.5" fontWeight="700">锁定 M 档曝光 + 全局/高速快门</text>
          <rect x="408" y="130" width="230" height="148" rx="10" fill="#F8F6F0" stroke="var(--studio-ink)" strokeWidth="1.6" />
          <text x="523" y="264" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0D9488" className="font-mono">
            EV 锁定 0.0 · 直线垂直零扭曲
          </text>
          <text x="523" y="316" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#0D9488">
            效果：多视角光度与几何严密一致
          </text>
        </g>
      )}

      {/* STEP 3 OPTICAL BENCH: FOCAL LENGTH + VIEWFINDER */}
      {w3 > 0.01 && (
        <g opacity={w3}>
          <line x1="65" y1="215" x2="495" y2="215" stroke="var(--studio-ink)" strokeWidth="1.3" strokeDasharray="5 4" />
          <text x="115" y="252" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--studio-ink)" className="font-mono">光心 O</text>
          <polygon
            points={`115,215 440,${215 - halfH * 1.3} 440,${215 + halfH * 1.3}`}
            fill="#2563EB"
            fillOpacity="0.09"
            stroke="#2563EB"
            strokeWidth="1.5"
          />
          <polygon
            points={`${planeX - 8},${215 - 66} ${planeX + 10},${215 - 50} ${planeX + 10},${215 + 66} ${planeX - 8},${215 + 50}`}
            fill="url(#hatch-vermilion)"
            stroke="var(--studio-ink)"
            strokeWidth="2"
          />
          <line x1="115" y1="215" x2="435" y2="165" stroke="#DC5B3E" strokeWidth="2.2" className="anim-flow-reverse" />
          <line x1="115" y1="330" x2={planeX} y2="330" stroke="#DC5B3E" strokeWidth="2" markerStart="url(#arrow-vermilion)" markerEnd="url(#arrow-vermilion)" />
          <text x={(115 + planeX) / 2} y="354" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#DC5B3E" className="font-mono">
            f = {focalMm}mm · FOV {fovDeg}°
          </text>

          <rect x="498" y="88" width="182" height="248" rx="12" fill="#1B1F24" stroke="var(--studio-ink)" strokeWidth="1.8" />
          <text x="589" y="114" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#F2EFE9">实时取景器画面</text>
          <clipPath id="viewfinder-clip">
            <rect x="514" y="128" width="150" height="150" rx="6" />
          </clipPath>
          <rect x="514" y="128" width="150" height="150" rx="6" fill="#2A3038" />
          <g clipPath="url(#viewfinder-clip)">
            <g transform={`translate(589, 203) scale(${Math.min(2.2, zoomScale)})`}>
              <UnifiedSubject mode="elevation" originX={0} originY={36} scale={0.92} darkBg showLandmark />
            </g>
          </g>
          <text x="589" y="302" textAnchor="middle" fontSize="10.5" fill="#9BA3AE" className="font-mono">
            {focalMm < 24 ? '超广角：视野宽、边缘易畸变' : focalMm > 50 ? '长焦：视野窄、需拍更多张' : '标准广角：3DGS 黄金焦段'}
          </text>
        </g>
      )}

      {/* STEP 4 FRAMES: DYNAMIC MASKING (Hero Building anchors inside Left Static Frame!) */}
      {w4 > 0.01 && (
        <g opacity={w4}>
          <rect x="64" y="88" width="256" height="242" rx="12" fill="var(--studio-surface)" stroke="var(--studio-ink)" strokeWidth="1.8" />
          <text x="192" y="115" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="var(--studio-ink)">原始训练帧 (含移动干扰)</text>

          <line x1="326" y1="210" x2="394" y2="210" stroke="#DC5B3E" strokeWidth="2.4" className="anim-flow" markerEnd="url(#arrow-vermilion)" />
          <text x="360" y="196" textAnchor="middle" fontSize="11" fontWeight="700" fill="#DC5B3E">SAM2 分割</text>

          <rect x="402" y="88" width="256" height="242" rx="12" fill="#1B1F24" stroke="var(--studio-ink)" strokeWidth="1.8" />
          <text x="530" y="115" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#FFF">实时梯度掩码 (Loss Mask)</text>
          <rect x="422" y="134" width="216" height="176" rx="6" fill="#F8F6F0" />
          <g opacity="0.34">
            <UnifiedSubject mode="elevation" originX={482} originY={294} scale={0.86} tint="teal" />
          </g>
          <text x="480" y="196" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0D9488" className="font-mono">Mask = 1</text>
          <text x="480" y="216" textAnchor="middle" fontSize="10.5" fill="#5C626B">静态建筑回传梯度</text>
          {/* Passing teal backpropagation gradient arrow */}
          <line x1="480" y1="306" x2="480" y2="232" stroke="#0D9488" strokeWidth="2.4" className="anim-flow" markerEnd="url(#arrow-teal)" />

          <g transform={`translate(${402 - 64 + walkX}, 235)`}>
            <rect x="-24" y="-44" width="48" height="86" rx="12" fill="url(#hatch-vermilion)" stroke="#DC5B3E" strokeWidth="2" />
            <rect x="-20" y="-12" width="40" height="22" rx="4" fill="#1B1F24" />
            <text x="0" y="3" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#FFF" className="font-mono">M = 0</text>
            {/* Blocked gradient ray hitting Mask=0 barrier */}
            <line x1="0" y1="70" x2="0" y2="48" stroke="#DC5B3E" strokeWidth="2.2" strokeDasharray="3 3" />
            <text x="0" y="56" textAnchor="middle" fontSize="13" fontWeight="700" fill="#DC5B3E">× ∇=0</text>
          </g>
          <line x1="422" y1={scanY} x2="638" y2={scanY} stroke="#0D9488" strokeWidth="1.8" strokeOpacity="0.65" />
          <CalloutTag ax={530} ay={330} tx={360} ty={376} text="动态像素梯度置零 (∇=0) · 防止空中出现半透明鬼影" tone="vermilion" width={316} />
        </g>
      )}

      {/* PERSISTENT UNIFIED HERO PAVILION — Glides smoothly across all 5 steps! */}
      <UnifiedSubject
        mode="iso"
        originX={bldX}
        originY={bldY}
        scale={bldScale}
        tint={smoothStep > 1.5 && smoothStep < 2.5 ? 'teal' : 'default'}
        showLandmark={w0 > 0.3 || w3 > 0.3}
      />

      {/* Step 4 foreground pedestrian walks in front of the persistent building */}
      {w4 > 0.01 && (
        <g opacity={w4} transform={`translate(${walkX}, 235)`}>
          <circle cx="0" cy="-24" r="10" fill="#DC5B3E" stroke="var(--studio-ink)" strokeWidth="1.6" />
          <rect x="-11" y="-12" width="22" height="36" rx="6" fill="#DC5B3E" stroke="var(--studio-ink)" strokeWidth="1.6" />
          <text x="0" y="42" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#DC5B3E">移动行人</text>
        </g>
      )}

      {/* PERSISTENT HERO CAMERA A — Glides seamlessly from Step 0 -> Step 1 -> Step 3 */}
      {heroCamOpacity > 0.01 && (
        <g opacity={heroCamOpacity}>
          <IsoCameraIcon
            cx={heroCamX}
            cy={heroCamY}
            angleDeg={heroCamAngle}
            color="#DC5B3E"
            label={w0 > 0.5 ? 'Cam A' : undefined}
            fovLength={w3 > 0.5 ? 0 : 90}
            fovSpread={28}
          />
        </g>
      )}
    </g>
  );
};

/**
 * Lesson 01-2: Fisheye & 360 Panoramic Cameras
 * Continuous Choreography: Persistent Lens/Dome core glides from Radar FOV -> Radial Distortion -> Unwarp -> ERP Rig -> Native Fisheye-GS.
 */
export const Fisheye360Visual: React.FC<LiveVisualProps> = ({ smoothStep, controlValue, time }) => {
  const w0 = stepWeight(smoothStep, 0);
  const w1 = stepWeight(smoothStep, 1);
  const w2 = stepWeight(smoothStep, 2);
  const w3 = stepWeight(smoothStep, 3);
  const w4 = stepWeight(smoothStep, 4);

  // Persistent Optical Core glides smoothly across all 5 steps
  const lensX = sampleTimeline(smoothStep, [360, 310, 162, 508, 452]);
  const lensY = sampleTimeline(smoothStep, [320, 212, 208, 206, 214]);
  const lensR = sampleTimeline(smoothStep, [18, 9, 92, 24, 14]);

  // Step 0 radar sweep
  const sweepDeg = -170 + ((Math.sin(time * 1.4) + 1) / 2) * 160;
  const sweepRad = (sweepDeg * Math.PI) / 180;
  const landmarks = [
    { x: 165, y: 205, name: '侧墙 A', inPinhole: false },
    { x: 245, y: 125, name: '门框 B', inPinhole: false },
    { x: 360, y: 98, name: '主楼 C', inPinhole: true },
    { x: 475, y: 125, name: '路灯 D', inPinhole: false },
    { x: 555, y: 205, name: '侧墙 E', inPinhole: false },
  ];

  // Step 1 Brown-Conrady grid
  const k1 = w1 > 0.05 ? controlValue : -0.22;
  const gridN = 6;
  const domain = 0.72;
  const gridScale = 162 * (0.4 + 0.6 * w1);
  const refHalf = domain * gridScale;
  const buildLine = (isHorizontal: boolean, fixedIdx: number) => {
    const pts: string[] = [];
    const fixedVal = -domain + (fixedIdx / gridN) * (2 * domain);
    for (let s = 0; s <= 24; s++) {
      const t = -domain + (s / 24) * (2 * domain);
      const nx = isHorizontal ? t : fixedVal;
      const ny = isHorizontal ? fixedVal : t;
      const k2 = k1 < 0 ? Math.abs(k1) * 0.22 : 0;
      const d = applyBrownConradyDistortion(nx, ny, k1, k2);
      pts.push(`${(lensX + d.x * gridScale).toFixed(1)},${(lensY + d.y * gridScale).toFixed(1)}`);
    }
    return pts.join(' ');
  };
  const cornerD = applyBrownConradyDistortion(domain, -domain, k1, k1 < 0 ? Math.abs(k1) * 0.22 : 0);
  const modeLabel = k1 < -0.02 ? '桶形畸变 (Barrel)' : k1 > 0.02 ? '枕形畸变 (Pincushion)' : '理想无畸变 (Pinhole)';

  // Step 2 crop pulse
  const pulse = (Math.sin(time * 2.2) + 1) / 2;

  // Step 3 active virtual camera
  const activeCam = Math.floor(time * 1.3) % 6;
  const scanX = 64 + (activeCam / 6) * 188;

  // Step 4 dome tilt
  const rotDeg = Math.sin(time * 1.4) * 14;

  return (
    <g>
      {/* Step 0: 195 deg Fisheye vs 70 deg Pinhole Radar */}
      {w0 > 0.01 && (
        <g opacity={w0}>
          <path d="M 360 320 L 138 268 A 226 226 0 0 1 582 268 Z" fill="url(#hatch-vermilion)" fillOpacity="0.26" stroke="#DC5B3E" strokeWidth="2.2" />
          <path d="M 360 320 L 266 118 A 220 220 0 0 1 454 118 Z" fill="#2563EB" fillOpacity="0.18" stroke="#2563EB" strokeWidth="2.4" />
          <line
            x1="360"
            y1="320"
            x2={360 + Math.cos(sweepRad) * 218}
            y2={320 + Math.sin(sweepRad) * 218}
            stroke="#DC5B3E"
            strokeWidth="2.4"
            strokeOpacity="0.7"
          />
          {landmarks.map((lm) => {
            const lmAngle = (Math.atan2(lm.y - 320, lm.x - 360) * 180) / Math.PI;
            const isLit = Math.abs(lmAngle - sweepDeg) < 20;
            if (lm.inPinhole) {
              return (
                <g key={lm.name}>
                  <circle cx={lm.x} cy={lm.y + 8} r={isLit ? 26 : 18} fill="#2563EB" fillOpacity={isLit ? 0.18 : 0.08} />
                  <UnifiedSubject mode="iso" originX={lm.x} originY={lm.y + 24} scale={0.46} showLandmark />
                  <text x={lm.x} y={lm.y - 18} textAnchor="middle" fontSize="11" fontWeight="700" fill="#2563EB">
                    示范亭 C
                  </text>
                </g>
              );
            }
            return (
              <g key={lm.name}>
                <circle cx={lm.x} cy={lm.y} r={isLit ? 12 : 7} fill="#DC5B3E" fillOpacity={isLit ? 0.25 : 0.12} />
                <circle cx={lm.x} cy={lm.y} r="5.5" fill="#DC5B3E" />
                <text x={lm.x} y={lm.y - 12} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--studio-ink)">
                  {lm.name}
                </text>
              </g>
            );
          })}
          <text x="360" y="210" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#2563EB">针孔 70° 仅见 1 地标</text>
          <CalloutTag ax={520} ay={228} tx={586} ty={352} text="鱼眼 195° 单帧全收 5 地标" tone="vermilion" width={175} />
        </g>
      )}

      {/* Step 1: Radial Brown-Conrady Grid blooming around Persistent Lens */}
      {w1 > 0.01 && (
        <g opacity={w1}>
          <rect x={lensX - refHalf} y={lensY - refHalf} width={refHalf * 2} height={refHalf * 2} fill="none" stroke="var(--studio-ink)" strokeOpacity="0.24" strokeDasharray="5 5" strokeWidth="1.5" />
          {Array.from({ length: gridN + 1 }).map((_, idx) => (
            <React.Fragment key={idx}>
              <polyline
                points={buildLine(true, idx)}
                fill="none"
                stroke={idx === 0 || idx === gridN ? '#DC5B3E' : 'var(--studio-ink)'}
                strokeWidth={idx === 0 || idx === gridN ? 2.4 : 1.4}
                strokeOpacity={idx === 0 || idx === gridN ? 1 : 0.72}
              />
              <polyline
                points={buildLine(false, idx)}
                fill="none"
                stroke={idx === 0 || idx === gridN ? '#DC5B3E' : 'var(--studio-ink)'}
                strokeWidth={idx === 0 || idx === gridN ? 2.4 : 1.4}
                strokeOpacity={idx === 0 || idx === gridN ? 1 : 0.72}
              />
            </React.Fragment>
          ))}
          <line
            x1={lensX + refHalf}
            y1={lensY - refHalf}
            x2={lensX + cornerD.x * gridScale}
            y2={lensY + cornerD.y * gridScale}
            stroke="#2563EB"
            strokeWidth="2.5"
            markerEnd="url(#arrow-cobalt)"
          />
          <rect x="502" y="108" width="182" height="202" rx="12" fill="var(--studio-surface)" stroke="var(--studio-ink)" strokeWidth="1.6" />
          <text x="593" y="138" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--studio-ink)">畸变状态实时读数</text>
          <text x="593" y="178" textAnchor="middle" fontSize="22" fontWeight="700" fill="#DC5B3E" className="font-mono">
            k₁ = {k1.toFixed(2)}
          </text>
          <text x="593" y="212" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--studio-ink)">{modeLabel}</text>
          <text x="593" y="246" textAnchor="middle" fontSize="11" fill="var(--studio-ink-muted)">
            角点半径比 {(Math.hypot(cornerD.x, cornerD.y) / Math.hypot(domain, domain)).toFixed(2)}x
          </text>
          <text x="593" y="282" textAnchor="middle" fontSize="10.5" fill="#2563EB">
            蓝箭头 = 像素径向偏移量
          </text>
        </g>
      )}

      {/* Step 2: Undistort Remap + Valid Crop Box */}
      {w2 > 0.01 && (
        <g opacity={w2}>
          <rect x="56" y="102" width="212" height="212" rx="14" fill="#1B1F24" stroke="var(--studio-ink)" strokeWidth="1.8" />
          <text x="162" y="344" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--studio-ink)">原始 180° 鱼眼像素</text>
          <line x1="280" y1="208" x2="390" y2="208" stroke="#DC5B3E" strokeWidth="2.8" className="anim-flow" markerEnd="url(#arrow-vermilion)" />
          <text x="335" y="192" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#DC5B3E">cv2.remap()</text>
          <text x="335" y="228" textAnchor="middle" fontSize="10.5" fill="var(--studio-ink-muted)">展开为针孔平面</text>
          <path
            d="M 406 96 Q 530 136 654 96 Q 618 208 654 320 Q 530 280 406 320 Q 442 208 406 96 Z"
            fill="url(#hatch-amber)"
            stroke="#C67D1A"
            strokeWidth="2"
          />
          <rect
            x="452"
            y="138"
            width="156"
            height="140"
            rx="4"
            fill="var(--studio-surface)"
            stroke="#0D9488"
            strokeWidth={2.2 + pulse * 1.4}
          />
          <g opacity="0.45">
            <UnifiedSubject mode="elevation" originX={530} originY={224} scale={0.78} tint="teal" />
          </g>
          <text x="530" y="248" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#0D9488">保留有效针孔区</text>
          <text x="530" y="266" textAnchor="middle" fontSize="10" fill="var(--studio-ink-muted)">(~60% 原始视野)</text>
          <text x="530" y="348" textAnchor="middle" fontSize="12" fontWeight="700" fill="#C67D1A">边缘斜线区严重拉伸被迫裁切</text>
        </g>
      )}

      {/* Step 3: 360 ERP -> 6-Camera Virtual Rig */}
      {w3 > 0.01 && (
        <g opacity={w3}>
          <rect x="52" y="138" width="212" height="122" rx="10" fill="url(#hatch-cobalt)" stroke="var(--studio-ink)" strokeWidth="2" />
          <rect x="64" y="150" width="188" height="98" rx="5" fill="var(--studio-surface)" stroke="var(--studio-ink)" strokeWidth="1.2" />
          <path d="M 64 198 Q 112 172 158 198 T 252 198" fill="none" stroke="#2563EB" strokeWidth="2.2" />
          <rect x={scanX} y="150" width="32" height="76" fill="#DC5B3E" fillOpacity="0.28" stroke="#DC5B3E" strokeWidth="2" />
          <rect x="64" y="228" width="188" height="20" fill="#DC5B3E" fillOpacity="0.22" />
          <text x="158" y="242" textAnchor="middle" fontSize="10" fontWeight="700" fill="#DC5B3E">底部 Nadir 自拍杆 (自动丢弃)</text>
          <text x="158" y="124" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--studio-ink)">360° ERP 全景展开图</text>
          <line x1="274" y1="200" x2="344" y2="200" stroke="#DC5B3E" strokeWidth="2.4" className="anim-flow" markerEnd="url(#arrow-vermilion)" />

          <g transform="translate(508, 206)">
            {[0, 60, 120, 180, 240, 300].map((deg, idx) => {
              const rad = (deg * Math.PI) / 180;
              const px = Math.cos(rad) * 100;
              const py = Math.sin(rad) * 100;
              const isHot = idx === activeCam;
              return (
                <g key={deg}>
                  <line
                    x1={Math.cos(rad) * 26}
                    y1={Math.sin(rad) * 26}
                    x2={px * 0.72}
                    y2={py * 0.72}
                    stroke={isHot ? '#DC5B3E' : 'var(--studio-ink-muted)'}
                    strokeWidth={isHot ? 2.8 : 1.4}
                  />
                  <rect
                    x={px - 27}
                    y={py - 16}
                    width="54"
                    height="32"
                    rx="6"
                    fill={isHot ? '#DC5B3E' : 'var(--studio-surface)'}
                    stroke={isHot ? '#DC5B3E' : 'var(--studio-ink)'}
                    strokeWidth={isHot ? 2.2 : 1.5}
                  />
                  <text x={px} y={py + 4} textAnchor="middle" fontSize="10.5" fontWeight="700" fill={isHot ? '#FFF' : 'var(--studio-ink)'} className="font-mono">
                    {deg}°
                  </text>
                </g>
              );
            })}
          </g>
          <CalloutTag ax={508} ay={332} tx={508} ty={378} text={`当前切分虚拟视图 #${activeCam + 1} (${activeCam * 60}°) · 共享球心`} tone="teal" width={275} />
        </g>
      )}

      {/* Step 4: Native Fisheye-GS Direct Dome Splatting */}
      {w4 > 0.01 && (
        <g opacity={w4}>
          <g transform={`translate(168, 214) rotate(${rotDeg})`}>
            <ellipse cx="0" cy="0" rx="68" ry="38" fill="url(#hatch-cobalt)" stroke="var(--studio-ink)" strokeWidth="2.2" />
            <text x="0" y="5" textAnchor="middle" fontSize="12" fontWeight="700" fill="#1B1F24" className="font-mono">3D Σ</text>
          </g>
          <line x1="242" y1="214" x2="386" y2="214" stroke="#DC5B3E" strokeWidth="2.6" className="anim-flow" markerEnd="url(#arrow-vermilion)" />
          <rect x="262" y="172" width="106" height="30" rx="6" fill="#1B1F24" />
          <text x="315" y="191" textAnchor="middle" fill="#FFF" fontSize="11.5" fontWeight="700" className="font-mono">J_fisheye</text>
          <path d="M 418 96 Q 498 214 418 332" fill="none" stroke="var(--studio-ink)" strokeWidth="3.5" />
          <path d="M 418 96 Q 542 214 418 332" fill="url(#hatch-vermilion)" fillOpacity="0.2" stroke="#DC5B3E" strokeWidth="1.8" strokeDasharray="5 4" />
          <ellipse cx="466" cy={184 + rotDeg * 0.6} rx="24" ry="12" transform={`rotate(-24 466 ${184 + rotDeg * 0.6})`} fill="#DC5B3E" fillOpacity="0.58" stroke="#DC5B3E" strokeWidth="2" />
          <ellipse cx="468" cy={246 - rotDeg * 0.4} rx="20" ry="10" transform={`rotate(20 468 ${246 - rotDeg * 0.4})`} fill="#0D9488" fillOpacity="0.58" stroke="#0D9488" strokeWidth="2" />
          <CalloutTag ax={466} ay={184} tx={582} ty={124} text="球面直接光栅化 Splat" tone="vermilion" width={154} />
          <CalloutTag ax={468} ay={246} tx={582} ty={312} text="100% 保留 180° 边缘像素" tone="teal" width={166} />
        </g>
      )}

      {/* PERSISTENT OPTICAL LENS CORE — Glides & morphs smoothly across all 5 steps! */}
      <g transform={`translate(${lensX}, ${lensY})`}>
        {w2 > 0.15 ? (
          <g opacity={Math.max(w2, 0.35)}>
            <circle cx="0" cy="0" r={lensR} fill="var(--studio-surface)" stroke="#DC5B3E" strokeWidth="2.4" />
            <ellipse cx="0" cy="0" rx={lensR} ry={lensR * 0.46} fill="none" stroke="var(--studio-ink)" strokeOpacity="0.35" strokeWidth="1.4" />
            <ellipse cx="0" cy="0" rx={lensR * 0.46} ry={lensR} fill="none" stroke="var(--studio-ink)" strokeOpacity="0.35" strokeWidth="1.4" />
          </g>
        ) : w3 > 0.4 ? (
          <g>
            <circle cx="0" cy="0" r={lensR} fill="#1B1F24" stroke="var(--studio-ink)" strokeWidth="2" />
            <text x="0" y="4" textAnchor="middle" fill="#FFF" fontSize="10.5" fontWeight="700" className="font-mono">RIG</text>
          </g>
        ) : w0 > 0.5 ? (
          <IsoCameraIcon cx={0} cy={0} angleDeg={-90} color="#DC5B3E" fovLength={0} fovSpread={0} />
        ) : (
          <circle cx="0" cy="0" r={Math.max(5, lensR * 0.55)} fill="#DC5B3E" stroke="var(--studio-surface)" strokeWidth="2" />
        )}
      </g>
    </g>
  );
};

/**
 * Lesson 01-3: LiDAR & RGB-D Active Depth Sensing
 * Continuous Choreography: Persistent LiDAR Pulse & Architectural Wall morph across Steps 0-4.
 */
export const LidarDepthVisual: React.FC<LiveVisualProps> = ({ smoothStep, controlValue, time }) => {
  const w0 = stepWeight(smoothStep, 0);
  const w1 = stepWeight(smoothStep, 1);
  const w2 = stepWeight(smoothStep, 2);
  const w3 = stepWeight(smoothStep, 3);
  const w4 = stepWeight(smoothStep, 4);

  const scanIdx = (time * 3.2) % 9;
  const rays = [-76, -57, -38, -19, 0, 19, 38, 57, 76];

  const errDeg = w1 > 0.05 ? controlValue : 0;
  const shiftPx = errDeg * 14;
  const aligned = Math.abs(errDeg) < 0.6;
  const activeRow = Math.floor(time * 4) % 8;

  const pulseX = 95 + ((time * 160) % 480);
  const rayT = (time * 0.9) % 1;
  const hitX = 132 + rayT * 212;
  const holePulse = Math.sin(time * 3) * 4;

  // Persistent Unified Hero Pavilion glides smoothly across Steps 0 -> 3
  const wallOpacity = Math.max(w0, w3);
  const wallX = lerp(426, 355, smoothStep >= 3 ? 1 : Math.max(0, smoothStep - 2));
  const wallY = lerp(266, 250, smoothStep >= 3 ? 1 : Math.max(0, smoothStep - 2));

  // Persistent LiDAR Sensor Unit glides between Step 0 & Step 3 (camera/lidar origin)
  const sensorOpacity = Math.max(w0, w2 * 0.4);

  return (
    <g>
      {/* Step 0: Active LiDAR Sweep + Live Depth Echo Histogram */}
      {w0 > 0.01 && (
        <g opacity={w0}>
          <circle cx="120" cy="224" r={10 + Math.sin(time * 6) * 2.5} fill="#0D9488" fillOpacity="0.28" stroke="#0D9488" strokeWidth="1.8" />
          {rays.map((dy, idx) => {
            const hot = Math.abs(idx - scanIdx) < 1.2;
            const endX = idx < 3 ? 406 : 388 + (idx % 2) * 8;
            const endY = 196 + dy * 0.72;
            return (
              <g key={idx}>
                <line
                  x1="138"
                  y1="230"
                  x2={endX}
                  y2={endY}
                  stroke="#0D9488"
                  strokeWidth={hot ? 2.6 : 1.1}
                  strokeOpacity={hot ? 0.95 : 0.35}
                  className={hot ? 'anim-flow' : undefined}
                />
                <circle cx={endX} cy={endY} r={hot ? 6 : 3.2} fill={hot ? '#DC5B3E' : '#0D9488'} stroke="var(--studio-surface)" strokeWidth="1.2" />
              </g>
            );
          })}

          <rect x="520" y="92" width="160" height="236" rx="12" fill="#1B1F24" stroke="var(--studio-ink)" strokeWidth="1.6" />
          <text x="600" y="118" textAnchor="middle" fill="#FFF" fontSize="11.5" fontWeight="700">实时回波深度图</text>
          {rays.map((_, idx) => {
            const hot = Math.abs(idx - scanIdx) < 1.2;
            const barW = 72 + (idx % 3) * 18;
            return (
              <g key={idx} transform={`translate(540, ${134 + idx * 19})`}>
                <rect width={barW} height="11" rx="3" fill={hot ? '#DC5B3E' : '#2DD4BF'} fillOpacity={hot ? 1 : 0.72} />
                <text x={barW + 6} y="9" fill="#9BA3AE" fontSize="9.5" className="font-mono">
                  {(12.4 + (idx % 3) * 0.8).toFixed(1)}m
                </text>
              </g>
            );
          })}
          <CalloutTag ax={280} ay={204} tx={265} ty={92} text="d = c · Δt / 2 主动激光扫描" tone="teal" width={186} />
        </g>
      )}

      {/* Step 1: Extrinsic Calibration Alignment (Projected Dots on Facade) */}
      {w1 > 0.01 && (
        <g opacity={w1} transform={`translate(0, ${(1 - w1) * 18})`}>
          <rect x="112" y="84" width="496" height="260" rx="12" fill="var(--studio-surface)" stroke="var(--studio-ink)" strokeWidth="2" />
          <UnifiedSubject mode="elevation" originX={360} originY={316} scale={2.2} />

          <g transform={`translate(${shiftPx}, ${Math.abs(errDeg) * 1.8})`}>
            {/* Lower pavilion facade laser return matrix */}
            {Array.from({ length: 5 }).map((_, row) =>
              Array.from({ length: 7 }).map((__, col) => (
                <circle
                  key={`b1-${row}-${col}`}
                  cx={294 + col * 22}
                  cy={226 + row * 19}
                  r={row === activeRow % 5 ? 4.6 : 3.1}
                  fill={aligned ? '#0D9488' : '#DC5B3E'}
                />
              ))
            )}
            {/* Upper red crown laser return matrix */}
            {Array.from({ length: 3 }).map((_, row) =>
              Array.from({ length: 4 }).map((__, col) => (
                <circle
                  key={`b2-${row}-${col}`}
                  cx={327 + col * 22}
                  cy={164 + row * 18}
                  r={row === activeRow % 3 ? 4.6 : 3.1}
                  fill={aligned ? '#0D9488' : '#DC5B3E'}
                />
              ))
            )}
          </g>
          <CalloutTag
            ax={327 + shiftPx}
            ay={164}
            tx={360}
            ty={380}
            text={aligned ? '外参精准对齐 (±0.0°)：激光点贴合示范亭边缘' : `偏航误差 ${errDeg > 0 ? '+' : ''}${errDeg}° · 错位 ${Math.abs(Math.round(shiftPx))}px (严重重影!)`}
            tone={aligned ? 'teal' : 'vermilion'}
            width={326}
          />
        </g>
      )}

      {/* Step 2: Range Wave Comparison (RGB-D vs LiDAR) */}
      {w2 > 0.01 && (
        <g opacity={w2}>
          <text x="86" y="114" fontSize="13" fontWeight="700" fill="var(--studio-ink)">RGB-D / ToF 红外深度相机 (有效 0.3 – 5m)</text>
          <rect x="86" y="128" width="548" height="48" rx="8" fill="var(--studio-surface-muted)" stroke="var(--studio-ink)" strokeWidth="1.5" />
          <rect x="86" y="128" width="142" height="48" rx="8" fill="url(#hatch-cobalt)" stroke="#2563EB" strokeWidth="2" />
          <text x="157" y="157" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#2563EB">高密像素级</text>
          <text x="415" y="157" textAnchor="middle" fontSize="11.5" fill="var(--studio-ink-muted)">超过 5m 噪声飙升 / 强阳光干扰</text>
          {pulseX < 228 && <circle cx={pulseX} cy="152" r="6" fill="#2563EB" />}

          <text x="86" y="232" fontSize="13" fontWeight="700" fill="var(--studio-ink)">激光雷达 LiDAR (有效 0.5 – 150m)</text>
          <rect x="86" y="246" width="548" height="48" rx="8" fill="var(--studio-surface-muted)" stroke="var(--studio-ink)" strokeWidth="1.5" />
          <rect x="86" y="246" width="510" height="48" rx="8" fill="url(#hatch-teal)" stroke="#0D9488" strokeWidth="2" />
          <rect x="210" y="256" width="266" height="28" rx="5" fill="var(--studio-surface)" />
          <text x="343" y="275" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#0D9488">全天候室外厘米级测距 (抗强光)</text>
          <circle cx={Math.min(592, pulseX)} cy="270" r="6.5" fill="#DC5B3E" stroke="#FFF" strokeWidth="1.5" />

          <CalloutTag ax={160} ay={176} tx={225} ty={354} text="室内桌面/手办首选 RGB-D" tone="cobalt" width={178} />
          <CalloutTag ax={520} ay={294} tx={515} ty={354} text="大空间/街景首选 LiDAR" tone="teal" width={166} />
        </g>
      )}

      {/* Step 3: Z-Buffer Occlusion Ray Test */}
      {w3 > 0.01 && (
        <g opacity={w3}>
          <IsoCameraIcon cx={112} cy={222} angleDeg={0} color="#2563EB" label="目标帧" fovLength={135} fovSpread={60} />
          <IsoBlock x={0} y={-20} z={-55} dx={18} dy={144} dz={110} originX={525} originY={238} hatch="amber" label="后墙" />
          <line x1="132" y1="222" x2="345" y2="212" stroke="#0D9488" strokeWidth="2.8" className="anim-flow" />
          <circle cx={hitX} cy={222 - rayT * 10} r="5.5" fill="#0D9488" />
          <circle cx="345" cy="212" r={7 + Math.sin(time * 5) * 2} fill="#0D9488" fillOpacity="0.3" />
          <circle cx="345" cy="212" r="5" fill="#0D9488" />
          <line x1="345" y1="212" x2="525" y2="202" stroke="#DC5B3E" strokeWidth="2" strokeDasharray="5 5" />
          <text x="435" y="196" textAnchor="middle" fontSize="18" fontWeight="700" fill="#DC5B3E">×</text>
          <CalloutTag ax={345} ay={212} tx={295} ty={94} text="Z-Buffer 锁定最近可见表面" tone="teal" width={190} />
          <CalloutTag ax={525} ay={202} tx={548} ty={94} text="剔除墙后穿模点" tone="vermilion" width={132} />
        </g>
      )}

      {/* Step 4: Textureless White Wall Rescue */}
      {w4 > 0.01 && (
        <g opacity={w4}>
          <rect x="58" y="92" width="284" height="256" rx="12" fill="var(--studio-surface)" stroke="var(--studio-ink)" strokeWidth="1.8" />
          <text x="200" y="120" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="var(--studio-ink)">纯视觉 SfM：白墙/路面初始点空洞</text>
          <rect x="88" y="140" width="224" height="148" rx="6" fill="#F8F7F2" stroke="var(--studio-ink)" strokeWidth="1.4" />
          <g opacity="0.28">
            <UnifiedSubject mode="elevation" originX={200} originY={276} scale={1.36} />
          </g>
          {[98, 102, 298, 302].map((x, i) => (
            <circle key={i} cx={x} cy={154 + i * 28} r="3.8" fill="#2563EB" />
          ))}
          <ellipse cx="200" cy="214" rx={58 + holePulse} ry={34 + holePulse * 0.5} fill="url(#hatch-vermilion)" stroke="#DC5B3E" strokeWidth="2" strokeDasharray="5 4" />
          <text x="200" y="218" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#DC5B3E">0 特征点 → 凹陷黑洞</text>

          <rect x="378" y="92" width="284" height="256" rx="12" fill="var(--studio-surface)" stroke="#0D9488" strokeWidth="2" />
          <text x="520" y="120" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#0D9488">RGB + LiDAR 融合：全覆盖均匀 Init Pos</text>
          <rect x="408" y="140" width="224" height="148" rx="6" fill="#F8F7F2" stroke="#0D9488" strokeWidth="1.8" />
          <g opacity="0.28">
            <UnifiedSubject mode="elevation" originX={520} originY={276} scale={1.36} tint="teal" />
          </g>
          {Array.from({ length: 6 }).map((_, r) =>
            Array.from({ length: 9 }).map((__, c) => {
              const wave = Math.sin(time * 3.5 - (r + c) * 0.45) > 0.7;
              return (
                <circle
                  key={`l-${r}-${c}`}
                  cx={426 + c * 23}
                  cy={158 + r * 22}
                  r={wave ? 4.8 : 3.2}
                  fill={wave ? '#DC5B3E' : '#0D9488'}
                />
              );
            })
          )}
          <text x="520" y="322" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#0D9488">Iteration 0 即锁死平面几何 · 收敛快 2x</text>
        </g>
      )}

      {/* PERSISTENT UNIFIED HERO PAVILION (Scanned by LiDAR in Step 0 & Occluder in Step 3) */}
      {wallOpacity > 0.01 && (
        <g opacity={wallOpacity}>
          <UnifiedSubject
            mode="iso"
            originX={wallX}
            originY={wallY}
            scale={w3 > 0.5 ? 1.08 : 1.42}
            tint={w3 > 0.5 ? 'default' : 'teal'}
            label={w3 > 0.5 ? '前景示范亭' : undefined}
          />
        </g>
      )}

      {/* PERSISTENT LIDAR SENSOR */}
      {sensorOpacity > 0.01 && (
        <g opacity={sensorOpacity}>
          <IsoBlock x={-20} y={0} z={-20} dx={40} dy={36} dz={40} originX={120} originY={268} hatch="teal" label="LiDAR" />
        </g>
      )}
    </g>
  );
};

/**
 * Lesson 01-4: IMU & RTK-GNSS Sensor Fusion
 * Continuous Choreography: Persistent Sensor Hub & Output Block carry the pipeline from Scale Ambiguity -> IMU -> LIO -> RTK -> Factor Graph.
 */
export const ImuRtkVisual: React.FC<LiveVisualProps> = ({ smoothStep, time }) => {
  const w0 = stepWeight(smoothStep, 0);
  const w1 = stepWeight(smoothStep, 1);
  const w2 = stepWeight(smoothStep, 2);
  const w3 = stepWeight(smoothStep, 3);
  const w4 = stepWeight(smoothStep, 4);

  const alpha = 1 + ((Math.sin(time * 1.4) + 1) / 2) * 2.1;
  const boxX = 140 + alpha * 102;
  const boxSize = 26 * alpha;

  const wavePts = Array.from({ length: 42 })
    .map((_, i) => {
      const x = 165 + i * 9.5;
      const y = 216 - Math.sin(i * 0.65 + time * 6) * 26 - Math.cos(i * 1.4 - time * 4) * 12;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  const tiltDeg = Math.sin(time * 2) * 14;

  const progress = (time * 0.22) % 1;
  const vx = 115 + progress * 475;
  const driftY = 266 - Math.pow(progress, 1.8) * 86;

  // Persistent Fusion Output Block glides between Step 2 (10Hz Truth) and Step 4 (3DGS Input)
  const outputW = Math.max(w2, w4);
  const outputX = lerp(590, 604, smoothStep >= 4 ? 1 : 0);

  return (
    <g>
      {/* Step 0: Monocular Scale Ambiguity */}
      {w0 > 0.01 && (
        <g opacity={w0}>
          <IsoCameraIcon cx={92} cy={225} angleDeg={0} color="#DC5B3E" label="单目相机" fovLength={0} fovSpread={0} />
          <line x1="108" y1="225" x2="500" y2="110" stroke="var(--studio-ink)" strokeWidth="1.5" strokeDasharray="6 4" />
          <line x1="108" y1="225" x2="500" y2="340" stroke="var(--studio-ink)" strokeWidth="1.5" strokeDasharray="6 4" />
          <UnifiedSubject
            mode="iso"
            originX={boxX}
            originY={225 + 24 * alpha}
            scale={0.4 * alpha}
            showLandmark
          />
          <rect x="520" y="118" width="156" height="196" rx="12" fill="#1B1F24" stroke="var(--studio-ink)" strokeWidth="1.8" />
          <text x="598" y="144" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#FFF">相机看到的像素</text>
          <rect x="546" y="162" width="104" height="104" rx="6" fill="#2A3038" />
          <UnifiedSubject mode="elevation" originX={598} originY={252} scale={0.94} darkBg showLandmark />
          <text x="598" y="292" textAnchor="middle" fontSize="11" fontWeight="700" fill="#2DD4BF" className="font-mono">
            纹丝不动 (完全等价!)
          </text>
          <CalloutTag ax={boxX} ay={225 - boxSize * 0.72} tx={308} ty={78} text={`当前尺度倍率 α = ${alpha.toFixed(1)}x · 像素投影不变`} tone="vermilion" width={262} />
        </g>
      )}

      {/* Step 1: 200Hz IMU Waveform + Gravity Plumb */}
      {w1 > 0.01 && (
        <g opacity={w1}>
          <line x1="72" y1="252" x2="648" y2="252" stroke="var(--studio-ink)" strokeWidth="2" markerEnd="url(#arrow-ink)" />
          <rect x="86" y="136" width="84" height="72" rx="8" fill="#1B1F24" stroke="var(--studio-ink)" strokeWidth="2" />
          <text x="128" y="168" textAnchor="middle" fill="#FFF" fontSize="12" fontWeight="700">Cam k</text>
          <text x="128" y="188" textAnchor="middle" fill="#F49A83" fontSize="10.5" className="font-mono">30 Hz</text>
          <line x1="128" y1="208" x2="128" y2="252" stroke="#DC5B3E" strokeWidth="2.4" />

          <rect x="548" y="136" width="84" height="72" rx="8" fill="#1B1F24" stroke="var(--studio-ink)" strokeWidth="2" />
          <text x="590" y="168" textAnchor="middle" fill="#FFF" fontSize="12" fontWeight="700">Cam k+1</text>
          <text x="590" y="188" textAnchor="middle" fill="#F49A83" fontSize="10.5" className="font-mono">+33 ms</text>
          <line x1="590" y1="208" x2="590" y2="252" stroke="#DC5B3E" strokeWidth="2.4" />

          <polyline points={wavePts} fill="none" stroke="#2563EB" strokeWidth="2.6" />
          <g transform="translate(360, 324)">
            <rect x="-34" y="-14" width="68" height="28" rx="6" fill="var(--studio-surface)" stroke="var(--studio-ink)" strokeWidth="1.8" transform={`rotate(${tiltDeg})`} />
            <line x1="0" y1="0" x2="0" y2="62" stroke="#0D9488" strokeWidth="3" markerEnd="url(#arrow-teal)" />
            <text x="20" y="48" fontSize="11.5" fontWeight="700" fill="#0D9488" className="font-mono">g = 9.81 m/s² (恒定竖直)</text>
          </g>
          <CalloutTag ax={360} ay={192} tx={360} ty={92} text="200–1000Hz IMU 惯性波形无缝桥接帧间剧烈晃动" tone="cobalt" width={302} />
        </g>
      )}

      {/* Step 2: Tightly Coupled LIO (FAST-LIO2) */}
      {w2 > 0.01 && (
        <g opacity={w2}>
          <IsoBlock x={-35} y={10} z={-24} dx={70} dy={40} dz={48} originX={148} originY={185} hatch="cobalt" label="IMU" />
          <IsoBlock x={-35} y={10} z={-24} dx={70} dy={40} dz={48} originX={148} originY={315} hatch="teal" label="LiDAR" />
          <rect x="280" y="162" width="172" height="122" rx="14" fill="#1B1F24" stroke="#0D9488" strokeWidth="2.2" />
          <text x="366" y="202" textAnchor="middle" fill="#FFF" fontSize="13.5" fontWeight="700">紧耦合 IESKF</text>
          <text x="366" y="224" textAnchor="middle" fill="#2DD4BF" fontSize="11" className="font-mono">FAST-LIO2 / LIVO2</text>
          <text x="366" y="250" textAnchor="middle" fill="#CBD5E1" fontSize="10.5">实时去畸变 + 零偏闭环校正</text>
          <line x1="210" y1="184" x2="276" y2="204" stroke="#2563EB" strokeWidth="2.6" className="anim-flow" markerEnd="url(#arrow-cobalt)" />
          <line x1="210" y1="296" x2="276" y2="250" stroke="#0D9488" strokeWidth="2.6" className="anim-flow" markerEnd="url(#arrow-teal)" />
          <line x1="454" y1="224" x2="520" y2="224" stroke="#DC5B3E" strokeWidth="2.8" className="anim-flow" markerEnd="url(#arrow-vermilion)" />
          <text x="590" y="340" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="var(--studio-ink)">厘米级位姿 + 稠密点云</text>
        </g>
      )}

      {/* Step 3: RTK-GNSS Satellite Lock */}
      {w3 > 0.01 && (
        <g opacity={w3}>
          <rect x="312" y="48" width="96" height="34" rx="7" fill="#1B1F24" stroke="#C67D1A" strokeWidth="1.8" />
          <text x="360" y="70" textAnchor="middle" fill="#F59E0B" fontSize="11.5" fontWeight="700" className="font-mono">RTK-GNSS</text>
          <line x1="360" y1="82" x2={vx} y2="266" stroke="#C67D1A" strokeWidth="2.2" className="anim-flow" />
          <path d="M 115 266 Q 345 245 590 180" fill="none" stroke="#DC5B3E" strokeWidth="2.4" strokeDasharray="7 4" />
          <circle cx={vx} cy={driftY} r="6" fill="#DC5B3E" fillOpacity="0.45" stroke="#DC5B3E" strokeWidth="1.8" />
          <line x1={vx} y1={driftY + 6} x2={vx} y2={260} stroke="#0D9488" strokeWidth="2" markerEnd="url(#arrow-teal)" />
          <path d="M 115 266 L 590 266" fill="none" stroke="#0D9488" strokeWidth="3.4" />
          <circle cx={vx} cy="266" r="9" fill="#0D9488" stroke="#FFF" strokeWidth="2.2" />
          {[195, 360, 525].map((x) => (
            <g key={x}>
              <circle cx={x} cy={266} r="4.5" fill="#C67D1A" />
              <text x={x} y={292} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#C67D1A" className="font-mono">Fixed ±1.5cm</text>
            </g>
          ))}
          <rect x="195" y="330" width="330" height="44" rx="8" fill="var(--studio-surface)" stroke="var(--studio-ink)" strokeWidth="1.6" />
          <text x="360" y="357" textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--studio-ink)" className="font-mono">
            P_cam = LocalENU(RTK) - R · LeverArm
          </text>
        </g>
      )}

      {/* Step 4: Full Factor Graph Multi-Sensor Highway */}
      {w4 > 0.01 && (
        <g opacity={w4}>
          {[
            { y: 100, name: 'RGB / 鱼眼', role: '颜色与纹理', color: '#DC5B3E' },
            { y: 180, name: 'LiDAR / 深度', role: 'Init Pos 骨架', color: '#0D9488' },
            { y: 260, name: 'IMU 惯导', role: '高频姿态与重力', color: '#2563EB' },
            { y: 340, name: 'RTK-GNSS', role: '绝对米制坐标', color: '#C67D1A' },
          ].map((s) => (
            <g key={s.name}>
              <rect x="48" y={s.y - 24} width="168" height="48" rx="9" fill="var(--studio-surface)" stroke={s.color} strokeWidth="2" />
              <text x="132" y={s.y - 3} textAnchor="middle" fontSize="12" fontWeight="700" fill={s.color}>{s.name}</text>
              <text x="132" y={s.y + 14} textAnchor="middle" fontSize="10.5" fill="var(--studio-ink-muted)">{s.role}</text>
              <path d={`M 218 ${s.y} C 276 ${s.y}, 270 222, 326 222`} fill="none" stroke={s.color} strokeWidth="2.4" className="anim-flow" />
            </g>
          ))}
          <rect x="330" y="158" width="154" height="128" rx="14" fill="#1B1F24" stroke="#DC5B3E" strokeWidth="2.2" />
          <text x="407" y="198" textAnchor="middle" fill="#FFF" fontSize="13" fontWeight="700">因子图时空融合</text>
          <text x="407" y="220" textAnchor="middle" fill="#9BA3AE" fontSize="10.5">硬同步 + 外参标定</text>
          <text x="407" y="246" textAnchor="middle" fill="#2DD4BF" fontSize="11" className="font-mono">Joint Optimization</text>
          <line x1="486" y1="222" x2="534" y2="222" stroke="#DC5B3E" strokeWidth="3" className="anim-flow" markerEnd="url(#arrow-vermilion)" />
        </g>
      )}

      {/* PERSISTENT OUTPUT PAVILION (Step 2 10Hz Truth -> Step 4 3DGS Input) */}
      {outputW > 0.01 && (
        <g opacity={outputW}>
          <UnifiedSubject
            mode="iso"
            originX={outputX}
            originY={252}
            scale={0.96}
            tint="teal"
            label={smoothStep > 3 ? '3DGS 输入' : '10Hz 真值'}
          />
        </g>
      )}
    </g>
  );
};
