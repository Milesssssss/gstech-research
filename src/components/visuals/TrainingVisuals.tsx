import React from 'react';
import { classifyAdcAction, computePositionLr, evaluateSandboxParams } from '../../utils/gsMath';
import { lerp, sampleTimeline, smoothstep, stepWeight } from '../../utils/scene3d';
import { CalloutTag, IsoBlock, UnifiedSubject } from './SvgPrimitives';
import type { LiveVisualProps } from './AcquisitionVisuals';

/**
 * Lesson 04-1: Complete 3DGS Training Loop (0 -> 30,000 iters)
 * Continuous Choreography: Persistent Live Architecture Render (`I_pred`) glides from Init (Step 0) -> Center of Training Ring (Step 1) -> Left of Loss Diff (Step 2)!
 */
export const TrainingLoopVisual: React.FC<LiveVisualProps> = ({ smoothStep, controlValue, time }) => {
  const w0 = stepWeight(smoothStep, 0);
  const w1 = stepWeight(smoothStep, 1);
  const w2 = stepWeight(smoothStep, 2);
  const w3 = stepWeight(smoothStep, 3);
  const w4 = stepWeight(smoothStep, 4);

  // Persistent Unified Pavilion Splat Render (`I_pred`) gliding smoothly across Steps 0 -> 1 -> 2
  const renderCubeOpacity = Math.max(w0, w1, w2);
  const cubeX = sampleTimeline(smoothStep, [588, 360, 155, 155, 155]);
  const cubeY = sampleTimeline(smoothStep, [258, 244, 256, 256, 256]);
  const cubeScale = sampleTimeline(smoothStep, [1.08, 0.66, 0.84, 0.84, 0.84]);

  // Step 1 continuous orbiting packet along the 5-node training cycle
  const nodes = [
    { x: 165, y: 136, title: '1. 随机抽 1 相机', color: '#2563EB' },
    { x: 380, y: 136, title: '2. CUDA 光栅渲染', color: '#DC5B3E' },
    { x: 565, y: 225, title: '3. L1+DSSIM Loss', color: '#C67D1A' },
    { x: 380, y: 314, title: '4. 反向传播 + Adam', color: '#0D9488' },
    { x: 165, y: 314, title: '5. 每100步 ADC', color: '#1B1F24' },
  ];
  const cyclePos = (time * 0.95) % 5;
  const activeNode = Math.floor(cyclePos);
  const nextNode = (activeNode + 1) % 5;
  const segFrac = cyclePos - activeNode;
  const orbX = lerp(nodes[activeNode].x, nodes[nextNode].x, segFrac);
  const orbY = lerp(nodes[activeNode].y, nodes[nextNode].y, segFrac);

  // Step 3 Adam learning rate velocity bars
  const bars = [
    { name: 'opacity', val: '0.05', w: 380, speed: 6.0, color: '#DC5B3E' },
    { name: 'scaling', val: '0.005', w: 290, speed: 3.6, color: '#0D9488' },
    { name: 'f_dc (0阶SH)', val: '0.0025', w: 255, speed: 2.8, color: '#2563EB' },
    { name: 'rotation', val: '0.001', w: 210, speed: 2.1, color: '#C67D1A' },
    { name: 'xyz (初始)', val: '0.00016', w: 145, speed: 1.2, color: '#DC5B3E' },
    { name: 'f_rest (1-3阶)', val: '0.000125', w: 122, speed: 0.9, color: '#5C626B' },
  ];

  // Step 4 interactive 30K milestone timeline
  const iter = w4 > 0.05 ? controlValue : 15000;
  const xPos = 86 + (iter / 30000) * 548;
  const phase =
    iter < 500
      ? '预热阶段：仅调整 Init Pos'
      : iter <= 15000
        ? '致密化窗口：每100步 ADC · 每3K步 Reset'
        : '精修阶段：锁定拓扑 · 微米级打磨';

  return (
    <g>
      {/* STEP 0: Iteration 0 Initialization */}
      {w0 > 0.01 && (
        <g opacity={w0}>
          <UnifiedSubject mode="wireframe" originX={145} originY={252} scale={1.12} showLandmark />
          <text x="145" y="294" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0D9488" className="font-mono">Init Pos 骨架</text>
          <line x1="215" y1="222" x2="280" y2="222" stroke="var(--studio-ink)" strokeWidth="2.2" className="anim-flow" markerEnd="url(#arrow-ink)" />
          <rect x="286" y="156" width="166" height="132" rx="12" fill="#1B1F24" stroke="var(--studio-ink)" strokeWidth="2" />
          <text x="369" y="192" textAnchor="middle" fill="#FFF" fontSize="13" fontWeight="700">Iteration 0 初始化</text>
          <text x="369" y="216" textAnchor="middle" fill="#2DD4BF" fontSize="11" className="font-mono">s₀ = 3-NN 距离</text>
          <text x="369" y="238" textAnchor="middle" fill="#F0785A" fontSize="11" className="font-mono">α₀ = 0.1 (半透明)</text>
          <text x="369" y="260" textAnchor="middle" fill="#93C5FD" fontSize="11" className="font-mono">active_sh = 0 阶</text>
          <line x1="454" y1="222" x2="516" y2="222" stroke="#DC5B3E" strokeWidth="2.4" className="anim-flow" markerEnd="url(#arrow-vermilion)" />
        </g>
      )}

      {/* STEP 1: Closed-Loop Single Iteration Cycle with Orbiting Signal Packet */}
      {w1 > 0.01 && (
        <g opacity={w1}>
          <line x1="245" y1="136" x2="296" y2="136" stroke="var(--studio-ink)" strokeWidth="2" className="anim-flow" markerEnd="url(#arrow-ink)" />
          <line x1="462" y1="150" x2="514" y2="193" stroke="var(--studio-ink)" strokeWidth="2" className="anim-flow" markerEnd="url(#arrow-ink)" />
          <line x1="516" y1="256" x2="462" y2="298" stroke="var(--studio-ink)" strokeWidth="2" className="anim-flow" markerEnd="url(#arrow-ink)" />
          <line x1="296" y1="314" x2="245" y2="314" stroke="var(--studio-ink)" strokeWidth="2" className="anim-flow" markerEnd="url(#arrow-ink)" />
          <line x1="165" y1="284" x2="165" y2="172" stroke="var(--studio-ink)" strokeWidth="2" className="anim-flow" markerEnd="url(#arrow-ink)" />

          {nodes.map((n, idx) => {
            const isHot = idx === activeNode;
            return (
              <g key={n.title}>
                <rect
                  x={n.x - 80}
                  y={n.y - 26}
                  width="160"
                  height="52"
                  rx="10"
                  fill={isHot ? n.color : 'var(--studio-surface)'}
                  stroke={n.color}
                  strokeWidth={isHot ? 2.6 : 1.8}
                />
                <text x={n.x} y={n.y + 4} textAnchor="middle" fontSize="12" fontWeight="700" fill={isHot ? '#FFFFFF' : 'var(--studio-ink)'}>
                  {n.title}
                </text>
              </g>
            );
          })}
          {/* Racing energy orb around the training ring */}
          <circle cx={orbX} cy={orbY} r="7" fill="#DC5B3E" stroke="#FFF" strokeWidth="2" />
          <text x="360" y="274" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="var(--studio-ink-muted)" className="font-mono">
            单步 ~12ms · 30K 闭环打磨 I_pred
          </text>
        </g>
      )}

      {/* STEP 2: Loss Decomposition (0.8 L1 + 0.2 D-SSIM) */}
      {w2 > 0.01 && (
        <g opacity={w2}>
          <rect x="75" y="135" width="160" height="145" rx="10" fill="var(--studio-surface)" stroke="#DC5B3E" strokeWidth="2" />
          <text x="155" y="165" textAnchor="middle" fontSize="12" fontWeight="700" fill="#DC5B3E">渲染图 I_pred</text>
          <text x="266" y="214" textAnchor="middle" fontSize="22" fontWeight="700" fill="var(--studio-ink)">−</text>
          <rect x="295" y="135" width="160" height="145" rx="10" fill="var(--studio-surface)" stroke="#0D9488" strokeWidth="2" />
          <text x="375" y="165" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0D9488">真实照片 I_gt</text>
          <UnifiedSubject mode="iso" originX={375} originY={254} scale={0.78} tint="teal" />

          <line x1="464" y1="208" x2="512" y2="162" stroke="#DC5B3E" strokeWidth="2.4" className="anim-flow" markerEnd="url(#arrow-vermilion)" />
          <line x1="464" y1="208" x2="512" y2="254" stroke="#2563EB" strokeWidth="2.4" className="anim-flow" markerEnd="url(#arrow-cobalt)" />

          <rect x="518" y="122" width="146" height="74" rx="9" fill="url(#hatch-vermilion)" stroke="var(--studio-ink)" strokeWidth="1.8" />
          <rect x="528" y="134" width="126" height="50" rx="5" fill="var(--studio-surface)" />
          <text x="591" y="156" textAnchor="middle" fontSize="12" fontWeight="700" fill="#DC5B3E">80% · L1 误差</text>
          <text x="591" y="174" textAnchor="middle" fontSize="10.5" fill="var(--studio-ink-muted)">像素锐利准确</text>

          <rect x="518" y="218" width="146" height="74" rx="9" fill="url(#hatch-cobalt)" stroke="var(--studio-ink)" strokeWidth="1.8" />
          <rect x="528" y="230" width="126" height="50" rx="5" fill="var(--studio-surface)" />
          <text x="591" y="252" textAnchor="middle" fontSize="12" fontWeight="700" fill="#2563EB">20% · D-SSIM</text>
          <text x="591" y="270" textAnchor="middle" fontSize="10.5" fill="var(--studio-ink-muted)">局部纹理平滑</text>
        </g>
      )}

      {/* PERSISTENT LIVE 3DGS SPLAT RENDER (`I_pred`) OF THE UNIFIED PAVILION — Glides Step 0 -> Step 1 -> Step 2! */}
      {renderCubeOpacity > 0.01 && (
        <g opacity={renderCubeOpacity} transform={`translate(${cubeX}, ${cubeY}) scale(${cubeScale})`}>
          <UnifiedSubject
            mode="splats"
            originX={0}
            originY={0}
            scale={1}
            showLandmark={w0 > 0.5}
            label={w0 > 0.5 ? '3DGS 就绪' : undefined}
          />
        </g>
      )}

      {/* STEP 3: Animated Adam Per-Parameter Learning Rate Velocity Meters */}
      {w3 > 0.01 && (
        <g opacity={w3}>
          <text x="80" y="92" fontSize="13" fontWeight="700" fill="var(--studio-ink)">Adam 独立学习率量级与更新步频对比 (对数刻度)</text>
          {bars.map((b, i) => {
            const y = 116 + i * 44;
            const pulseOffset = ((time * b.speed * 22) % (b.w - 24));
            return (
              <g key={b.name}>
                <text x="196" y={y + 20} textAnchor="end" fontSize="12" fontWeight="600" fill="var(--studio-ink)" className="font-mono">{b.name}</text>
                <rect x="210" y={y + 2} width={b.w} height="26" rx="5" fill={b.color} fillOpacity="0.24" stroke={b.color} strokeWidth="1.4" />
                <rect x="210" y={y + 2} width={b.w} height="26" rx="5" fill={b.color} fillOpacity="0.65" />
                {/* Live step velocity pip showing relative update speed */}
                <circle cx={222 + pulseOffset} cy={y + 15} r="5" fill="#FFF" fillOpacity="0.88" />
                <text x={220 + b.w} y={y + 20} fontSize="11.5" fontWeight="700" fill="var(--studio-ink)" className="font-mono">{b.val}</text>
              </g>
            );
          })}
        </g>
      )}

      {/* STEP 4: Interactive 30K Milestone Timeline Scrubber with Animated Pulse */}
      {w4 > 0.01 && (
        <g opacity={w4}>
          <rect x="86" y="130" width="9" height="145" fill="#2563EB" fillOpacity="0.22" />
          <rect x="95" y="130" width="265" height="145" fill="#DC5B3E" fillOpacity="0.1" />
          <rect x="360" y="130" width="274" height="145" fill="#0D9488" fillOpacity="0.1" />
          <text x="228" y="152" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#DC5B3E">ADC 生长窗口 (500–15K)</text>
          <text x="496" y="152" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#0D9488">固定拓扑精修 (15K–30K)</text>
          <path
            d="M 86 262 L 100 238 L 140 205 L 146 226 L 165 196 L 195 186 L 202 208 L 222 182 L 250 175 L 257 196 L 278 171 L 305 166 L 312 184 L 336 164 L 360 158 L 480 148 L 634 142"
            fill="none"
            stroke="#DC5B3E"
            strokeWidth="2.8"
          />
          {[3000, 6000, 9000, 12000].map((m) => {
            const mx = 86 + (m / 30000) * 548;
            return (
              <g key={m}>
                <line x1={mx} y1="168" x2={mx} y2="278" stroke="#C67D1A" strokeWidth="1.2" strokeDasharray="3 3" />
                <text x={mx} y="296" textAnchor="middle" fontSize="9.5" fill="#C67D1A" className="font-mono">{m / 1000}K</text>
              </g>
            );
          })}
          <line x1={xPos} y1="114" x2={xPos} y2="280" stroke="var(--studio-ink)" strokeWidth="2.4" />
          <circle cx={xPos} cy="114" r={6 + Math.sin(time * 4) * 1.5} fill="#DC5B3E" stroke="var(--studio-surface)" strokeWidth="2" />
          <line x1="86" y1="275" x2="634" y2="275" stroke="var(--studio-ink)" strokeWidth="2" />
          <text x="86" y="316" fontSize="11" fill="var(--studio-ink-muted)" className="font-mono">0</text>
          <text x="360" y="316" textAnchor="middle" fontSize="11" fill="var(--studio-ink-muted)" className="font-mono">15,000</text>
          <text x="634" y="316" textAnchor="end" fontSize="11" fill="var(--studio-ink-muted)" className="font-mono">30,000</text>
          <CalloutTag ax={xPos} ay={275} tx={360} ty={372} text={`Iter ${iter.toLocaleString()} · ${phase}`} tone="dark" width={345} />
        </g>
      )}
    </g>
  );
};

