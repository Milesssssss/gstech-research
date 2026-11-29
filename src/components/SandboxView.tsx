import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  Play,
  Pause,
  Move3d,
} from 'lucide-react';
import type { SandboxParams, SensorModeId } from '../types/curriculum';
import {
  buildTrainingTrajectory,
  evaluateSandboxParams,
  SENSOR_MODE_META,
} from '../utils/gsMath';
import {
  generateArchitecturalScene3D,
  interpCloudPoints,
  projectAndSortGaussians3D,
  projectPoint3D,
  type SceneGaussian3D,
} from '../utils/scene3d';
import { StudioSvgDefs } from './visuals/SvgPrimitives';

const DEFAULT_PARAMS: SandboxParams = {
  sensorMode: 'rgb-only',
  iteration: 15000,
  densifyGradThreshold: 0.0002,
  percentDense: 0.01,
  shDegree: 3,
  lambdaDssim: 0.2,
  opacityResetInterval: 3000,
  depthWeight: 0.1,
};

const CLOUD_SFM = generateArchitecturalScene3D('sfm');
const CLOUD_LIDAR = generateArchitecturalScene3D('lidar');
const CLOUD_TRAINED = generateArchitecturalScene3D('trained');

export const SandboxView: React.FC = () => {
  const [params, setParams] = useState<SandboxParams>(DEFAULT_PARAMS);
  const [isEvolving, setIsEvolving] = useState<boolean>(false);
  const [orbit, setOrbit] = useState<{ yaw: number; pitch: number }>({ yaw: 0.58, pitch: 0.34 });
  const [autoSpinYaw, setAutoSpinYaw] = useState<number>(0);

  const dragRef = useRef<{ active: boolean; startX: number; startY: number; baseYaw: number; basePitch: number }>({
    active: false,
    startX: 0,
    startY: 0,
    baseYaw: 0.58,
    basePitch: 0.34,
  });
  const evolvingRef = useRef<boolean>(isEvolving);
  evolvingRef.current = isEvolving;

  // Smooth ~25fps animation loop for gentle 3D turntable rotation & live 0 -> 30K training evolution playback
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let accum = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.08, (now - lastTs) / 1000);
      lastTs = now;
      accum += dt;
      if (accum >= 0.04) {
        const delta = accum;
        accum = 0;
        if (!dragRef.current.active) {
          setAutoSpinYaw((y) => (y + delta * 0.38) % (Math.PI * 2));
        }
        if (evolvingRef.current) {
          setParams((prev) => {
            const nextIter = prev.iteration + 350;
            if (nextIter >= 30000) {
              evolvingRef.current = false;
              setIsEvolving(false);
              return { ...prev, iteration: 30000 };
            }
            return { ...prev, iteration: nextIter };
          });
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const metrics = useMemo(() => evaluateSandboxParams(params), [params]);
  const trajectory = useMemo(() => buildTrainingTrajectory(params), [params]);

  const update = <K extends keyof SandboxParams>(key: K, val: SandboxParams[K]) => {
    setParams((prev) => ({ ...prev, [key]: val }));
  };

  const toggleEvolve = () => {
    if (!isEvolving && params.iteration >= 29500) {
      setParams((prev) => ({ ...prev, iteration: 0 }));
    }
    setIsEvolving((e) => !e);
  };

  // Detect if current iteration is right after an Opacity Reset pulse (within 400 iters of reset interval during ADC window)
  const inResetFlash =
    params.iteration >= 2800 &&
    params.iteration <= 15200 &&
    params.iteration % params.opacityResetInterval < 450;

  // Build true 3D Gaussians morphing from initial sparse/lidar cloud -> dense converged architectural 3DGS + floaters
  const projectedScene = useMemo(() => {
    const startCloud =
      params.sensorMode === 'lidar-imu' || params.sensorMode === 'rtk-fusion'
        ? CLOUD_LIDAR
        : CLOUD_SFM;

    const trainProgress = Math.min(1, params.iteration / 22000);
    const morphed = interpCloudPoints(startCloud, CLOUD_TRAINED, trainProgress);
    const sharpness = Math.max(0.22, Math.min(1, (metrics.psnrDb - 16) / 17));
    const sizeScale = (1.55 - sharpness * 0.72) * (0.72 + (params.percentDense / 0.01) * 0.3);

    const activeCount = Math.min(
      morphed.length,
      Math.max(24, Math.round(morphed.length * (0.28 + 0.72 * Math.min(1, metrics.gaussianCount / 750_000))))
    );

    const combined: SceneGaussian3D[] = morphed.slice(0, activeCount).map((g) => ({
      ...g,
      rx: Math.max(3.6, g.rx * sizeScale),
      ry: Math.max(2.8, g.ry * sizeScale * 0.72),
      opacity: inResetFlash ? 0.24 : Math.min(0.92, 0.36 + sharpness * 0.54),
    }));

    // Add 3D aerial floaters orbiting outside the building when floater risk is elevated
    const floaterCount =
      metrics.floaterRisk === '高' ? 16 : metrics.floaterRisk === '中' ? 7 : 1;
    for (let f = 0; f < floaterCount; f++) {
      const a = (f / Math.max(1, floaterCount)) * Math.PI * 2 + 0.4;
      const rad = 1.15 + (f % 3) * 0.28;
      combined.push({
        id: `flt-${f}`,
        pos: {
          x: Math.cos(a) * rad,
          y: -0.4 + ((f * 0.37) % 1.4),
          z: Math.sin(a) * rad,
        },
        rx: 13 + (f % 3) * 4,
        ry: 9 + (f % 2) * 4,
        color: '#C67D1A',
        opacity: inResetFlash ? 0.14 : 0.42,
        layer: 'floater',
      });
    }

    return projectAndSortGaussians3D(
      combined,
      orbit.yaw + autoSpinYaw,
      orbit.pitch,
      260,
      174,
      450,
      5.0
    );
  }, [
    params.sensorMode,
    params.iteration,
    params.percentDense,
    metrics.gaussianCount,
    metrics.psnrDb,
    metrics.floaterRisk,
    inResetFlash,
    orbit.yaw,
    orbit.pitch,
    autoSpinYaw,
  ]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      baseYaw: orbit.yaw,
      basePitch: orbit.pitch,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setOrbit({
      yaw: dragRef.current.baseYaw + dx * 0.012,
      pitch: Math.max(-0.85, Math.min(0.95, dragRef.current.basePitch + dy * 0.009)),
    });
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  // PSNR SVG Polyline path
  const psnrPolyline = trajectory
    .map((pt) => {
      const x = 44 + (pt.iter / 30000) * 320;
      const y = 138 - ((pt.psnr - 14) / 22) * 114;
      return `${x.toFixed(1)},${Math.max(18, Math.min(140, y)).toFixed(1)}`;
    })
    .join(' ');

  const currentIterX = 44 + (params.iteration / 30000) * 320;
  const currentPsnrY = Math.max(18, Math.min(140, 138 - ((metrics.psnrDb - 14) / 22) * 114));

  return (
    <main className="flex-1 overflow-y-auto workbench-scroll p-4 lg:p-6">
      <div className="max-w-[1380px] mx-auto space-y-5">
        {/* Page Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[var(--studio-ink)]">
              3DGS 多传感器与训练参数沙盒
            </h1>
            <p className="text-sm text-[var(--studio-ink-muted)] mt-1">
              自由切换前端采集方案并调节核心超参数，支持 3D 拖拽旋转与 0→30K 训练演化回放，实时观察高斯基元、显存峰值与 PSNR 收敛。
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setIsEvolving(false);
              setParams(DEFAULT_PARAMS);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface)] text-xs font-semibold text-[var(--studio-ink)] hover:bg-[var(--studio-surface-muted)] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>恢复官方默认参数</span>
          </button>
        </div>

        {/* Sensor Preset Segmented Control */}
        <div className="rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] p-4">
          <div className="text-xs font-bold text-[var(--studio-ink-muted)] mb-2.5">
            第一步：选择前端数据采集与位姿输入组合
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {(Object.keys(SENSOR_MODE_META) as SensorModeId[]).map((modeId) => {
              const meta = SENSOR_MODE_META[modeId];
              const isSelected = params.sensorMode === modeId;
              return (
                <button
                  key={modeId}
                  type="button"
                  onClick={() => update('sensorMode', modeId)}
                  aria-pressed={isSelected}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#DC5B3E] bg-[var(--studio-accent-soft)]/70'
                      : 'border-[var(--studio-border)] bg-[var(--studio-bg)] hover:border-[var(--studio-ink-muted)]/40'
                  }`}
                >
                  <div className="text-xs font-bold text-[var(--studio-ink)]">{meta.shortLabel}</div>
                  <div className="text-[11px] text-[var(--studio-ink-muted)] mt-1">
                    初始点云 {(meta.initPoints / 1000).toFixed(0)}K · {meta.scaleKnown ? '真实米制尺度' : '相对尺度'}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Main 2-Column Interactive Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left 7 cols: Live 3D Splatting Canvas + KPI Strip + PSNR Curve */}
          <div className="lg:col-span-7 space-y-4">
            {/* Live KPI Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] p-3.5">
                <div className="text-[11px] text-[var(--studio-ink-muted)]">预估画质 PSNR</div>
                <div
                  data-testid="sandbox-psnr"
                  className="font-mono text-xl font-bold text-[#DC5B3E] dark:text-[#EB7154] mt-1 tabular-nums"
                >
                  {metrics.psnrDb.toFixed(2)} dB
                </div>
                <div className="text-[11px] text-[var(--studio-ink-muted)] font-mono tabular-nums">
                  SSIM {metrics.ssimScore}
                </div>
              </div>

              <div className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] p-3.5">
                <div className="text-[11px] text-[var(--studio-ink-muted)]">活跃高斯总数</div>
                <div
                  data-testid="sandbox-gaussians"
                  className="font-mono text-xl font-bold text-[var(--studio-ink)] mt-1 tabular-nums"
                >
                  {(metrics.gaussianCount / 1000).toFixed(0)}K
                </div>
                <div className="text-[11px] text-[var(--studio-ink-muted)] font-mono tabular-nums">
                  显存 ≈ {metrics.vramGb} GB
                </div>
              </div>

              <div className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] p-3.5">
                <div className="text-[11px] text-[var(--studio-ink-muted)]">几何表面贴合度</div>
                <div className="font-mono text-xl font-bold text-[#0D9488] mt-1 tabular-nums">
                  {metrics.geometryAccuracy}%
                </div>
                <div className="text-[11px] text-[var(--studio-ink-muted)]">
                  {metrics.scaleMetricKnown ? '绝对尺度锁定' : '需标尺校准'}
                </div>
              </div>

              <div className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] p-3.5">
                <div className="text-[11px] text-[var(--studio-ink-muted)]">漂浮物风险</div>
                <div
                  className={`font-mono text-xl font-bold mt-1 ${
                    metrics.floaterRisk === '高'
                      ? 'text-[#DC5B3E]'
                      : metrics.floaterRisk === '中'
                        ? 'text-[#C67D1A]'
                        : 'text-[#0D9488]'
                  }`}
                >
                  {metrics.floaterRisk}风险
                </div>
                <div className="text-[11px] text-[var(--studio-ink-muted)] font-mono tabular-nums">
                  LR {metrics.positionLr.toExponential(1)}
                </div>
              </div>
            </div>

            {/* Live Interactive 3D Drag-to-Orbit 3DGS Splat Viewport */}
            <div className="rounded-2xl border border-[var(--studio-border)] iso-stage-bg p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-2">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[var(--studio-ink)]">
                    3D 实时高斯演化视图 · {inResetFlash ? 'Opacity Reset 洗牌中!' : metrics.activePhase}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleEvolve}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#DC5B3E] text-white text-[11px] font-semibold hover:bg-[#C24A2E] transition-colors cursor-pointer"
                  >
                    {isEvolving ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                    <span>{isEvolving ? '暂停演化' : '播放训练演化 (0→30K)'}</span>
                  </button>
                  <span className="font-mono text-[var(--studio-ink-muted)] tabular-nums">
                    Iter {params.iteration.toLocaleString()} / 30,000
                  </span>
                </div>
              </div>

              <div
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className="relative cursor-grab active:cursor-grabbing touch-none"
              >
                <div className="absolute top-1 left-1 z-10 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--studio-surface)]/85 border border-[var(--studio-border)] text-[10.5px] text-[var(--studio-ink-muted)] pointer-events-none">
                  <Move3d className="w-3 h-3 text-[#DC5B3E]" />
                  <span>拖拽旋转 3D 高斯场景</span>
                </div>

                <svg
                  viewBox="0 0 520 320"
                  role="img"
                  aria-label="3DGS 可拖拽旋转高斯基元演化画布"
                  className="w-full h-[290px] select-none"
                >
                  <StudioSvgDefs />
                  {/* Projected 3D Ground Plane Reference Grid */}
                  {[-1.2, -0.6, 0, 0.6, 1.2].map((v) => {
                    const yawTotal = orbit.yaw + autoSpinYaw;
                    const p1 = projectPoint3D({ x: -1.2, y: -0.78, z: v }, yawTotal, orbit.pitch, 260, 174, 450, 5.0);
                    const p2 = projectPoint3D({ x: 1.2, y: -0.78, z: v }, yawTotal, orbit.pitch, 260, 174, 450, 5.0);
                    const q1 = projectPoint3D({ x: v, y: -0.78, z: -1.2 }, yawTotal, orbit.pitch, 260, 174, 450, 5.0);
                    const q2 = projectPoint3D({ x: v, y: -0.78, z: 1.2 }, yawTotal, orbit.pitch, 260, 174, 450, 5.0);
                    return (
                      <g key={v} stroke="var(--studio-ink)" strokeOpacity="0.14" strokeWidth="1">
                        <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} />
                        <line x1={q1.x} y1={q1.y} x2={q2.x} y2={q2.y} />
                      </g>
                    );
                  })}
                  {/* Depth-sorted 3D Gaussians back-to-front */}
                  {projectedScene.map((g) => {
                    const sc = g.scale / 76;
                    const rx = Math.max(4, Math.min(22, g.rx * sc));
                    const ry = Math.max(3, Math.min(16, g.ry * sc));
                    const isFloater = g.layer === 'floater';
                    return (
                      <ellipse
                        key={g.id}
                        cx={g.x}
                        cy={g.y}
                        rx={rx}
                        ry={ry}
                        fill={g.color}
                        fillOpacity={g.opacity}
                        stroke={isFloater ? '#C67D1A' : 'var(--studio-surface)'}
                        strokeOpacity={isFloater ? 0.85 : 0.4}
                        strokeWidth={isFloater ? 1.2 : 0.7}
                        strokeDasharray={isFloater ? '3 2' : undefined}
                      />
                    );
                  })}

                  {/* Legend inside viewport */}
                  <g transform="translate(14, 290)">
                    <circle cx="6" cy="6" r="5" fill="#DC5B3E" />
                    <text x="16" y="10" fontSize="11" fill="var(--studio-ink-muted)">表面贴合 3D 高斯</text>
                    <circle cx="126" cy="6" r="5" fill="#C67D1A" fillOpacity="0.6" stroke="#C67D1A" />
                    <text x="136" y="10" fontSize="11" fill="var(--studio-ink-muted)">空中漂浮物 Floaters</text>
                  </g>
                </svg>
              </div>
            </div>

            {/* PSNR Trajectory Chart */}
            <div className="rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] p-4">
              <div className="flex items-center justify-between text-xs mb-2">
                <h2 className="font-bold text-[var(--studio-ink)]">0 → 30K 步 PSNR 收敛轨迹预测</h2>
                <span className="font-mono text-[var(--studio-ink-muted)]">单位：dB</span>
              </div>
              <svg viewBox="0 0 400 165" className="w-full h-[155px]">
                <line x1="44" y1="140" x2="368" y2="140" stroke="var(--studio-border)" strokeWidth="1.5" />
                <line x1="44" y1="18" x2="44" y2="140" stroke="var(--studio-border)" strokeWidth="1.5" />
                <rect x={44 + (500 / 30000) * 320} y="18" width={(14500 / 30000) * 320} height="122" fill="#DC5B3E" fillOpacity="0.06" />
                <polyline points={psnrPolyline} fill="none" stroke="#DC5B3E" strokeWidth="2.6" />
                <line x1={currentIterX} y1="18" x2={currentIterX} y2="140" stroke="var(--studio-ink)" strokeWidth="1.5" strokeDasharray="4 3" />
                <circle cx={currentIterX} cy={currentPsnrY} r="5" fill="#DC5B3E" stroke="#FFF" strokeWidth="1.6" />
                <text x="44" y="156" fontSize="10" fill="var(--studio-ink-muted)" className="font-mono">0</text>
                <text x="204" y="156" textAnchor="middle" fontSize="10" fill="var(--studio-ink-muted)" className="font-mono">15K (ADC停止)</text>
                <text x="364" y="156" textAnchor="end" fontSize="10" fill="var(--studio-ink-muted)" className="font-mono">30K</text>
                <text x="38" y="26" textAnchor="end" fontSize="10" fill="var(--studio-ink-muted)" className="font-mono">36</text>
                <text x="38" y="140" textAnchor="end" fontSize="10" fill="var(--studio-ink-muted)" className="font-mono">14</text>
              </svg>
            </div>
          </div>

          {/* Right 5 cols: Interactive Hyperparameter Sliders + Diagnostics */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] p-5 space-y-4">
              <h2 className="font-display text-sm font-bold text-[var(--studio-ink)]">
                第二步：调节 3DGS 训练超参数
              </h2>

              {/* Iteration Scrubber */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label htmlFor="sb-iter" className="font-semibold text-[var(--studio-ink)]">
                    训练迭代步数 (iteration)
                  </label>
                  <span className="font-mono font-bold text-[#DC5B3E] tabular-nums">
                    {params.iteration.toLocaleString()} 步
                  </span>
                </div>
                <input
                  id="sb-iter"
                  type="range"
                  min={0}
                  max={30000}
                  step={500}
                  value={params.iteration}
                  onChange={(e) => {
                    setIsEvolving(false);
                    update('iteration', Number(e.target.value));
                  }}
                  className="w-full accent-[#DC5B3E] cursor-pointer"
                />
              </div>

              {/* densify_grad_threshold */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label htmlFor="sb-grad" className="font-semibold text-[var(--studio-ink)]">
                    致密化梯度阈值 (densify_grad_threshold)
                  </label>
                  <span className="font-mono font-bold text-[var(--studio-ink)] tabular-nums">
                    {params.densifyGradThreshold.toFixed(5)}
                  </span>
                </div>
                <input
                  id="sb-grad"
                  type="range"
                  min={0.00006}
                  max={0.0006}
                  step={0.00002}
                  value={params.densifyGradThreshold}
                  onChange={(e) => update('densifyGradThreshold', Number(e.target.value))}
                  className="w-full accent-[#DC5B3E] cursor-pointer"
                />
                <p className="text-[11px] text-[var(--studio-ink-muted)] mt-0.5">
                  越低 → 分裂克隆越激进、细节更锐但显存暴涨
                </p>
              </div>

              {/* percent_dense */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label htmlFor="sb-pd" className="font-semibold text-[var(--studio-ink)]">
                    分裂/克隆尺度分界比 (percent_dense)
                  </label>
                  <span className="font-mono font-bold text-[var(--studio-ink)] tabular-nums">
                    {(params.percentDense * 100).toFixed(1)}%
                  </span>
                </div>
                <input
                  id="sb-pd"
                  type="range"
                  min={0.002}
                  max={0.025}
                  step={0.001}
                  value={params.percentDense}
                  onChange={(e) => update('percentDense', Number(e.target.value))}
                  className="w-full accent-[#DC5B3E] cursor-pointer"
                />
              </div>

              {/* sh_degree */}
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="font-semibold text-[var(--studio-ink)]">
                    球谐函数最高阶数 (sh_degree)
                  </span>
                  <span className="font-mono font-bold text-[var(--studio-ink)] tabular-nums">
                    {params.shDegree} 阶 ({(params.shDegree + 1) ** 2 * 3} 维)
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[0, 1, 2, 3].map((deg) => (
                    <button
                      key={deg}
                      type="button"
                      onClick={() => update('shDegree', deg)}
                      className={`py-1.5 rounded-lg text-xs font-mono font-semibold border cursor-pointer transition-colors ${
                        params.shDegree === deg
                          ? 'bg-[#DC5B3E] text-white border-[#DC5B3E]'
                          : 'bg-[var(--studio-bg)] text-[var(--studio-ink-muted)] border-[var(--studio-border)] hover:text-[var(--studio-ink)]'
                      }`}
                    >
                      SH {deg}
                    </button>
                  ))}
                </div>
              </div>

              {/* lambda_dssim */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label htmlFor="sb-dssim" className="font-semibold text-[var(--studio-ink)]">
                    结构相似性权重 (lambda_dssim)
                  </label>
                  <span className="font-mono font-bold text-[var(--studio-ink)] tabular-nums">
                    {params.lambdaDssim.toFixed(2)}
                  </span>
                </div>
                <input
                  id="sb-dssim"
                  type="range"
                  min={0}
                  max={0.5}
                  step={0.05}
                  value={params.lambdaDssim}
                  onChange={(e) => update('lambdaDssim', Number(e.target.value))}
                  className="w-full accent-[#DC5B3E] cursor-pointer"
                />
              </div>

              {/* opacity_reset_interval */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label htmlFor="sb-reset" className="font-semibold text-[var(--studio-ink)]">
                    不透明度重置周期 (opacity_reset_interval)
                  </label>
                  <span className="font-mono font-bold text-[var(--studio-ink)] tabular-nums">
                    每 {params.opacityResetInterval} 步
                  </span>
                </div>
                <input
                  id="sb-reset"
                  type="range"
                  min={1500}
                  max={6000}
                  step={500}
                  value={params.opacityResetInterval}
                  onChange={(e) => update('opacityResetInterval', Number(e.target.value))}
                  className="w-full accent-[#DC5B3E] cursor-pointer"
                />
              </div>

              {/* depth_weight */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label htmlFor="sb-depth" className="font-semibold text-[var(--studio-ink)]">
                    深度监督权重 (depth_loss_weight)
                  </label>
                  <span className="font-mono font-bold text-[var(--studio-ink)] tabular-nums">
                    {params.depthWeight.toFixed(2)}
                  </span>
                </div>
                <input
                  id="sb-depth"
                  type="range"
                  min={0}
                  max={0.8}
                  step={0.05}
                  value={params.depthWeight}
                  onChange={(e) => update('depthWeight', Number(e.target.value))}
                  className="w-full accent-[#DC5B3E] cursor-pointer"
                />
              </div>
            </div>

            {/* Automated Engineering Diagnostics Box */}
            <div className="rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] p-4">
              <h3 className="text-xs font-bold text-[var(--studio-ink)] mb-2.5">
                实时工程诊断建议
              </h3>
              {metrics.warnings.length === 0 ? (
                <div className="flex items-start gap-2 text-xs text-[#0D9488]">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>当前配置均衡健康：显存安全、收敛稳定、漂浮物控制良好。</span>
                </div>
              ) : (
                <ul className="space-y-2">
                  {metrics.warnings.map((w, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-xs text-[#B84329] dark:text-[#F49A83]">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{w}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};
