import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, Move3d } from 'lucide-react';
import type { Lesson, LessonStep } from '../types/curriculum';
import { StudioSvgDefs } from './visuals/SvgPrimitives';
import {
  Fisheye360Visual,
  ImuRtkVisual,
  LidarDepthVisual,
  RgbPinholeVisual,
} from './visuals/AcquisitionVisuals';
import { CameraCalibVisual } from './visuals/CameraCalibVisual';
import {
  CoordPosesVisual,
  InitDepthVisual,
  SfmPoseVisual,
} from './visuals/PretrainVisuals';
import {
  GaussianAnatomyVisual,
  RasterizationVisual,
} from './visuals/RasterVisuals';
import {
  AdcDensifyVisual,
  DepthRegVisual,
  HyperparamVisual,
  TrainingLoopVisual,
} from './visuals/TrainingVisuals';

interface StageCanvasProps {
  lesson: Lesson;
  step: LessonStep;
  stepIndex: number;
}

export const StageCanvas: React.FC<StageCanvasProps> = ({ lesson, step, stepIndex }) => {
  const control = step.interactiveControl;
  const [controlValue, setControlValue] = useState<number>(control?.defaultValue ?? 0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [animTime, setAnimTime] = useState<number>(0);
  const [smoothStep, setSmoothStep] = useState<number>(stepIndex);

  const smoothStepRef = useRef<number>(stepIndex);
  const targetStepRef = useRef<number>(stepIndex);
  const prevLessonIdRef = useRef<string>(lesson.id);
  const isPlayingRef = useRef<boolean>(isPlaying);
  isPlayingRef.current = isPlaying;

  // Interactive drag-to-orbit camera angles (radians) for rotatable 3D visualizers
  const [orbit, setOrbit] = useState<{ yaw: number; pitch: number }>({ yaw: 0.45, pitch: 0.34 });
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; baseYaw: number; basePitch: number }>({
    active: false,
    startX: 0,
    startY: 0,
    baseYaw: 0.45,
    basePitch: 0.34,
  });

  // Sync slider default whenever step changes; snap smoothStep ONLY when switching lessons
  useEffect(() => {
    setControlValue(step.interactiveControl?.defaultValue ?? 0);
  }, [step.id, step.interactiveControl?.defaultValue]);

  useEffect(() => {
    targetStepRef.current = stepIndex;
    if (prevLessonIdRef.current !== lesson.id) {
      prevLessonIdRef.current = lesson.id;
      smoothStepRef.current = stepIndex;
      setSmoothStep(stepIndex);
    }
  }, [lesson.id, stepIndex]);

  // Smooth ~30fps requestAnimationFrame clock for continuous motion + step-to-step choreography morphing
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let accum = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.08, (now - lastTs) / 1000);
      lastTs = now;
      accum += dt;

      if (accum >= 0.032) {
        const delta = accum;
        accum = 0;

        if (isPlayingRef.current) {
          setAnimTime((t) => (t + delta) % 10000);
        }

        const diff = targetStepRef.current - smoothStepRef.current;
        if (Math.abs(diff) > 0.0015) {
          const next = smoothStepRef.current + diff * (1 - Math.exp(-delta * 5.6));
          smoothStepRef.current = Math.abs(targetStepRef.current - next) < 0.002 ? targetStepRef.current : next;
          setSmoothStep(smoothStepRef.current);
        }
      }
      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const supportsOrbit =
    (lesson.id === 'init-depth' && (stepIndex === 1 || stepIndex === 2)) ||
    (lesson.id === 'gaussian-anatomy' && (stepIndex === 0 || stepIndex === 1 || stepIndex === 2 || stepIndex === 4)) ||
    (lesson.id === 'coord-poses' && (stepIndex === 0 || stepIndex === 1)) ||
    (lesson.id === 'rgb-pinhole' && stepIndex === 1) ||
    (lesson.id === 'rasterization' && stepIndex === 0);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!supportsOrbit) return;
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
      pitch: Math.max(-0.9, Math.min(1.0, dragRef.current.basePitch + dy * 0.009)),
    });
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const renderVisual = () => {
    const props = {
      stepIndex,
      smoothStep,
      controlValue,
      time: animTime,
      orbitYaw: orbit.yaw,
      orbitPitch: orbit.pitch,
    };
    switch (lesson.id) {
      case 'rgb-pinhole':
        return <RgbPinholeVisual {...props} />;
      case 'fisheye-360':
        return <Fisheye360Visual {...props} />;
      case 'lidar-depth':
        return <LidarDepthVisual {...props} />;
      case 'imu-rtk':
        return <ImuRtkVisual {...props} />;
      case 'camera-calib':
        return <CameraCalibVisual {...props} />;
      case 'sfm-pose':
        return <SfmPoseVisual {...props} />;
      case 'coord-poses':
        return <CoordPosesVisual {...props} />;
      case 'init-depth':
        return <InitDepthVisual {...props} />;
      case 'gaussian-anatomy':
        return <GaussianAnatomyVisual {...props} />;
      case 'rasterization':
        return <RasterizationVisual {...props} />;
      case 'training-loop':
        return <TrainingLoopVisual {...props} />;
      case 'adc-densify':
        return <AdcDensifyVisual {...props} />;
      case 'depth-reg':
        return <DepthRegVisual {...props} />;
      case 'lr-schedule':
      case 'adc-params':
      case 'diagnostics':
        return <HyperparamVisual {...props} lessonId={lesson.id} />;
    }
  };

  return (
    <section
      aria-label={`可视化图解：${step.title}`}
      data-testid="visual-stage"
      className="relative flex-1 min-h-[250px] sm:min-h-[340px] lg:min-h-[420px] rounded-2xl border border-[var(--studio-border)] iso-stage-bg flex flex-col overflow-hidden"
    >
      {/* Top toolbar inside stage: Orbit hint + Play/Pause */}
      <div className="absolute top-3 left-3 right-3 z-10 flex items-center justify-between pointer-events-none">
        <div>
          {supportsOrbit && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface)]/90 text-[11px] font-medium text-[var(--studio-ink-muted)] pointer-events-auto">
              <Move3d className="w-3.5 h-3.5 text-[#DC5B3E]" />
              <span>拖拽画布旋转 3D 视角</span>
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setIsPlaying((p) => !p)}
          aria-label={isPlaying ? '暂停动态示意' : '播放动态示意'}
          className="pointer-events-auto inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface)]/92 text-xs font-medium text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer"
        >
          {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          <span>{isPlaying ? '动态运行' : '已暂停'}</span>
        </button>
      </div>

      {/* Main SVG Isometric & Live 3D Stage */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`flex-1 flex items-center justify-center p-3 sm:p-4 ${
          supportsOrbit ? 'cursor-grab active:cursor-grabbing touch-none' : ''
        }`}
      >
        <svg
          viewBox="0 0 720 420"
          role="img"
          aria-label={`${lesson.title} — ${step.title}`}
          className="w-full h-full max-h-[470px] select-none"
        >
          <StudioSvgDefs />
          {renderVisual()}
        </svg>
      </div>

      {/* Interactive Parameter Control Bar */}
      {control && (
        <div className="px-4 py-3 border-t border-[var(--studio-border)] bg-[var(--studio-surface)]/95 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <label
              htmlFor={`stage-ctrl-${control.id}`}
              className="text-xs font-semibold text-[var(--studio-ink)] whitespace-nowrap"
            >
              {control.label}
            </label>
            <span className="font-mono text-xs font-bold text-[#DC5B3E] dark:text-[#EB7154] tabular-nums">
              {controlValue}
              {control.unit ? ` ${control.unit}` : ''}
            </span>
          </div>

          <div className="flex items-center gap-3 flex-1 max-w-sm">
            <input
              id={`stage-ctrl-${control.id}`}
              type="range"
              min={control.min}
              max={control.max}
              step={control.step}
              value={controlValue}
              onChange={(e) => setControlValue(Number(e.target.value))}
              className="w-full accent-[#DC5B3E] cursor-pointer"
            />
            <button
              type="button"
              onClick={() => setControlValue(control.defaultValue)}
              aria-label="重置交互参数"
              className="p-1.5 rounded-md border border-[var(--studio-border)] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-muted)] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