/**
 * Lesson 04-2: Adaptive Density Control (Clone / Split / Prune / Reset)
 * Continuous Choreography: Watch the Hero Gaussian actually Clone, Split, cross the ADC Boundary, and survive Opacity Reset!
 */
export const AdcDensifyVisual: React.FC<LiveVisualProps> = ({ smoothStep, controlValue, time }) => {
  const w0 = stepWeight(smoothStep, 0);
  const w1 = stepWeight(smoothStep, 1);
  const w2 = stepWeight(smoothStep, 2);
  const w3 = stepWeight(smoothStep, 3);
  const w4 = stepWeight(smoothStep, 4);

  // Step 0 live gradient tension vibration
  const gradPulse = Math.sin(time * 5.2) * 5;

  // Step 1 LIVE ANIMATED CLONE CYCLE (0..1 duplicate & slide apart along gradient, hold, reset)
  const cloneRaw = (time * 0.55) % 2.2;
  const cloneT = cloneRaw < 1.1 ? smoothstep(0.1, 1.0, cloneRaw) : cloneRaw < 1.85 ? 1 : 1 - smoothstep(1.85, 2.2, cloneRaw);

  // Step 2 LIVE ANIMATED SPLIT CYCLE (0..1 oversized gaussian cleaves cleanly into 2 crisp /1.6 rotated halves!)
  const splitRaw = (time * 0.52) % 2.4;
  const splitT = splitRaw < 1.1 ? smoothstep(0.1, 1.0, splitRaw) : splitRaw < 2.0 ? 1 : 1 - smoothstep(2.0, 2.4, splitRaw);

  // Step 3 Interactive ADC Boundary
  const scalePct = w3 > 0.05 ? controlValue || 0.7 : 0.7;
  const decision = classifyAdcAction({
    gradNorm: 0.00035,
    maxScale: scalePct / 100,
    opacity: 0.65,
    sceneExtent: 1,
    gradThreshold: 0.0002,
    percentDense: 0.01,
  });
  const rPx = 22 + scalePct * 34;

  // Step 4 LIVE ANIMATED OPACITY RESET WAVE CYCLE (0..3s cycle: before -> wash wave -> wall regrows & floater dies!)
  const resetPhase = (time * 0.36) % 2.4;
  const washX = 110 + Math.min(1, resetPhase / 0.7) * 500;
  const isWashing = resetPhase < 0.7;
  const afterWash = Math.max(0, Math.min(1, (resetPhase - 0.7) / 1.1));
  const wallAlpha = isWashing ? lerp(0.95, 0.14, resetPhase / 0.7) : lerp(0.14, 0.96, afterWash);
  const floaterAlpha = isWashing ? lerp(0.88, 0.12, resetPhase / 0.7) : lerp(0.12, 0.04, afterWash);
  const floaterScale = isWashing ? 1 : lerp(1, 0.45, afterWash);

  // Persistent Hero Gaussian glides smoothly between every step of ADC (Trigger -> Clone -> Split -> Boundary -> Reset)
  const stepFrac = Math.abs(smoothStep - Math.round(smoothStep));
  const transEnvelope = Math.sin(Math.min(1, stepFrac * 2) * Math.PI * 0.5);
  const heroX = sampleTimeline(smoothStep, [465, 168, 190, 360, 320]);
  const heroY = sampleTimeline(smoothStep, [215, 242, 218, 208, 228]);
  const heroRx = sampleTimeline(smoothStep, [52, 34, 92, rPx, 46 * floaterScale]);
  const heroRy = sampleTimeline(smoothStep, [30, 20, 54, rPx * 0.62, 62 * floaterScale]);

  return (
    <g>
      {/* Persistent Continuity Hero Gaussian softly leading the eye during transitions */}
      {transEnvelope > 0.02 && (
        <ellipse
          cx={heroX}
          cy={heroY}
          rx={heroRx}
          ry={heroRy}
          fill="url(#hatch-vermilion)"
          fillOpacity={0.82 * transEnvelope}
          stroke="#DC5B3E"
          strokeOpacity={transEnvelope}
          strokeWidth="2.4"
        />
      )}
      {/* STEP 0: 2D Viewspace Gradient Accumulation Trigger */}
      {w0 > 0.01 && (
        <g opacity={w0}>
          <rect x="135" y="96" width="450" height="236" rx="12" fill="var(--studio-surface)" stroke="var(--studio-ink)" strokeWidth="2" />
          <ellipse cx="245" cy="215" rx="44" ry="26" fill="#0D9488" fillOpacity="0.22" stroke="#0D9488" strokeWidth="2" />
          <line x1="245" y1="215" x2="262" y2="205" stroke="#0D9488" strokeWidth="2.4" markerEnd="url(#arrow-teal)" />
          <text x="245" y="274" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#0D9488">低梯度 → Keep</text>

          {/* Pulsing high-gradient tension halo */}
          <ellipse cx="465" cy="215" rx={58 + gradPulse} ry={35 + gradPulse * 0.6} fill="#DC5B3E" fillOpacity="0.14" stroke="#DC5B3E" strokeDasharray="5 3" />
          <ellipse cx={465 + gradPulse * 0.4} cy={215 - gradPulse * 0.2} rx="52" ry="30" fill="url(#hatch-vermilion)" stroke="#DC5B3E" strokeWidth="2.4" />
          <line x1="465" y1="215" x2={538 + gradPulse} y2={165 - gradPulse} stroke="#DC5B3E" strokeWidth="3.2" markerEnd="url(#arrow-vermilion)" />
          <text x="465" y="274" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#DC5B3E">梯度 ≥ 0.0002 → 触发 ADC!</text>
          <CalloutTag ax={520} ay={176} tx={360} ty={374} text="每 100 步汇总 2D 屏幕位置梯度均值" tone="vermilion" width={262} />
        </g>
      )}

      {/* STEP 1: LIVE ANIMATED CLONE — Watch 1 small Gaussian duplicate & slide along the gradient! */}
      {w1 > 0.01 && (
        <g opacity={w1}>
          <path d="M 105 268 Q 190 150 285 268 Z" fill="var(--studio-surface-muted)" stroke="var(--studio-ink)" strokeWidth="1.8" strokeDasharray="6 4" />
          <ellipse cx="168" cy="242" rx="34" ry="20" transform="rotate(-18 168 242)" fill="url(#hatch-vermilion)" stroke="#DC5B3E" strokeWidth="2.2" />
          <line x1="168" y1="242" x2="222" y2="215" stroke="#DC5B3E" strokeWidth="2.4" className="anim-flow" markerEnd="url(#arrow-vermilion)" />
          <text x="192" y="308" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--studio-ink)">欠重建：小高斯覆盖不全</text>

          <line x1="308" y1="222" x2="395" y2="222" stroke="#DC5B3E" strokeWidth="2.6" className="anim-flow" markerEnd="url(#arrow-vermilion)" />
          <text x="352" y="206" textAnchor="middle" fontSize="12" fontWeight="700" fill="#DC5B3E">Clone 原地克隆</text>

          <path d="M 435 268 Q 520 150 615 268 Z" fill="var(--studio-surface-muted)" stroke="var(--studio-ink)" strokeWidth="1.8" strokeDasharray="6 4" />
          {/* Original Gaussian anchored */}
          <ellipse cx="496" cy="242" rx="34" ry="20" transform="rotate(-18 496 242)" fill="url(#hatch-teal)" stroke="#0D9488" strokeWidth="2.2" />
          {/* Live cloned Gaussian sliding outward along gradient vector! */}
          <ellipse
            cx={lerp(496, 558, cloneT)}
            cy={lerp(242, 214, cloneT)}
            rx="34"
            ry="20"
            transform={`rotate(-18 ${lerp(496, 558, cloneT)} ${lerp(242, 214, cloneT)})`}
            fill="url(#hatch-vermilion)"
            fillOpacity={0.35 + cloneT * 0.65}
            stroke="#DC5B3E"
            strokeWidth="2.2"
          />
          <text x="526" y="308" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0D9488">实时动态演示：复制 1 份顺梯度滑向空白</text>
        </g>
      )}

      {/* STEP 2: LIVE ANIMATED SPLIT — Watch 1 oversized Gaussian cleave cleanly into 2 /1.6 crisp sub-ellipses! */}
      {w2 > 0.01 && (
        <g opacity={w2}>
          <polyline points="105,270 190,155 275,270" fill="none" stroke="var(--studio-ink)" strokeWidth="2.2" />
          <ellipse cx="190" cy="218" rx="92" ry="54" fill="url(#hatch-cobalt)" fillOpacity="0.65" stroke="#2563EB" strokeWidth="2.4" />
          <text x="190" y="308" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--studio-ink)">过重建：巨型高斯糊住棱角</text>

          <line x1="305" y1="218" x2="395" y2="218" stroke="#2563EB" strokeWidth="2.6" className="anim-flow" markerEnd="url(#arrow-cobalt)" />
          <text x="350" y="202" textAnchor="middle" fontSize="12" fontWeight="700" fill="#2563EB">Split (s / 1.6)</text>

          <polyline points="435,270 520,155 605,270" fill="none" stroke="var(--studio-ink)" strokeWidth="2.2" />
          {/* Fading parent oversized blob */}
          <ellipse cx="520" cy="218" rx={lerp(88, 62, splitT)} ry={lerp(52, 34, splitT)} fill="#2563EB" fillOpacity={(1 - splitT) * 0.45} stroke="#2563EB" strokeOpacity={1 - splitT} strokeDasharray="5 3" />
          {/* Two daughter Gaussians cleaving & rotating onto both sharp roof edges! */}
          <ellipse
            cx={lerp(520, 484, splitT)}
            cy="218"
            rx={lerp(76, 48, splitT)}
            ry={lerp(42, 21, splitT)}
            transform={`rotate(${lerp(0, -50, splitT)} ${lerp(520, 484, splitT)} 218)`}
            fill="url(#hatch-vermilion)"
            stroke="#DC5B3E"
            strokeWidth="2.2"
          />
          <ellipse
            cx={lerp(520, 556, splitT)}
            cy="218"
            rx={lerp(76, 48, splitT)}
            ry={lerp(42, 21, splitT)}
            transform={`rotate(${lerp(0, 50, splitT)} ${lerp(520, 556, splitT)} 218)`}
            fill="url(#hatch-vermilion)"
            stroke="#DC5B3E"
            strokeWidth="2.2"
          />
          <text x="520" y="308" textAnchor="middle" fontSize="12" fontWeight="700" fill="#DC5B3E">实时裂变：一分为二贴合锐利边界</text>
        </g>
      )}

      {/* STEP 3: Interactive ADC Decision Boundary Explorer with Live Split/Clone Preview Ghosts */}
      {w3 > 0.01 && (
        <g opacity={w3}>
          <circle cx="360" cy="208" r={22 + 1.0 * 34} fill="none" stroke="#2563EB" strokeWidth="2.4" strokeDasharray="6 4" />
          <text x="360" y="132" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#2563EB" className="font-mono">
            percent_dense = 1.0% 分界线
          </text>

          {/* Animated preview ghost showing what ADC will do next */}
          {decision === 'split' ? (
            <g opacity="0.55">
              <ellipse cx={360 - 24 - Math.sin(time * 3) * 4} cy="208" rx={rPx / 1.6} ry={(rPx * 0.62) / 1.6} fill="none" stroke="#2563EB" strokeWidth="1.8" strokeDasharray="4 3" />
              <ellipse cx={360 + 24 + Math.sin(time * 3) * 4} cy="208" rx={rPx / 1.6} ry={(rPx * 0.62) / 1.6} fill="none" stroke="#2563EB" strokeWidth="1.8" strokeDasharray="4 3" />
            </g>
          ) : (
            <ellipse cx={360 + 28 + Math.sin(time * 3) * 6} cy={208 - 14} rx={rPx} ry={rPx * 0.62} fill="none" stroke="#DC5B3E" strokeWidth="1.8" strokeDasharray="4 3" opacity="0.65" />
          )}

          <ellipse
            cx="360"
            cy="208"
            rx={rPx}
            ry={rPx * 0.62}
            fill={decision === 'split' ? 'url(#hatch-cobalt)' : 'url(#hatch-vermilion)'}
            stroke="var(--studio-ink)"
            strokeWidth="2.2"
          />
          <circle cx="360" cy="208" r="4" fill="var(--studio-ink)" />
          <CalloutTag
            ax={360}
            ay={208 + rPx * 0.62}
            tx={360}
            ty={366}
            text={
              decision === 'split'
                ? `尺度 ${scalePct.toFixed(1)}% > 1.0% → 触发 Split 分裂 (/1.6)`
                : `尺度 ${scalePct.toFixed(1)}% ≤ 1.0% → 触发 Clone 原地克隆`
            }
            tone={decision === 'split' ? 'cobalt' : 'vermilion'}
            width={316}
          />
        </g>
      )}

      {/* STEP 4: LIVE ANIMATED OPACITY RESET WASH WAVE -> TRUE WALL REGROWS & FLOATER PRUNED! */}
      {w4 > 0.01 && (
        <g opacity={w4}>
          <rect x="86" y="88" width="548" height="258" rx="14" fill="var(--studio-surface)" stroke="var(--studio-ink)" strokeWidth="2" />
          <text x="360" y="118" textAnchor="middle" fontSize="13" fontWeight="700" fill={isWashing ? '#DC5B3E' : '#0D9488'}>
            {isWashing
              ? '阶段 ①：Opacity Reset 洗牌波扫过 (全体 α → 0.01)'
              : '阶段 ②：真实墙面多视角复生 (α↑)，近景浮云掉入 α<0.005 被 Prune!'}
          </text>

          {/* True Unified Pavilion Facade in Back */}
          <g opacity={wallAlpha}>
            <UnifiedSubject mode="elevation" originX={544} originY={304} scale={1.48} tint="teal" />
          </g>
          <text x="544" y="332" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0D9488" className="font-mono">
            示范亭真墙 α={wallAlpha.toFixed(2)}
          </text>

          {/* Multi-view rays piercing through ghostly floater onto true wall */}
          <line x1="145" y1="228" x2="520" y2="180" stroke="#0D9488" strokeWidth="2" className="anim-flow" />
          <line x1="145" y1="228" x2="520" y2="275" stroke="#0D9488" strokeWidth="2" className="anim-flow" />
          <circle cx="145" cy="228" r="10" fill="#1B1F24" stroke="#2563EB" strokeWidth="2.4" />
          <text x="145" y="256" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--studio-ink)">相机</text>

          {/* Near-camera Floater shrinking & dying after Reset */}
          <g transform={`translate(320, 228) scale(${floaterScale})`}>
            <ellipse cx="0" cy="0" rx="46" ry="62" fill="#DC5B3E" fillOpacity={floaterAlpha} stroke="#DC5B3E" strokeWidth="2.2" strokeDasharray={afterWash > 0.3 ? '5 4' : undefined} />
            <text x="0" y="4" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={floaterAlpha > 0.4 ? '#FFF' : '#DC5B3E'}>
              {afterWash > 0.4 ? 'Prune 删除!' : '近景浮云'}
            </text>
          </g>

          {/* Animated Reset Wash Wave Sweeping Left -> Right */}
          {isWashing && (
            <g>
              <rect x={washX - 24} y="132" width="24" height="196" fill="#DC5B3E" fillOpacity="0.16" />
              <line x1={washX} y1="132" x2={washX} y2="328" stroke="#DC5B3E" strokeWidth="3" />
            </g>
          )}
          <CalloutTag ax={360} ay={346} tx={360} ty={382} text="每 3,000 步全局重置透明度 · 彻底根治挡镜头彩雾" tone="dark" width={320} />
        </g>
      )}
    </g>
  );
};

