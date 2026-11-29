import React from 'react';
import { buildExtrinsicsW2C, computePerspectiveNDC } from '../../utils/gsMath';
import {
  generateArchitecturalScene3D,
  interpCloudPoints,
  lerp,
  projectAndSortGaussians3D,
  projectPoint3D,
  sampleTimeline,
  stepWeight,
} from '../../utils/scene3d';
import { CalloutTag, IsoBlock, IsoCameraIcon, UnifiedSubject } from './SvgPrimitives';
import type { LiveVisualProps } from './AcquisitionVisuals';

const RANDOM_CLOUD = generateArchitecturalScene3D('random');
const SFM_CLOUD = generateArchitecturalScene3D('sfm');
const LIDAR_CLOUD = generateArchitecturalScene3D('lidar');

/**
 * Lesson 02-1: SfM (COLMAP / GLOMAP)
 * Continuous Choreography: Persistent Keypoints fly seamlessly from SIFT Detection -> Dual Matching -> 3D Triangulation -> BA Convergence!
 */
export const SfmPoseVisual: React.FC<LiveVisualProps> = ({ smoothStep, controlValue, time }) => {
  const w0 = stepWeight(smoothStep, 0);
  const w1 = stepWeight(smoothStep, 1);
  const w2 = stepWeight(smoothStep, 2);
  const w3 = stepWeight(smoothStep, 3);
  const w4 = stepWeight(smoothStep, 4);

  const scanX = 120 + ((time * 130) % 480);
  const sparkT = (time * 0.85) % 1;
  const stage = Math.floor(time * 0.9) % 4;

  const baPct = w3 > 0.05 ? controlValue : 55;
  const errPx = Number((3.8 - (baPct / 100) * 3.34).toFixed(2));
  const baOffset = (1 - baPct / 100) * 48;

  const raceT = (time * 0.25) % 1;
  const colmapProg = Math.min(1, raceT * 0.35);
  const glomapProg = Math.min(1, raceT * 2.2);

  // 4 Hero Keypoints anchored to the Unified Pavilion's real architectural corners (spire, eaves, plinth)
  const heroTrack = [
    {
      s0: [360, 162],
      s1L: [170, 176],
      s1R: [550, 180],
      s2: [360, 140],
      s3: [256, 172],
      dx: 1,
      dy: -0.7,
    },
    {
      s0: [326, 200],
      s1L: [118, 228],
      s1R: [498, 232],
      s2: [324, 174],
      s3: [458, 176],
      dx: -0.9,
      dy: -0.8,
    },
    {
      s0: [426, 224],
      s1L: [222, 228],
      s1R: [602, 232],
      s2: [396, 174],
      s3: [272, 276],
      dx: 0.8,
      dy: 0.9,
    },
    {
      s0: [360, 294],
      s1L: [170, 276],
      s1R: [550, 280],
      s2: [360, 224],
      s3: [448, 270],
      dx: -1,
      dy: 0.6,
    },
  ];

  const extraTriPts = [
    [382, 172], [304, 198], [362, 206], [418, 192], [332, 156], [378, 152],
  ];

  const cams = [
    { cx: 165, cy: 315, ang: -42, lbl: '种子帧 1' },
    { cx: 295, cy: 342, ang: -78, lbl: '种子帧 2' },
    { cx: 435, cy: 338, ang: -108, lbl: 'PnP 帧 3' },
    { cx: 560, cy: 298, ang: -138, lbl: 'PnP 帧 4' },
  ];

  return (
    <g>
      {/* Step 0: Single Frame SIFT Feature Extraction on the Unified Pavilion */}
      {w0 > 0.01 && (
        <g opacity={w0}>
          <rect x="115" y="86" width="490" height="258" rx="12" fill="var(--studio-surface)" stroke="var(--studio-ink)" strokeWidth="2" />
          <UnifiedSubject mode="iso" originX={360} originY={278} scale={1.68} />
          <line x1={scanX} y1="92" x2={scanX} y2="338" stroke="#DC5B3E" strokeWidth="2" strokeOpacity="0.65" />
          <CalloutTag ax={360} ay={162} tx={360} ty={376} text="提取 4,096+ 示范亭跨视角不变角点 (SIFT / SuperPoint)" tone="vermilion" width={314} />
        </g>
      )}

      {/* Step 1: Split into Image A & B + RANSAC Matching on the Unified Pavilion */}
      {w1 > 0.01 && (
        <g opacity={w1}>
          <rect x="65" y="100" width="210" height="225" rx="10" fill="var(--studio-surface)" stroke="var(--studio-ink)" strokeWidth="1.8" />
          <text x="170" y="126" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--studio-ink)">图像 A (示范亭视角 1)</text>
          <g opacity="0.82">
            <UnifiedSubject mode="elevation" originX={170} originY={302} scale={1.58} />
          </g>
          <rect x="445" y="100" width="210" height="225" rx="10" fill="var(--studio-surface)" stroke="var(--studio-ink)" strokeWidth="1.8" />
          <text x="550" y="126" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--studio-ink)">图像 B (示范亭视角 2)</text>
          <g opacity="0.82">
            <UnifiedSubject mode="elevation" originX={550} originY={306} scale={1.58} />
          </g>

          {heroTrack.map((kp, idx) => {
            const [x1, y1] = kp.s1L;
            const [x2, y2] = kp.s1R;
            const sx = x1 + (x2 - x1) * sparkT;
            const sy = y1 + (y2 - y1) * sparkT;
            return (
              <g key={idx}>
                <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#0D9488" strokeWidth="2.1" strokeOpacity="0.8" />
                <circle cx={x2} cy={y2} r="4.2" fill="#0D9488" />
                <circle cx={sx} cy={sy} r="4.5" fill="#0D9488" stroke="#FFF" strokeWidth="1.2" />
              </g>
            );
          })}

          <line x1="125" y1="296" x2="595" y2="152" stroke="#DC5B3E" strokeWidth="2.2" className="anim-flow" />
          <circle cx="360" cy="224" r="14" fill="#DC5B3E" fillOpacity="0.16" />
          <text x="360" y="230" textAnchor="middle" fontSize="16" fontWeight="700" fill="#DC5B3E">×</text>
          <CalloutTag ax={360} ay={170} tx={360} ty={68} text="RANSAC 保留对极内点 (绿线匹配成功)" tone="teal" width={246} />
          <CalloutTag ax={360} ay={242} tx={360} ty={372} text="剔除重复纹理误匹配 (红虚线)" tone="vermilion" width={215} />
        </g>
      )}

      {/* Step 2: Incremental 3D Triangulation & PnP Registration of the Unified Pavilion */}
      {w2 > 0.01 && (
        <g opacity={w2}>
          <g opacity={0.28 + stage * 0.16}>
            <UnifiedSubject mode="wireframe" originX={360} originY={232} scale={1.18} />
          </g>
          {extraTriPts.map(([x, y], i) => {
            const visible = i < (stage + 1) * 2;
            return (
              <circle
                key={i}
                cx={x}
                cy={y}
                r={visible ? 5 : 2.5}
                fill={visible ? (i % 2 === 0 ? '#0D9488' : '#2563EB') : 'var(--studio-border)'}
                stroke="var(--studio-surface)"
                strokeWidth="1"
              />
            );
          })}

          {cams.map((c, idx) => {
            const active = idx <= stage;
            const isNewest = idx === stage;
            return (
              <g key={c.lbl} opacity={active ? 1 : 0.25}>
                {isNewest &&
                  heroTrack.map((kp, j) => (
                    <line key={j} x1={c.cx} y1={c.cy} x2={kp.s2[0]} y2={kp.s2[1]} stroke="#DC5B3E" strokeWidth="1.6" className="anim-flow" />
                  ))}
                <IsoCameraIcon
                  cx={c.cx}
                  cy={c.cy}
                  angleDeg={c.ang}
                  color={isNewest ? '#DC5B3E' : '#0D9488'}
                  label={c.lbl}
                  fovLength={isNewest ? 105 : 75}
                  fovSpread={24}
                />
              </g>
            );
          })}
          <CalloutTag ax={360} ay={130} tx={360} ty={72} text={`增量三角化进度：已注册 ${stage + 1} / 4 帧 · 3D 点云持续生长`} tone="cobalt" width={316} />
        </g>
      )}

      {/* Step 3: Bundle Adjustment Reprojection Error Magnifier */}
      {w3 > 0.01 && (
        <g opacity={w3}>
          <rect x="172" y="88" width="376" height="246" rx="14" fill="var(--studio-surface)" stroke="var(--studio-ink)" strokeWidth="2" />
          <text x="360" y="116" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--studio-ink-muted)">
            像素平面重投影误差放大视图 (拖动下方滑块拉合)
          </text>
          {heroTrack.map((kp, idx) => {
            const [gx, gy] = kp.s3;
            const px = gx + kp.dx * baOffset;
            const py = gy + kp.dy * baOffset;
            return (
              <g key={idx}>
                <line x1={gx} y1={gy} x2={px} y2={py} stroke="#DC5B3E" strokeWidth="2.4" className={baOffset > 4 ? 'anim-flow' : undefined} />
                <circle cx={gx} cy={gy} r="8" fill="none" stroke="#0D9488" strokeWidth="2.4" />
              </g>
            );
          })}
          <CalloutTag
            ax={360}
            ay={334}
            tx={360}
            ty={376}
            text={`BA 进度 ${baPct}% · 平均重投影误差 = ${errPx} px`}
            tone={errPx < 0.8 ? 'teal' : 'vermilion'}
            width={280}
          />
        </g>
      )}

      {/* Step 4: COLMAP vs GLOMAP Racing Progress */}
      {w4 > 0.01 && (
        <g opacity={w4}>
          <text x="72" y="108" fontSize="13" fontWeight="700" fill="var(--studio-ink)">COLMAP 增量式：逐帧排队注册 + 反复 BA (1500张 ≈ 185 分钟)</text>
          <rect x="72" y="124" width="576" height="44" rx="10" fill="var(--studio-surface-muted)" stroke="var(--studio-ink)" strokeWidth="1.6" />
          <rect x="72" y="124" width={Math.max(36, colmapProg * 576)} height="44" rx="10" fill="url(#hatch-amber)" stroke="#C67D1A" strokeWidth="2" />
          <text x="360" y="151" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--studio-ink)" className="font-mono">
            {Math.round(colmapProg * 100)}% (串行瓶颈)
          </text>

          <text x="72" y="228" fontSize="13" fontWeight="700" fill="#DC5B3E">GLOMAP 全局式：一步全局旋转平均 + 全局定位 (1500张 ≈ 6 分钟 · 快 30x)</text>
          <rect x="72" y="244" width="576" height="44" rx="10" fill="var(--studio-surface-muted)" stroke="#DC5B3E" strokeWidth="1.8" />
          <rect x="72" y="244" width={Math.max(40, glomapProg * 576)} height="44" rx="10" fill="#DC5B3E" />
          <text x="360" y="271" textAnchor="middle" fontSize="12" fontWeight="700" fill="#FFF" className="font-mono">
            {glomapProg >= 0.99 ? '100% 重建完成! 直接输出兼容 sparse/0' : `${Math.round(glomapProg * 100)}% 全局并行求解中...`}
          </text>
          <CalloutTag ax={360} ay={288} tx={360} ty={354} text="100% 兼容 COLMAP database.db 与 3DGS 下游管线" tone="teal" width={316} />
        </g>
      )}

      {/* PERSISTENT HERO KEYPOINTS — Glide continuously across Steps 0 -> 1 -> 2 -> 3! */}
      {smoothStep < 3.8 && (
        <g opacity={1 - w4}>
          {heroTrack.map((kp, idx) => {
            const x = sampleTimeline(smoothStep, [
              kp.s0[0],
              kp.s1L[0],
              kp.s2[0],
              kp.s3[0] + kp.dx * baOffset,
              kp.s3[0],
            ]);
            const y = sampleTimeline(smoothStep, [
              kp.s0[1],
              kp.s1L[1],
              kp.s2[1],
              kp.s3[1] + kp.dy * baOffset,
              kp.s3[1],
            ]);
            const detected = w0 > 0.5 && Math.abs(x - scanX) < 55;
            const color = smoothStep < 0.5 ? '#DC5B3E' : smoothStep < 2.5 ? '#0D9488' : '#DC5B3E';
            return (
              <g key={idx}>
                {w0 > 0.1 && (
                  <circle
                    cx={x}
                    cy={y}
                    r={detected ? 14 : 8}
                    fill="#DC5B3E"
                    fillOpacity={(detected ? 0.3 : 0.14) * w0}
                    stroke="#DC5B3E"
                    strokeOpacity={w0}
                    strokeWidth={detected ? 2.2 : 1.4}
                  />
                )}
                <circle cx={x} cy={y} r={5} fill={color} stroke="var(--studio-surface)" strokeWidth="1.4" />
              </g>
            );
          })}
        </g>
      )}
    </g>
  );
};

