export type AppTab = 'learn' | 'sandbox' | 'cheatsheet';

export type LessonVisualId =
  | 'rgb-pinhole'
  | 'fisheye-360'
  | 'lidar-depth'
  | 'imu-rtk'
  | 'camera-calib'
  | 'sfm-pose'
  | 'coord-poses'
  | 'init-depth'
  | 'gaussian-anatomy'
  | 'rasterization'
  | 'training-loop'
  | 'adc-densify'
  | 'depth-reg'
  | 'lr-schedule'
  | 'adc-params'
  | 'diagnostics';

export interface CodeLine {
  lineNumber: number;
  text: string;
  highlight?: boolean;
  comment?: string;
}

export interface StateMetric {
  label: string;
  sublabel?: string;
  value: string;
  accent?: 'default' | 'vermilion' | 'cobalt' | 'teal' | 'amber';
}

export interface StepControlSpec {
  id: string;
  label: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  unit: string;
}

export interface LessonStep {
  id: string;
  shortTitle: string;
  title: string;
  categoryLabel: string;
  paragraphs: string[];
  noticeTitle: string;
  noticeText: string;
  codeTitle: string;
  codeLines: CodeLine[];
  metricsTitle: string;
  metricsFooter?: string;
  metrics: StateMetric[];
  interactiveControl?: StepControlSpec;
}

export interface Lesson {
  id: LessonVisualId;
  moduleId: string;
  lessonNumberInModule: number;
  title: string;
  englishSubtitle: string;
  summary: string;
  steps: LessonStep[];
}

export interface CurriculumModule {
  id: string;
  indexLabel: string;
  title: string;
  englishTitle: string;
  lessons: Lesson[];
}

export type SensorModeId = 'rgb-only' | 'fisheye-rig' | 'lidar-imu' | 'rtk-fusion';

export interface SandboxParams {
  sensorMode: SensorModeId;
  iteration: number;
  densifyGradThreshold: number; // default 0.0002 (range 0.00005 - 0.0008)
  percentDense: number;         // default 0.01 (range 0.002 - 0.03)
  shDegree: number;             // 0, 1, 2, 3
  lambdaDssim: number;          // default 0.2 (range 0.0 - 0.5)
  opacityResetInterval: number; // default 3000 (1000 - 6000)
  depthWeight: number;          // 0.0 - 1.0
}

export interface SandboxMetrics {
  gaussianCount: number;
  psnrDb: number;
  ssimScore: number;
  vramGb: number;
  floaterRisk: '低' | '中' | '高';
  geometryAccuracy: number; // 0 - 100
  scaleMetricKnown: boolean;
  activePhase: string;
  positionLr: number;
  warnings: string[];
}

export interface CheatsheetCategory {
  id: 'sensors' | 'pretrain' | 'hyperparams' | 'diagnostics';
  label: string;
  description: string;
}

export interface CheatsheetEntry {
  id: string;
  category: CheatsheetCategory['id'];
  name: string;
  codeKey: string;
  defaultOrSpec: string;
  role: string;
  pitfall: string;
  relatedLessonId: LessonVisualId;
}