/**
 * Lesson 04-3: Depth Supervision, 2DGS, Pose Refinement & MCMC
 * Continuous Choreography: Animated Depth Snap -> 2DGS Surfels -> SE(3) Pose Lock -> Appearance Split -> MCMC Particle Arc!
 */
export const DepthRegVisual: React.FC<LiveVisualProps> = ({ smoothStep, time }) => {
  const w0 = stepWeight(smoothStep, 0);
  const w1 = stepWeight(smoothStep, 1);
  const w2 = stepWeight(smoothStep, 2);
  const w3 = stepWeight(smoothStep, 3);
  const w4 = stepWeight(smoothStep, 4);

  // Step 0 magnetic snap cycle
  const snapT = smoothstep(0.05, 0.85, (time * 0.52) % 1.4);

  // Step 2 pose jitter locking smoothly to zero
  const lockCycle = (time * 0.45) % 2.2;
  const lockT = lockCycle < 1.2 ? smoothstep(0, 1.2, lockCycle) : 1;
  const camErrAngle = (1 - lockT) * Math.sin(time * 9) * 10 - (1 - lockT) * 12;
  const camErrY = (1 - lockT) * -28;

  // Step 4 MCMC particle gliding along quadratic Bezier arc (218,228 -> 355,152 -> 490,218)
  const mcmcT = (time * 0.68) % 1;
  const inv = 1 - mcmcT;
  const pX = inv * inv * 218 + 2 * inv * mcmcT * 355 + mcmcT * mcmcT * 490;
  const pY = inv * inv * 228 + 2 * inv * mcmcT * 152 + mcmcT * mcmcT * 218;

  // Persistent Static Sharp 3D Building glides smoothly from Step 2 Right (485,252) -> Step 3 Left (155,248)!
  const bldOpacity = Math.max(w2, w3);
  const bldX = lerp(485, 155, Math.max(0, Math.min(1, smoothStep - 2)));

  return (
    <g>
      {/* STEP 0: Animated Magnetic Depth Snap onto D_prior */}
      {w0 > 0.01 && (
        <g opacity={w0}>
          <line x1="485" y1="90" x2="485" y2="338" stroke="#0D9488" strokeWidth="4.5" />
          <text x="510" y="114" fontSize="12" fontWeight="700" fill="#0D9488">真实墙面 D_prior</text>
          {[145, 215, 285].map((y, i) => {
            const startX = 225 + (i % 2) * 52;
            const curX = lerp(startX, 476, snapT);
            const curRx = lerp(28, 9, snapT);
            const curRy = lerp(18, 24, snapT);
            return (
              <g key={y}>
                <ellipse cx={startX} cy={y} rx="28" ry="18" fill="none" stroke="#DC5B3E" strokeOpacity="0.35" strokeDasharray="4 3" />
                <line x1={startX + 30} y1={y} x2="462" y2={y} stroke="#DC5B3E" strokeWidth="2.2" className="anim-flow" markerEnd="url(#arrow-vermilion)" />
                <ellipse cx={curX} cy={y} rx={curRx} ry={curRy} fill={snapT > 0.7 ? '#0D9488' : '#DC5B3E'} fillOpacity="0.78" stroke="var(--studio-ink)" strokeWidth="1.5" />
              </g>
            );
          })}
          <CalloutTag ax={375} ay={215} tx={360} ty={372} text="L_depth = |D_render - D_prior| 强力吸附真实表面" tone="teal" width={305} />
        </g>
      )}

      {/* STEP 1: 3DGS Thick Ellipsoids vs 2DGS Flat Surfels */}
      {w1 > 0.01 && (
        <g opacity={w1}>
          <rect x="68" y="96" width="268" height="248" rx="12" fill="var(--studio-surface)" stroke="var(--studio-ink)" strokeWidth="1.8" />
          <text x="202" y="126" textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--studio-ink)">3DGS：厚椭球表面 (Mesh 易双层)</text>
          <line x1="100" y1="248" x2="304" y2="248" stroke="var(--studio-ink)" strokeWidth="2" strokeDasharray="5 4" />
          {[140, 202, 264].map((x, idx) => (
            <ellipse
              key={x}
              cx={x}
              cy={240 + Math.sin(time * 2.5 + idx) * 4}
              rx="34"
              ry="26"
              fill="url(#hatch-amber)"
              fillOpacity="0.65"
              stroke="#C67D1A"
              strokeWidth="2"
            />
          ))}

          <rect x="384" y="96" width="268" height="248" rx="12" fill="var(--studio-surface)" stroke="#0D9488" strokeWidth="2.2" />
          <text x="518" y="126" textAnchor="middle" fontSize="13" fontWeight="700" fill="#0D9488">2DGS / 扁平化：零厚度贴片 Surfel</text>
          <line x1="416" y1="248" x2="620" y2="248" stroke="#0D9488" strokeWidth="2.5" />
          {[456, 518, 580].map((x) => (
            <g key={x}>
              <ellipse cx={x} cy="248" rx="32" ry="6" fill="#0D9488" stroke="var(--studio-ink)" strokeWidth="1.4" />
              <line x1={x} y1="242" x2={x} y2={195 - Math.sin(time * 3) * 4} stroke="#DC5B3E" strokeWidth="2.2" markerEnd="url(#arrow-vermilion)" />
            </g>
          ))}
          <text x="518" y="176" textAnchor="middle" fontSize="11" fontWeight="700" fill="#DC5B3E">法线 n 精准一致 · 精准导出 Mesh</text>
        </g>
      )}

      {/* STEP 2: SE(3) Camera Pose Refinement Locking Smoothly */}
      {w2 > 0.01 && (
        <g opacity={w2}>
          <g opacity="0.35">
            <rect x="135" y="186" width="46" height="32" rx="6" fill="#DC5B3E" transform="rotate(-14 158 202)" />
            <text x="158" y="166" textAnchor="middle" fontSize="11" fontWeight="700" fill="#DC5B3E">原 COLMAP 抖动位姿</text>
          </g>
          <g transform={`translate(181, ${234 + camErrY}) rotate(${camErrAngle})`}>
            <rect x="-23" y="-16" width="46" height="32" rx="6" fill="#1B1F24" stroke={lockT > 0.85 ? '#0D9488' : '#DC5B3E'} strokeWidth="2.4" />
          </g>
          <line x1="208" y1={234 + camErrY} x2="430" y2="215" stroke={lockT > 0.85 ? '#0D9488' : '#DC5B3E'} strokeWidth="2.2" className="anim-flow" />
          <CalloutTag
            ax={180}
            ay={252}
            tx={275}
            ty={348}
            text={lockT > 0.85 ? 'SE(3) 梯度微调收敛 · 亚像素级精准锁定!' : '反向传播微调 Δξ ∈ se(3) 对齐位姿中...'}
            tone={lockT > 0.85 ? 'teal' : 'vermilion'}
            width={286}
          />
        </g>
      )}

      {/* STEP 3: Appearance Embedding Splitting Static Geometry into Different Lighting */}
      {w3 > 0.01 && (
        <g opacity={w3}>
          <line x1="222" y1="216" x2="295" y2="216" stroke="var(--studio-ink)" strokeWidth="2.2" className="anim-flow" markerEnd="url(#arrow-ink)" />
          <rect x="300" y="165" width="152" height="102" rx="12" fill="#1B1F24" stroke="var(--studio-ink)" strokeWidth="2" />
          <text x="376" y="204" textAnchor="middle" fill="#FFF" fontSize="12.5" fontWeight="700">Appearance MLP</text>
          <text x="376" y="226" textAnchor="middle" fill="#F59E0B" fontSize="11" className="font-mono">A_i · I_pred + b_i</text>
          <text x="376" y="248" textAnchor="middle" fill="#9BA3AE" fontSize="10.5">吸收每帧曝光/色温差</text>
          <line x1="456" y1="196" x2="520" y2="152" stroke="#C67D1A" strokeWidth="2.4" className="anim-flow" markerEnd="url(#arrow-ink)" />
          <line x1="456" y1="236" x2="520" y2="282" stroke="#2563EB" strokeWidth="2.4" className="anim-flow" markerEnd="url(#arrow-cobalt)" />
          <rect x="526" y="120" width="142" height="62" rx="8" fill="#FEF3C7" stroke="#C67D1A" strokeWidth="1.8" />
          <UnifiedSubject mode="elevation" originX={558} originY={172} scale={0.48} tint="warm" />
          <text x="622" y="156" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#B45309">正午暖光帧</text>

          <rect x="526" y="254" width="142" height="62" rx="8" fill="#DBEAFE" stroke="#2563EB" strokeWidth="1.8" />
          <UnifiedSubject mode="elevation" originX={558} originY={306} scale={0.48} tint="cool" />
          <text x="622" y="290" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#1D4ED8">阴天冷光帧</text>
        </g>
      )}

      {/* PERSISTENT SHARP STATIC UNIFIED PAVILION (Glides seamlessly from Step 2 Right -> Step 3 Left!) */}
      {bldOpacity > 0.01 && (
        <g opacity={bldOpacity}>
          <UnifiedSubject
            mode="iso"
            originX={bldX}
            originY={256}
            scale={1.06}
            tint="teal"
            label={smoothStep > 2.5 ? '静态几何' : 'Sharp 3D'}
          />
        </g>
      )}

      {/* STEP 4: Modern MCMC Fixed Budget Particle Relocation Arc */}
      {w4 > 0.01 && (
        <g opacity={w4}>
          <rect x="92" y="110" width="536" height="218" rx="14" fill="var(--studio-surface)" stroke="var(--studio-ink)" strokeWidth="2" />
          <text x="360" y="142" textAnchor="middle" fontSize="13.5" fontWeight="700" fill="#DC5B3E">3DGS-MCMC：精确锁定总点数预算 (cap_max)</text>
          <circle cx="185" cy="235" r="24" fill="none" stroke="var(--studio-ink-muted)" strokeWidth="1.8" strokeDasharray="4 4" />
          <text x="185" y="239" textAnchor="middle" fontSize="11" fill="var(--studio-ink-muted)">低α死点</text>

          <path d="M 218 228 Q 355 152 490 218" fill="none" stroke="#DC5B3E" strokeWidth="2.6" className="anim-flow" markerEnd="url(#arrow-vermilion)" />
          <text x="355" y="172" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#DC5B3E">死亡重生迁移 (Relocate)</text>

          {/* Animated migrating Gaussian orb flying along the MCMC arc! */}
          <circle cx={pX} cy={pY} r="9" fill="#DC5B3E" stroke="#FFF" strokeWidth="2" />

          <ellipse cx="530" cy="235" rx={56 + Math.sin(time * 4) * 3} ry="38" fill="url(#hatch-teal)" stroke="#0D9488" strokeWidth="2.2" />
          <text x="530" y="239" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0D9488">高价值细节区</text>
          <CalloutTag ax={360} ay={328} tx={360} ty={374} text="无需手工阈值与 Opacity Reset · 显存完全可控" tone="dark" width={305} />
        </g>
      )}
    </g>
  );
};