/**
 * Lesson 02-2: Coordinate Systems & Poses
 * Continuous Choreography: Persistent 3D Coordinate Gizmo glides from Left (Step 0) -> Center Expanded (Step 1),
 * and Persistent 3DGS Scene Cube glides from Right (Step 3) -> Center Bounding Sphere (Step 4).
 */
export const CoordPosesVisual: React.FC<LiveVisualProps> = ({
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

  // Persistent 3D Coordinate Gizmo glides seamlessly from Step 0 (left World) -> Step 1 (Center OpenCV/OpenGL)!
  const gizmoOpacity = Math.max(w0, w1);
  const gizmoCx = sampleTimeline(smoothStep, [168, 340, 340, 340, 340]);
  const gizmoCy = sampleTimeline(smoothStep, [252, 226, 226, 226, 226]);
  const gizmoFocal = sampleTimeline(smoothStep, [225, 330, 330, 330, 330]);

  const isOpenGL = w1 > 0.25 && Math.round(controlValue) === 1;
  const yaw = orbitYaw + Math.sin(time * 0.6) * 0.28;
  const pitch = orbitPitch;

  // Step 0 live point packet traveling along W2C / C2W curves
  const w2cT = (time * 0.55) % 1;
  const w2cX = (1 - w2cT) * (1 - w2cT) * 228 + 2 * (1 - w2cT) * w2cT * 355 + w2cT * w2cT * 478;
  const w2cY = (1 - w2cT) * (1 - w2cT) * 184 + 2 * (1 - w2cT) * w2cT * 112 + w2cT * w2cT * 182;

  const origin = projectPoint3D({ x: 0, y: 0, z: 0 }, yaw, pitch, gizmoCx, gizmoCy, gizmoFocal, 4.8);
  const axisX = projectPoint3D({ x: 1.35, y: 0, z: 0 }, yaw, pitch, gizmoCx, gizmoCy, gizmoFocal, 4.8);
  const axisY = projectPoint3D({ x: 0, y: isOpenGL ? 1.35 : -1.35, z: 0 }, yaw, pitch, gizmoCx, gizmoCy, gizmoFocal, 4.8);
  const axisZ = projectPoint3D({ x: 0, y: 0, z: isOpenGL ? -1.35 : 1.35 }, yaw, pitch, gizmoCx, gizmoCy, gizmoFocal, 4.8);
  // Real 3D test point sitting physically in front of the lens (+Z in OpenCV, -Z in OpenGL)
  const testPt = projectPoint3D({ x: 0.2, y: 0.15, z: 1.55 }, yaw, pitch, gizmoCx, gizmoCy, gizmoFocal, 4.8);

  // Step 0 live W2C example proving C_w = -R^T t != t
  const w2cDemo = buildExtrinsicsW2C({ x: 2.0, y: 0.0, z: -1.0 }, 20, 0);

  // Step 2 live projection packet computed via exact W2C + official 3DGS Perspective NDC
  const pipeT = (time * 0.42) % 1;
  const probeX = lerp(140, 576, pipeT);
  const pW2 = { x: 1.8, y: -0.4, z: 4.2 };
  const extPipe = buildExtrinsicsW2C({ x: 0.6, y: 0.1, z: 0.8 }, 12, 0);
  const pC2 = {
    x: extPipe.R[0][0] * pW2.x + extPipe.R[0][1] * pW2.y + extPipe.R[0][2] * pW2.z + extPipe.t.x,
    y: extPipe.R[1][0] * pW2.x + extPipe.R[1][1] * pW2.y + extPipe.R[1][2] * pW2.z + extPipe.t.y,
    z: extPipe.R[2][0] * pW2.x + extPipe.R[2][1] * pW2.y + extPipe.R[2][2] * pW2.z + extPipe.t.z,
  };
  const ndc2 = computePerspectiveNDC(pC2, 60, 16 / 9, 0.01, 100);
  const probeLabel =
    pipeT < 0.34
      ? `P_w=(${pW2.x.toFixed(1)}, ${pW2.y.toFixed(1)}, ${pW2.z.toFixed(1)})`
      : pipeT < 0.68
        ? `P_c=(${pC2.x.toFixed(2)}, ${pC2.y.toFixed(2)}, ${pC2.z.toFixed(2)})`
        : `NDC=(${ndc2.ndcX >= 0 ? '+' : ''}${ndc2.ndcX.toFixed(2)}, ${ndc2.ndcY >= 0 ? '+' : ''}${ndc2.ndcY.toFixed(2)}, ${ndc2.ndcZ.toFixed(3)})`;

  // Persistent Scene Block glides from Step 3 (3DGS Trainer at 560,275) -> Step 4 (Scene Center at 360,238)!
  const sceneOpacity = Math.max(w3, w4);
  const sceneX = lerp(560, 360, Math.max(0, Math.min(1, smoothStep - 3)));
  const sceneY = lerp(275, 238, Math.max(0, Math.min(1, smoothStep - 3)));
  const sceneScale = lerp(1.0, 0.56, Math.max(0, Math.min(1, smoothStep - 3)));
  const ringPulse = Math.sin(time * 2.2) * 4;

  return (
    <g>
      {/* Step 0: W2C / C2W Rigid Transform Flow */}
      {w0 > 0.01 && (
        <g opacity={w0}>
          <text x="168" y="328" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="var(--studio-ink)">世界坐标系 World</text>
          <g transform="translate(534, 224)">
            <IsoCameraIcon cx={0} cy={0} angleDeg={-155 + Math.sin(time * 1.4) * 6} color="#DC5B3E" fovLength={92} fovSpread={32} />
            <text x="0" y="52" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="var(--studio-ink)">相机坐标系 Cam</text>
            <text x="0" y="70" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#DC5B3E" className="font-mono">C_w = -Rᵀt = (2.0, 0, -1.0)</text>
            <text x="0" y="86" textAnchor="middle" fontSize="9.8" fill="var(--studio-ink-muted)" className="font-mono">t_w2c = ({w2cDemo.t.x.toFixed(2)}, 0, {w2cDemo.t.z.toFixed(2)}) ≠ C_w</text>
          </g>
          <path d="M 228 184 Q 355 112 478 182" fill="none" stroke="#DC5B3E" strokeWidth="2.6" className="anim-flow" markerEnd="url(#arrow-vermilion)" />
          <circle cx={w2cX} cy={w2cY} r="5.5" fill="#DC5B3E" stroke="#FFF" strokeWidth="1.5" />
          <rect x="272" y="114" width="172" height="32" rx="7" fill="#DC5B3E" />
          <text x="358" y="134" textAnchor="middle" fill="#FFF" fontSize="11.5" fontWeight="700" className="font-mono">W2C: P_c = R·P_w + t</text>
          <path d="M 478 286 Q 355 352 228 290" fill="none" stroke="#2563EB" strokeWidth="2.6" className="anim-flow" markerEnd="url(#arrow-cobalt)" />
          <rect x="272" y="320" width="172" height="32" rx="7" fill="#2563EB" />
          <text x="358" y="340" textAnchor="middle" fill="#FFF" fontSize="11.5" fontWeight="700" className="font-mono">C2W = inv(W2C)</text>
        </g>
      )}

      {/* Step 1: OpenCV vs OpenGL Frame + Real Z-Sign Blackout Diagnostic */}
      {w1 > 0.01 && (
        <g opacity={w1}>
          <rect x="96" y="72" width="528" height="282" rx="14" fill="var(--studio-surface)" stroke="var(--studio-ink)" strokeWidth="2" />
          <text x="360" y="102" textAnchor="middle" fontSize="13.5" fontWeight="700" fill={isOpenGL ? '#2563EB' : '#DC5B3E'}>
            {isOpenGL ? 'OpenGL / Blender / NeRF 约定 (Right-Up-Back)' : 'COLMAP / OpenCV 约定 (Right-Down-Forward)'}
          </text>
          {/* Live Z-sign visibility check for the physical scene point P */}
          <rect x="462" y="124" width="150" height="106" rx="9" fill="#1B1F24" stroke={isOpenGL ? '#DC5B3E' : '#0D9488'} strokeWidth="1.8" />
          <text x="537" y="146" textAnchor="middle" fontSize="10.2" fontWeight="700" fill="#CBD5E1">3DGS 光栅深度测试</text>
          <text x="537" y="172" textAnchor="middle" fontSize="13" fontWeight="700" fill={isOpenGL ? '#F49A83' : '#2DD4BF'} className="font-mono">
            {isOpenGL ? 'Z_c = -3.20m' : 'Z_c = +3.20m'}
          </text>
          <text x="537" y="194" textAnchor="middle" fontSize="9.8" fontWeight="600" fill={isOpenGL ? '#DC5B3E' : '#2DD4BF'}>
            {isOpenGL ? 'z < 0.2 被视锥剔除→黑屏' : 'z > 0.2 镜头前方·正常渲染'}
          </text>
          <text x="537" y="216" textAnchor="middle" fontSize="9" fill="#9BA3AE" className="font-mono">
            {isOpenGL ? '需右乘 diag(1,-1,-1,1)' : '原生对齐 3DGS CUDA'}
          </text>
          <CalloutTag ax={360} ay={354} tx={360} ty={386} text="严格换算：C2W_cv = C2W_gl @ diag(1, -1, -1, 1) (支持拖拽旋转)" tone="dark" width={384} />
        </g>
      )}

      {/* PERSISTENT ROTATABLE 3D COORDINATE GIZMO (Step 0 -> Step 1) */}
      {gizmoOpacity > 0.01 && (
        <g opacity={gizmoOpacity}>
          <line x1={origin.x} y1={origin.y} x2={axisX.x} y2={axisX.y} stroke="#DC5B3E" strokeWidth="3.2" markerEnd="url(#arrow-vermilion)" />
          <text x={axisX.x + 10} y={axisX.y + 4} fontSize="12" fontWeight="700" fill="#DC5B3E" className="font-mono">+X 右</text>

          <line x1={origin.x} y1={origin.y} x2={axisY.x} y2={axisY.y} stroke="#0D9488" strokeWidth="3.2" markerEnd="url(#arrow-teal)" />
          <text x={axisY.x + 10} y={axisY.y + (isOpenGL ? -8 : 14)} fontSize="12" fontWeight="700" fill="#0D9488" className="font-mono">
            {isOpenGL ? '+Y 朝上' : '+Y 朝下'}
          </text>

          <line x1={origin.x} y1={origin.y} x2={axisZ.x} y2={axisZ.y} stroke="#2563EB" strokeWidth="3.2" markerEnd="url(#arrow-cobalt)" />
          <text x={axisZ.x + (axisZ.x < origin.x ? -78 : 10)} y={axisZ.y + 4} fontSize="12" fontWeight="700" fill="#2563EB" className="font-mono">
            {isOpenGL ? '+Z 指向脑后!' : '+Z 镜头前方'}
          </text>
          {/* Physical test scene point sitting along forward optical ray in Step 1 */}
          {w1 > 0.2 && (
            <g opacity={w1}>
              <circle cx={testPt.x} cy={testPt.y} r="6.5" fill={isOpenGL ? '#DC5B3E' : '#0D9488'} stroke="#FFF" strokeWidth="1.6" />
              <text x={testPt.x + 10} y={testPt.y + 4} fontSize="10.5" fontWeight="700" fill={isOpenGL ? '#DC5B3E' : '#0D9488'} className="font-mono">P</text>
            </g>
          )}
          <circle cx={origin.x} cy={origin.y} r="8" fill="#1B1F24" stroke="var(--studio-surface)" strokeWidth="2" />
        </g>
      )}

      {/* Step 2: 3-Stage Projection Pipeline with Live Transforming Coordinate Probe */}
      {w2 > 0.01 && (
        <g opacity={w2}>
          {[
            { x: 64, label: 'World 3D', sub: '(X_w, Y_w, Z_w)', hatch: 'teal' as const },
            { x: 282, label: 'Camera 3D', sub: 'viewmatrix (W2C)', hatch: 'cobalt' as const },
            { x: 500, label: 'NDC [-1, 1]', sub: 'projmatrix (znear/far)', hatch: 'vermilion' as const },
          ].map((s, idx) => (
            <g key={s.label}>
              <IsoBlock x={-48} y={0} z={-36} dx={96} dy={68} dz={72} originX={s.x + 76} originY={248} hatch={s.hatch} label={s.label} />
              <text x={s.x + 76} y="328" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="var(--studio-ink-muted)" className="font-mono">
                {s.sub}
              </text>
              {idx < 2 && (
                <line x1={s.x + 152} y1="215" x2={s.x + 206} y2="215" stroke="#DC5B3E" strokeWidth="2.6" className="anim-flow" markerEnd="url(#arrow-vermilion)" />
              )}
            </g>
          ))}
          {/* Live Coordinate Token Physically Morphing World -> Camera -> NDC */}
          <line x1="140" y1="364" x2="576" y2="364" stroke="var(--studio-border)" strokeWidth="2" strokeDasharray="4 4" />
          <circle cx={probeX} cy="364" r="7" fill="#DC5B3E" stroke="#FFF" strokeWidth="2" />
          <rect x={Math.max(66, Math.min(448, probeX - 102))} y="376" width="204" height="24" rx="5" fill="#1B1F24" />
          <text x={Math.max(168, Math.min(550, probeX))} y="392" textAnchor="middle" fontSize="10" fontWeight="700" fill="#2DD4BF" className="font-mono">
            {probeLabel}
          </text>
          <CalloutTag ax={358} ay={155} tx={360} ty={86} text="full_proj = world_view @ projection (z∈[0,1])" tone="dark" width={290} />
        </g>
      )}

      {/* Step 3: COLMAP Data Files Streaming into Trainer */}
      {w3 > 0.01 && (
        <g opacity={w3}>
          {[
            { x: 68, y: 112, name: 'images/', desc: '去畸变 RGB 真值照片', color: '#DC5B3E' },
            { x: 68, y: 196, name: 'cameras.bin', desc: 'PINHOLE: W, H, fx, fy, cx, cy', color: '#2563EB' },
            { x: 68, y: 280, name: 'images.bin', desc: '每帧 W2C 四元数 q + 平移 t', color: '#C67D1A' },
            { x: 68, y: 364, name: 'points3D.bin', desc: 'Init Pos (X,Y,Z,R,G,B)', color: '#0D9488' },
          ].map((f) => (
            <g key={f.name}>
              <rect x={f.x} y={f.y - 28} width="256" height="56" rx="9" fill="var(--studio-surface)" stroke={f.color} strokeWidth="2" />
              <text x={f.x + 16} y={f.y - 4} fontSize="13" fontWeight="700" fill={f.color} className="font-mono">{f.name}</text>
              <text x={f.x + 16} y={f.y + 15} fontSize="11" fill="var(--studio-ink-muted)">{f.desc}</text>
              <path d={`M ${f.x + 258} ${f.y} C 386 ${f.y}, 392 238, 456 238`} fill="none" stroke={f.color} strokeWidth="2.4" className="anim-flow" />
            </g>
          ))}
        </g>
      )}

      {/* Step 4: Scene Bounding Sphere (cameras_extent) */}
      {w4 > 0.01 && (
        <g opacity={w4}>
          <circle cx="360" cy="220" r={138 + ringPulse} fill="#2563EB" fillOpacity="0.06" stroke="#2563EB" strokeWidth="2" strokeDasharray="7 5" />
          <line x1="360" y1="220" x2={498 + ringPulse} y2="220" stroke="#DC5B3E" strokeWidth="2.6" markerEnd="url(#arrow-vermilion)" />
          <text x="432" y="208" textAnchor="middle" fontSize="12" fontWeight="700" fill="#DC5B3E" className="font-mono">cameras_extent (R)</text>
          {[20, 85, 155, 210, 275, 330].map((deg) => {
            const rad = ((deg + time * 12) * Math.PI) / 180;
            return <circle key={deg} cx={360 + Math.cos(rad) * 120} cy={220 + Math.sin(rad) * 120} r="6.5" fill="#1B1F24" stroke="#DC5B3E" strokeWidth="2" />;
          })}
          <circle cx="628" cy="112" r={7 + Math.sin(time * 6) * 2} fill="#DC5B3E" />
          <line x1="498" y1="220" x2="628" y2="112" stroke="#DC5B3E" strokeWidth="1.6" className="anim-flow" />
          <CalloutTag ax={628} ay={112} tx={550} ty={70} text="警惕离群相机拉爆 LR!" tone="vermilion" width={166} />
          <CalloutTag ax={360} ay={360} tx={360} ty={388} text="spatial_lr_scale & percent_dense 均锚定此半径 R" tone="dark" width={316} />
        </g>
      )}

      {/* PERSISTENT UNIFIED PAVILION SCENE (Glides from Step 3 Right -> Step 4 Bounding Sphere Center!) */}
      {sceneOpacity > 0.01 && (
        <g opacity={sceneOpacity} transform={`translate(${sceneX}, ${sceneY}) scale(${sceneScale})`}>
          <UnifiedSubject
            mode="iso"
            originX={0}
            originY={12}
            scale={1.18}
            tint={smoothStep > 3.5 ? 'teal' : 'default'}
            label={smoothStep > 3.5 ? '示范亭 Scene' : '3DGS Trainer'}
          />
        </g>
      )}
    </g>
  );
};

/**
 * Lesson 02-3: Initialization Point Cloud & Depth Priors
 * Continuous Choreography: Single 3-NN point blooms smoothly into the Rotatable 3D Cloud (Step 1),
 * which glides cleanly to the right for Voxel Downsampling (Step 2) and morphs smoothly across Random/SfM/LiDAR!
 */
export const InitDepthVisual: React.FC<LiveVisualProps> = ({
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

  // Step 0 breathing 3-NN radius
  const breath = Math.sin(time * 1.8) * 18;
  const n1 = [442 + breath, 178 - breath * 0.4];
  const n2 = [295 - breath * 0.8, 146 - breath * 0.5];
  const n3 = [322 - breath * 0.5, 294 + breath * 0.6];
  const avgR = Math.round(92 + breath * 0.75);

  // Persistent Rotatable 3D Point Cloud active across Steps 0.3 .. 2.7!
  const cloudOpacity = Math.max(w1, w2);
  const cloudCx = sampleTimeline(smoothStep, [360, 360, 518, 518, 518]);
  const cloudCy = sampleTimeline(smoothStep, [215, 212, 224, 224, 224]);
  const cloudFocal = sampleTimeline(smoothStep, [65, 330, 255, 255, 255]);

  // Smooth 3D point-cloud morphing when dragging slider in Step 1, or transitioning to LiDAR in Step 2!
  const modeVal = w1 > 0.3 ? controlValue : 2;
  const morphedSource =
    modeVal <= 1
      ? interpCloudPoints(RANDOM_CLOUD, SFM_CLOUD, modeVal)
      : interpCloudPoints(SFM_CLOUD, LIDAR_CLOUD, modeVal - 1);

  const yaw = orbitYaw + time * 0.42;
  const projectedCloud =
    cloudOpacity > 0.01
      ? projectAndSortGaussians3D(morphedSource, yaw, orbitPitch, cloudCx, cloudCy, cloudFocal, 5.2)
      : [];

  const modeIdx = Math.max(0, Math.min(2, Math.round(controlValue)));
  const labels = [
    '随机均匀撒点 (空中噪点多 · 无轮廓)',
    'COLMAP SfM 稀疏点云 (紧贴建筑棱角边缘)',
    'LiDAR 融合稠密点云 (表面全覆盖 · 无死角)',
  ];

  // Step 3 least-squares fit
  const fitWave = Math.sin(time * 1.6) * 0.5 + 0.5;
  const tilt = (1 - fitWave) * 24;

  // Step 4 COLMAP vs VGGT
  const activeStep = Math.floor(time * 1.5) % 4;

  return (
    <g>
      {/* Step 0: 3-NN Initial Scale Distance Visualizer */}
      {w0 > 0.01 && (
        <g opacity={w0}>
          <circle cx="360" cy="215" r={avgR} fill="#DC5B3E" fillOpacity="0.14" stroke="#DC5B3E" strokeWidth="2.2" strokeDasharray="6 4" />
          <circle cx="360" cy="215" r="8" fill="#DC5B3E" stroke="var(--studio-surface)" strokeWidth="2" />
          {[
            [n1[0], n1[1], 'd₁'],
            [n2[0], n2[1], 'd₂'],
            [n3[0], n3[1], 'd₃'],
          ].map(([nx, ny, lbl]) => (
            <g key={lbl as string}>
              <line x1="360" y1="215" x2={nx as number} y2={ny as number} stroke="#2563EB" strokeWidth="2.2" className="anim-flow" />
              <circle cx={nx as number} cy={ny as number} r="6.5" fill="#2563EB" />
              <text x={(360 + (nx as number)) / 2 + 12} y={(215 + (ny as number)) / 2 - 4} fontSize="11.5" fontWeight="700" fill="#2563EB" className="font-mono">
                {lbl}
              </text>
            </g>
          ))}
          <CalloutTag ax={360} ay={215} tx={555} ty={104} text="s₀ = √((d₁²+d₂²+d₃²)/3)" tone="dark" width={186} />
          <CalloutTag ax={360 + avgR} ay={215} tx={558} ty={332} text={`邻居越远 → 初始椭球越大 (r=${avgR})`} tone="vermilion" width={205} />
        </g>
      )}

      {/* Step 2 Left Input Card + Right Container (Behind Persistent 3D Cloud!) */}
      {w2 > 0.01 && (
        <g opacity={w2}>
          <rect x="52" y="102" width="224" height="218" rx="12" fill="var(--studio-surface)" stroke="var(--studio-ink)" strokeWidth="1.8" />
          <text x="164" y="130" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--studio-ink)">原始雷达点云 (2000万点)</text>
          {Array.from({ length: 68 }).map((_, i) => (
            <circle key={i} cx={80 + ((i * 29) % 168)} cy={150 + ((i * 19) % 148)} r="2.6" fill="#0D9488" fillOpacity="0.72" />
          ))}
          <line x1="286" y1="212" x2="366" y2="212" stroke="#DC5B3E" strokeWidth="2.8" className="anim-flow" markerEnd="url(#arrow-vermilion)" />
          <text x="326" y="196" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#DC5B3E">3cm 体素滤波</text>
          <rect x="378" y="88" width="280" height="248" rx="12" fill="var(--studio-surface)" stroke="#0D9488" strokeWidth="2" />
          <text x="518" y="114" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0D9488">体素重心 3D 点云 (30万黄金规模)</text>
        </g>
      )}

      {/* PERSISTENT ROTATABLE 3D CLOUD — Blooms from Step 0 -> Morphs in Step 1 -> Glides Right into Step 2! */}
      {cloudOpacity > 0.01 && (
        <g opacity={cloudOpacity}>
          {projectedCloud.map((pt) => {
            const r = (pt.rx * pt.scale) / 92;
            const fillColor = w2 > 0.5 ? (pt.layer === 'edge' ? '#DC5B3E' : '#0D9488') : pt.color;
            return (
              <circle
                key={pt.id}
                cx={pt.x}
                cy={pt.y}
                r={Math.max(2.4, Math.min(7.2, r))}
                fill={fillColor}
                fillOpacity={0.45 + (1 - (pt.depth - 3.5) / 3.5) * 0.48}
                stroke="var(--studio-surface)"
                strokeWidth="0.6"
              />
            );
          })}
        </g>
      )}

      {/* Step 1 Callout */}
      {w1 > 0.01 && (
        <g opacity={w1}>
          <CalloutTag
            ax={360}
            ay={342}
            tx={360}
            ty={382}
            text={labels[modeIdx] ?? labels[1]}
            tone={modeIdx === 0 ? 'amber' : modeIdx === 1 ? 'cobalt' : 'teal'}
            width={310}
          />
        </g>
      )}

      {/* Step 3: Mono-Depth Affine Least-Squares Alignment */}
      {w3 > 0.01 && (
        <g opacity={w3}>
          <line x1="130" y1="322" x2="590" y2="322" stroke="var(--studio-ink)" strokeWidth="2" markerEnd="url(#arrow-ink)" />
          <line x1="130" y1="322" x2="130" y2="90" stroke="var(--studio-ink)" strokeWidth="2" markerEnd="url(#arrow-ink)" />
          <text x="572" y="348" textAnchor="end" fontSize="12" fontWeight="600" fill="var(--studio-ink-muted)">单目相对逆深度 D_mono</text>
          <text x="146" y="102" fontSize="12" fontWeight="600" fill="var(--studio-ink-muted)">COLMAP 稀疏真值 1/Z_sfm</text>
          <line x1="160" y1={296 + tilt} x2="545" y2={126 - tilt} stroke="#DC5B3E" strokeWidth="3.2" />
          {[
            [190, 286], [235, 258], [275, 246], [315, 224], [362, 212],
            [408, 184], [452, 168], [495, 146], [525, 138],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="6" fill="#0D9488" stroke="var(--studio-surface)" strokeWidth="1.5" />
          ))}
          <CalloutTag ax={390} ay={196} tx={470} ty={275} text="最小二乘拟合: D_hat = a·D_mono + b" tone="vermilion" width={250} />
        </g>
      )}

      {/* Step 4: Foundation Model (DUSt3R / VGGT) vs Classic SfM */}
      {w4 > 0.01 && (
        <g opacity={w4}>
          <rect x="60" y="96" width="256" height="252" rx="12" fill="var(--studio-surface)" stroke="var(--studio-ink)" strokeWidth="1.8" />
          <text x="188" y="126" textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--studio-ink)">经典几何管线 (COLMAP)</text>
          {['1. 提取 SIFT 特征', '2. 描述子匹配 + RANSAC', '3. 增量 PnP + 全局 BA', '4. 输出稀疏点云 + 位姿'].map((t, i) => (
            <g key={t}>
              <rect
                x="88"
                y={148 + i * 44}
                width="200"
                height="32"
                rx="6"
                fill={activeStep === i ? '#2563EB' : 'var(--studio-surface-muted)'}
                stroke={activeStep === i ? '#2563EB' : 'var(--studio-ink)'}
                strokeWidth="1.4"
              />
              <text x="188" y={168 + i * 44} textAnchor="middle" fontSize="11.5" fontWeight="600" fill={activeStep === i ? '#FFF' : 'var(--studio-ink)'}>
                {t}
              </text>
            </g>
          ))}
          <rect x="394" y="96" width="266" height="252" rx="12" fill="var(--studio-surface)" stroke="#DC5B3E" strokeWidth="2.2" />
          <text x="527" y="126" textAnchor="middle" fontSize="13" fontWeight="700" fill="#DC5B3E">端到端几何大模型 (VGGT / DUSt3R)</text>
          <rect x="424" y="152" width="206" height="44" rx="8" fill="#1B1F24" />
          <text x="527" y="178" textAnchor="middle" fill="#FFF" fontSize="12" fontWeight="700">输入多视角 RGB 图像组</text>
          <line x1="527" y1="198" x2="527" y2="238" stroke="#DC5B3E" strokeWidth="2.8" className="anim-flow" markerEnd="url(#arrow-vermilion)" />
          <rect x="424" y="244" width="206" height="78" rx="8" fill="url(#hatch-vermilion)" stroke="#DC5B3E" strokeWidth="1.8" />
          <rect x="436" y="255" width="182" height="56" rx="5" fill="var(--studio-surface)" />
          <text x="527" y="279" textAnchor="middle" fontSize="12" fontWeight="700" fill="#DC5B3E">单次前向推理秒出：</text>
          <text x="527" y="299" textAnchor="middle" fontSize="11" fill="var(--studio-ink)">相机位姿 + 稠密 Pointmap</text>
        </g>
      )}
    </g>
  );
};