/**
 * Module 05 Visualizers: LR Schedule, ADC Params, Diagnostics
 * Continuous Choreography with Persistent Graphs, Morphing Isometric Bars, and Live Failure Physics!
 */
export const HyperparamVisual: React.FC<
  LiveVisualProps & { lessonId: 'lr-schedule' | 'adc-params' | 'diagnostics' }
> = ({ lessonId, stepIndex, smoothStep, controlValue, time }) => {
  if (lessonId === 'lr-schedule') {
    const scale = stepIndex === 0 ? controlValue || 1.5 : 1.0;
    const w3 = stepWeight(smoothStep, 3);
    const pts = Array.from({ length: 31 })
      .map((_, i) => {
        const iter = i * 1000;
        const lr = computePositionLr(iter, 0.00016, 0.0000016, 30000, scale);
        const normY = Math.log10(lr / (0.0000016 * scale)) / 2;
        return `${(110 + i * 17.5).toFixed(1)},${(300 - normY * 185).toFixed(1)}`;
      })
      .join(' ');

    // Live tracer bead sliding continuously down the exponential decay curve
    const traceProg = (time * 0.28) % 1;
    const traceIter = traceProg * 30000;
    const traceLr = computePositionLr(traceIter, 0.00016, 0.0000016, 30000, scale);
    const traceNormY = Math.log10(traceLr / (0.0000016 * scale)) / 2;
    const traceX = 110 + traceProg * 525;
    const traceY = 300 - traceNormY * 185;

    return (
      <g>
        <line x1="110" y1="305" x2="640" y2="305" stroke="var(--studio-ink)" strokeWidth="2" />
        <line x1="110" y1="305" x2="110" y2="95" stroke="var(--studio-ink)" strokeWidth="2" />
        <polyline points={pts} fill="none" stroke="#DC5B3E" strokeWidth="3.2" />

        {/* Smoothly fading SH Degree Step Ladder in Step 3 */}
        {w3 > 0.01 && (
          <g opacity={w3}>
            <polyline
              points="110,290 128,290 128,242 146,242 146,194 164,194 164,145 635,145"
              fill="none"
              stroke="#2563EB"
              strokeWidth="2.8"
            />
          </g>
        )}

        {/* Live glowing tracer bead */}
        <line x1={traceX} y1="305" x2={traceX} y2={traceY} stroke="#DC5B3E" strokeOpacity="0.35" strokeDasharray="4 3" />
        <circle cx={traceX} cy={traceY} r="7.5" fill="#DC5B3E" stroke="#FFF" strokeWidth="2" />

        <circle cx="110" cy="115" r="5" fill="#DC5B3E" />
        <circle cx="372" cy="208" r="5" fill="#0D9488" />
        <circle cx="635" cy="300" r="5" fill="#2563EB" />

        <text x="110" y="330" fontSize="11" fill="var(--studio-ink-muted)" className="font-mono">0</text>
        <text x="372" y="330" textAnchor="middle" fontSize="11" fill="var(--studio-ink-muted)" className="font-mono">15,000</text>
        <text x="635" y="330" textAnchor="end" fontSize="11" fill="var(--studio-ink-muted)" className="font-mono">30,000 iters</text>

        <CalloutTag
          ax={110}
          ay={115}
          tx={285}
          ty={95}
          text={`当前追踪 LR = ${traceLr.toExponential(2)} (scale=${scale}x)`}
          tone="vermilion"
          width={254}
        />
        <CalloutTag
          ax={372}
          ay={208}
          tx={515}
          ty={185}
          text={w3 > 0.5 ? 'SH 0→1→2→3 每千步解锁' : '对数线性平滑衰减 100 倍'}
          tone={w3 > 0.5 ? 'cobalt' : 'teal'}
          width={205}
        />
      </g>
    );
  }

  if (lessonId === 'adc-params') {
    const threshE4 = stepIndex === 0 ? controlValue || 2.0 : sampleTimeline(smoothStep, [2.0, 1.5, 2.4, 2.0]);
    const percentDense = sampleTimeline(smoothStep, [0.01, 0.007, 0.01, 0.01]);
    const sim = evaluateSandboxParams({
      sensorMode: 'rgb-only',
      iteration: 30000,
      densifyGradThreshold: threshE4 * 1e-4,
      percentDense,
      shDegree: 3,
      lambdaDssim: stepIndex === 3 ? 0.35 : 0.2,
      opacityResetInterval: 3000,
      depthWeight: 0,
    });
    const breathe = Math.sin(time * 2.4) * 3;
    const gaussH = Math.min(185, Math.max(24, (sim.gaussianCount / 1_400_000) * 160)) + breathe;
    const vramH = Math.min(185, Math.max(24, (sim.vramGb / 12) * 160)) + breathe * 0.6;
    const psnrH = Math.min(185, Math.max(24, ((sim.psnrDb - 20) / 14) * 160));
    const vramDanger = sim.vramGb > 9.5;

    return (
      <g>
        <IsoBlock x={-34} y={0} z={-34} dx={68} dy={gaussH} dz={68} originX={185} originY={310} hatch="vermilion" label={`${Math.round(sim.gaussianCount / 1000)}K`} />
        <text x="185" y="362" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--studio-ink)">高斯总数</text>

        <IsoBlock x={-34} y={0} z={-34} dx={68} dy={vramH} dz={68} originX={365} originY={310} hatch={vramDanger ? 'vermilion' : 'amber'} label={`${sim.vramGb}GB`} />
        <text x="365" y="362" textAnchor="middle" fontSize="12" fontWeight="700" fill={vramDanger ? '#DC5B3E' : 'var(--studio-ink)'}>
          显存峰值 VRAM {vramDanger ? '⚠' : ''}
        </text>

        <IsoBlock x={-34} y={0} z={-34} dx={68} dy={psnrH} dz={68} originX={545} originY={310} hatch="teal" label={`${sim.psnrDb}dB`} />
        <text x="545" y="362" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--studio-ink)">预估画质 PSNR</text>

        <CalloutTag
          ax={185}
          ay={310 - gaussH}
          tx={365}
          ty={84}
          text={`grad_thresh=${(threshE4 * 1e-4).toFixed(5)} · percent_dense=${(percentDense * 100).toFixed(1)}%`}
          tone="dark"
          width={326}
        />
      </g>
    );
  }

  // Diagnostics Visual with Smooth Crossfades & Live Animated Failure Physics!
  const w0 = stepWeight(smoothStep, 0);
  const w1 = stepWeight(smoothStep, 1);
  const w2 = stepWeight(smoothStep, 2);
  const w3 = stepWeight(smoothStep, 3);
  const cards = [
    { title: '症状 ①：近景浮云 Floaters', fix: '深度监督 + 外观嵌入 + Opacity Reset', tone: '#DC5B3E' },
    { title: '症状 ②：刺猬针刺 Needles', fix: '纵横比正则 + Mip-Splatting / 2DGS', tone: '#C67D1A' },
    { title: '症状 ③：重影模糊与黑洞', fix: '查去畸变 + Pose Refine + 补 Init Pos', tone: '#2563EB' },
    { title: '症状 ④：显存 OOM 崩溃', fix: '--data_device cpu + MCMC cap_max + 分块', tone: '#0D9488' },
  ];
  const cur = cards[stepIndex] ?? cards[0];

  // Live VRAM surge & MCMC rescue wave for Step 3
  const vramCycle = (time * 0.42) % 2.4;
  const vramFrac = vramCycle < 1.2 ? lerp(0.5, 0.99, smoothstep(0, 1.0, vramCycle)) : lerp(0.99, 0.34, smoothstep(1.2, 2.0, vramCycle));
  const vramGbLive = (vramFrac * 24).toFixed(1);

  return (
    <g>
      <rect x="82" y="88" width="556" height="274" rx="14" fill="var(--studio-surface)" stroke={cur.tone} strokeWidth="2.4" />
      <rect x="82" y="88" width="556" height="44" rx="14" fill={cur.tone} />
      <text x="360" y="116" textAnchor="middle" fill="#FFF" fontSize="14" fontWeight="700">{cur.title}</text>

      {w0 > 0.01 && (
        <g opacity={w0}>
          <UnifiedSubject mode="iso" originX={490} originY={272} scale={1.12} tint="teal" />
          <ellipse cx={220 + Math.sin(time * 1.8) * 18} cy={205 + Math.cos(time * 1.4) * 8} rx="46" ry="30" fill="#DC5B3E" fillOpacity="0.45" stroke="#DC5B3E" strokeWidth="2" strokeDasharray="5 4" />
          <ellipse cx={280 - Math.sin(time * 1.5) * 16} cy={242 + Math.sin(time * 2) * 8} rx="34" ry="22" fill="#DC5B3E" fillOpacity="0.35" stroke="#DC5B3E" strokeWidth="2" strokeDasharray="5 4" />
          <text x="242" y="294" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#DC5B3E">悬空半透明彩雾飘移阻挡示范亭</text>
        </g>
      )}

      {w1 > 0.01 && (
        <g opacity={w1}>
          <g transform={`translate(360, 232) rotate(${time * 12})`}>
            {[0, 35, 75, 115, 155, 195, 235, 275, 315].map((deg, idx) => (
              <ellipse
                key={deg}
                cx="0"
                cy="0"
                rx={84 + Math.sin(time * 4 + idx) * 14}
                ry="4.2"
                transform={`rotate(${deg})`}
                fill="#C67D1A"
                fillOpacity="0.62"
                stroke="#C67D1A"
              />
            ))}
          </g>
          <UnifiedSubject mode="iso" originX={360} originY={256} scale={0.78} />
        </g>
      )}

      {w2 > 0.01 && (
        <g opacity={w2}>
          {/* Left: Double-edge ghosting on our Unified Pavilion */}
          <g opacity="0.68">
            <UnifiedSubject mode="elevation" originX={248 - Math.sin(time * 5) * 7} originY={262} scale={1.16} tint="cool" />
          </g>
          <g opacity="0.76">
            <UnifiedSubject mode="elevation" originX={264 + Math.sin(time * 5) * 7} originY={267} scale={1.16} tint="ghost" />
          </g>
          <text x="256" y="292" textAnchor="middle" fontSize="11" fontWeight="700" fill="#2563EB">位姿/去畸变失准 → 双层重影</text>

          {/* Right: Missing Init Pos black hole directly on our Pavilion's lower wall */}
          <UnifiedSubject mode="elevation" originX={496} originY={264} scale={1.16} />
          <circle cx="496" cy="236" r={23 + Math.sin(time * 3) * 2.5} fill="#1A1D21" stroke="#DC5B3E" strokeWidth="1.6" strokeDasharray="4 3" />
          <text x="496" y="240" textAnchor="middle" fill="#FFF" fontSize="10" fontWeight="700">空洞黑斑</text>
          <text x="496" y="292" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--studio-ink-muted)">缺 Init Pos → 局部黑洞</text>
        </g>
      )}

      {w3 > 0.01 && (
        <g opacity={w3}>
          <rect x="145" y="176" width="430" height="44" rx="8" fill="var(--studio-surface-muted)" stroke="var(--studio-ink)" strokeWidth="1.6" />
          <rect
            x="145"
            y="176"
            width={Math.max(40, vramFrac * 430)}
            height="44"
            rx="8"
            fill={vramFrac > 0.78 ? 'url(#hatch-vermilion)' : 'url(#hatch-teal)'}
            stroke={vramFrac > 0.78 ? '#DC5B3E' : '#0D9488'}
            strokeWidth="2"
          />
          <rect x="255" y="184" width="210" height="28" rx="5" fill="#1B1F24" />
          <text x="360" y="203" textAnchor="middle" fill="#FFF" fontSize="12" fontWeight="700" className="font-mono">
            VRAM {vramGbLive} / 24.0 GB {vramFrac > 0.9 ? '(OOM!)' : '(安全)'}
          </text>
          <text x="360" y="256" textAnchor="middle" fontSize="12" fontWeight="600" fill="#0D9488">
            {vramFrac > 0.78 ? '传统 ADC 失控飙升至爆显存...' : '开启 MCMC cap_max + CPU 缓存 → 稳降 8 GB!'}
          </text>
        </g>
      )}

      <rect x="122" y="306" width="476" height="38" rx="8" fill="#1B1F24" />
      <text x="360" y="329" textAnchor="middle" fill="#FFF" fontSize="12" fontWeight="700">根治处方：{cur.fix}</text>
    </g>
  );
};
