import type {
  CurriculumModule,
  Lesson,
  LessonVisualId,
  SandboxMetrics,
  SandboxParams,
  SensorModeId,
} from '../types/curriculum';

export interface Point2D {
  x: number;
  y: number;
}

export interface Point3D {
  x: number;
  y: number;
  z: number;
}

/**
 * Brown-Conrady radial & tangential lens distortion model.
 * Maps normalized pinhole coordinates (x, y) to distorted image coordinates.
 */
export function applyBrownConradyDistortion(
  x: number,
  y: number,
  k1: number,
  k2: number = 0,
  p1: number = 0,
  p2: number = 0
): Point2D {
  const r2 = x * x + y * y;
  const r4 = r2 * r2;
  const radial = 1 + k1 * r2 + k2 * r4;
  const xd = x * radial + 2 * p1 * x * y + p2 * (r2 + 2 * x * x);
  const yd = y * radial + p1 * (r2 + 2 * y * y) + 2 * p2 * x * y;
  return { x: xd, y: yd };
}

/**
 * Kannala-Brandt equidistant fisheye projection for angle theta from optical axis.
 */
export function applyKannalaBrandtFisheye(
  theta: number,
  k1: number,
  k2: number = 0
): number {
  const t2 = theta * theta;
  const t3 = t2 * theta;
  const t5 = t3 * t2;
  return theta + k1 * t3 + k2 * t5;
}

export interface CameraIntrinsicsSpec {
  fx: number;
  fy: number;
  cx: number;
  cy: number;
  fovXDeg: number;
  fovYDeg: number;
  sensorWidthMm: number;
  sensorHeightMm: number;
}

/**
 * Derives ideal pinhole intrinsic matrix K parameters from physical hardware specs
 * (lens focal length in mm, CMOS pixel pitch in micrometers, and image resolution).
 */
export function computePinholeIntrinsics(
  focalMm: number,
  pixelPitchUm: number,
  widthPx: number = 1920,
  heightPx: number = 1080,
  cxOffsetPx: number = 0,
  cyOffsetPx: number = 0
): CameraIntrinsicsSpec {
  const pitchMm = Math.max(0.0005, pixelPitchUm / 1000);
  const fx = focalMm / pitchMm;
  const fy = fx;
  const cx = widthPx / 2 + cxOffsetPx;
  const cy = heightPx / 2 + cyOffsetPx;
  const sensorWidthMm = widthPx * pitchMm;
  const sensorHeightMm = heightPx * pitchMm;
  const fovXDeg = (2 * Math.atan(widthPx / (2 * fx)) * 180) / Math.PI;
  const fovYDeg = (2 * Math.atan(heightPx / (2 * fy)) * 180) / Math.PI;
  return {
    fx,
    fy,
    cx,
    cy,
    fovXDeg,
    fovYDeg,
    sensorWidthMm,
    sensorHeightMm,
  };
}

export type Matrix3x3 = [
  [number, number, number],
  [number, number, number],
  [number, number, number],
];

export interface CameraExtrinsicsSpec {
  /** Camera position in world coordinates (meters): C = -R^T * t */
  camPosWorld: Point3D;
  /** Camera yaw rotation around world Y axis (degrees) */
  yawDeg: number;
  /** Camera pitch rotation around camera X axis (degrees) */
  pitchDeg: number;
}

export interface ExtrinsicsW2C {
  /** 3x3 orthogonal World-to-Camera rotation matrix R in SO(3) */
  R: Matrix3x3;
  /** 3x1 World-to-Camera translation vector t = -R * C */
  t: Point3D;
  /** 3x1 Camera center in world coordinates C = -R^T * t */
  C: Point3D;
}

/**
 * Builds exact SO(3) World-to-Camera extrinsics [R | t] from camera world center C and (yaw, pitch).
 * Satisfies R^T R = I, det(R) = +1, t = -R·C, and P_c = R·P_w + t = R·(P_w - C).
 */
export function buildExtrinsicsW2C(
  camPosWorld: Point3D,
  yawDeg: number,
  pitchDeg: number = 0
): ExtrinsicsW2C {
  const yawRad = (-yawDeg * Math.PI) / 180;
  const pitchRad = (-pitchDeg * Math.PI) / 180;

  const cy = Math.cos(yawRad);
  const sy = Math.sin(yawRad);
  const cp = Math.cos(pitchRad);
  const sp = Math.sin(pitchRad);

  const R: Matrix3x3 = [
    [cy, 0, sy],
    [sp * sy, cp, -sp * cy],
    [-cp * sy, sp, cp * cy],
  ];

  const t: Point3D = {
    x: -(R[0][0] * camPosWorld.x + R[0][1] * camPosWorld.y + R[0][2] * camPosWorld.z),
    y: -(R[1][0] * camPosWorld.x + R[1][1] * camPosWorld.y + R[1][2] * camPosWorld.z),
    z: -(R[2][0] * camPosWorld.x + R[2][1] * camPosWorld.y + R[2][2] * camPosWorld.z),
  };

  return { R, t, C: camPosWorld };
}

export interface FullProjectionStages {
  pWorld: Point3D;
  R: Matrix3x3;
  t: Point3D;
  pCam: Point3D;
  inFront: boolean;
  normalized: Point2D;
  distorted: Point2D;
  pixelIdeal: Point2D;
  pixelDistorted: Point2D;
}

/**
 * Full physical camera imaging chain:
 * World 3D -> Extrinsics [R|t] -> Camera 3D -> Perspective Divide -> Distortion (k1,k2,p1,p2) -> Intrinsics K -> Pixel (u,v).
 */
export function projectWorldToPixel(
  pWorld: Point3D,
  extrinsics: CameraExtrinsicsSpec,
  intrinsics: Pick<CameraIntrinsicsSpec, 'fx' | 'fy' | 'cx' | 'cy'>,
  k1: number = 0,
  k2: number = 0,
  p1: number = 0,
  p2: number = 0
): FullProjectionStages {
  const { R, t } = buildExtrinsicsW2C(
    extrinsics.camPosWorld,
    extrinsics.yawDeg,
    extrinsics.pitchDeg
  );

  const pCam: Point3D = {
    x: R[0][0] * pWorld.x + R[0][1] * pWorld.y + R[0][2] * pWorld.z + t.x,
    y: R[1][0] * pWorld.x + R[1][1] * pWorld.y + R[1][2] * pWorld.z + t.y,
    z: R[2][0] * pWorld.x + R[2][1] * pWorld.y + R[2][2] * pWorld.z + t.z,
  };
  const inFront = pCam.z > 0.05;
  const safeZ = inFront ? pCam.z : 0.05;

  const normalized: Point2D = {
    x: pCam.x / safeZ,
    y: pCam.y / safeZ,
  };
  const distorted = applyBrownConradyDistortion(
    normalized.x,
    normalized.y,
    k1,
    k2,
    p1,
    p2
  );

  const pixelIdeal: Point2D = {
    x: intrinsics.fx * normalized.x + intrinsics.cx,
    y: intrinsics.fy * normalized.y + intrinsics.cy,
  };
  const pixelDistorted: Point2D = {
    x: intrinsics.fx * distorted.x + intrinsics.cx,
    y: intrinsics.fy * distorted.y + intrinsics.cy,
  };

  return {
    pWorld,
    R,
    t,
    pCam,
    inFront,
    normalized,
    distorted,
    pixelIdeal,
    pixelDistorted,
  };
}

export interface StereoRayIntersection2D {
  camAX: number;
  camBX: number;
  rayAAtWallX: number;
  rayBAtWallX: number;
  xEst: number;
  zEst: number;
  depthErrorM: number;
  wallMissM: number;
  divergent: boolean;
}

/**
 * Exact 2D top-down (X, Z) stereo triangulation under focal length error (%) and extrinsic yaw error (deg).
 * Cam A sits at (-B/2, 0), Cam B at (+B/2, 0), true target at (0, trueDepthM).
 */
export function computeStereoRayIntersection2D(
  baselineM: number,
  trueDepthM: number,
  focalErrPct: number,
  yawErrDeg: number
): StereoRayIntersection2D {
  const halfB = baselineM / 2;
  const fScale = 1 + focalErrPct / 100;
  const yawRad = (yawErrDeg * Math.PI) / 180;

  // Back-projected ray slopes from observed pixel under miscalibrated focal length & asymmetric yaw drift
  const tanATrue = halfB / trueDepthM;
  const tanBTrue = -halfB / trueDepthM;
  const thetaA = Math.atan(tanATrue / fScale) - yawRad;
  const thetaB = Math.atan(tanBTrue / fScale) + yawRad * 0.65;

  const slopeA = Math.tan(thetaA);
  const slopeB = Math.tan(thetaB);

  const rayAAtWallX = -halfB + trueDepthM * slopeA;
  const rayBAtWallX = halfB + trueDepthM * slopeB;
  const wallMissM = Math.abs(rayAAtWallX - rayBAtWallX);

  const denom = slopeA - slopeB;
  const divergent = denom <= 0.015;
  const rawZ = divergent ? trueDepthM * 2.4 : baselineM / denom;
  const zEst = Math.max(0.8, Math.min(trueDepthM * 2.4, rawZ));
  const xEst = -halfB + zEst * slopeA;

  return {
    camAX: -halfB,
    camBX: halfB,
    rayAAtWallX,
    rayBAtWallX,
    xEst,
    zEst,
    depthErrorM: Math.abs(zEst - trueDepthM),
    wallMissM,
    divergent,
  };
}

export interface PerspectiveNDCResult {
  ndcX: number;
  ndcY: number;
  ndcZ: number;
  inFrustum: boolean;
}

/**
 * Official 3DGS OpenCV-convention perspective projection (getProjectionMatrix):
 * Maps Camera 3D (+Z forward) -> NDC x,y in [-1, 1], z in [0, 1] (znear -> 0, zfar -> 1).
 */
export function computePerspectiveNDC(
  pCam: Point3D,
  fovXDeg: number = 60,
  aspect: number = 16 / 9,
  znear: number = 0.01,
  zfar: number = 100
): PerspectiveNDCResult {
  const tanHalfX = Math.tan((fovXDeg * Math.PI) / 360);
  const tanHalfY = tanHalfX / aspect;
  const z = Math.max(1e-5, pCam.z);
  const ndcX = pCam.x / (z * tanHalfX);
  const ndcY = pCam.y / (z * tanHalfY);
  const ndcZ = (zfar / (zfar - znear)) - (zfar * znear) / ((zfar - znear) * z);
  const inFrustum =
    pCam.z >= znear &&
    pCam.z <= zfar &&
    Math.abs(ndcX) <= 1.3 &&
    Math.abs(ndcY) <= 1.3;
  return { ndcX, ndcY, ndcZ, inFrustum };
}

export interface CalibrationErrorImpact {
  reprojErrorPx: number;
  depthErrorCm: number;
  rayMissCm: number;
  psnrDropDb: number;
  severity: '精准标定' | '轻度偏移' | '严重错位';
}

/**
 * Quantifies how intrinsic focal length error (%) and extrinsic angular error (deg)
 * propagate into stereo triangulation depth drift, pixel reprojection error, and 3DGS PSNR loss.
 */
export function computeCalibrationTriangulationError(
  baselineM: number,
  depthM: number,
  focalErrPct: number,
  extrinsicYawErrDeg: number,
  focalPx: number = 1493
): CalibrationErrorImpact {
  const fErr = Math.abs(focalErrPct) / 100;
  const yawRad = (Math.abs(extrinsicYawErrDeg) * Math.PI) / 180;

  // Pixel reprojection shift from focal scaling (evaluated at 0.35 normalized image radius) + angular yaw
  const focalShiftPx = fErr * 0.35 * focalPx;
  const yawShiftPx = Math.tan(yawRad) * focalPx;
  const reprojErrorPx = Number((0.12 + Math.hypot(focalShiftPx, yawShiftPx)).toFixed(2));

  // Exact geometric stereo intersection depth drift & ray miss gap at Z_true
  const geom = computeStereoRayIntersection2D(baselineM, depthM, focalErrPct, extrinsicYawErrDeg);
  const depthErrorCm = Number((geom.depthErrorM * 100).toFixed(1));
  const rayMissCm = Number((geom.wallMissM * 100).toFixed(1));

  // Empirical PSNR degradation on 3DGS novel views when poses/intrinsics are miscalibrated
  const psnrDropDb = Number(Math.min(9.5, Math.max(0, (reprojErrorPx - 0.35) * 0.42)).toFixed(2));
  const severity: CalibrationErrorImpact['severity'] =
    reprojErrorPx < 1.0 ? '精准标定' : reprojErrorPx < 4.5 ? '轻度偏移' : '严重错位';

  return {
    reprojErrorPx,
    depthErrorCm,
    rayMissCm,
    psnrDropDb,
    severity,
  };
}

/**
 * Projects a 3D point into isometric 2D screen coordinates for crisp technical diagrams.
 */
export function projectIsometric(
  p: Point3D,
  originX: number,
  originY: number,
  scale: number = 1
): Point2D {
  const cos30 = 0.8660254;
  const sin30 = 0.5;
  return {
    x: originX + (p.x - p.z) * cos30 * scale,
    y: originY + (p.x + p.z) * sin30 * scale - p.y * scale,
  };
}

export interface Splat2DEllipse {
  rx: number;
  ry: number;
  angleDeg: number;
  det: number;
}

/**
 * Computes 2D projected EWA splat semi-axes and orientation angle from
 * 2D symmetric covariance matrix [[a, b], [b, c]].
 */
export function computeSplat2DEllipse(a: number, b: number, c: number): Splat2DEllipse {
  const det = Math.max(1e-6, a * c - b * b);
  const mid = 0.5 * (a + c);
  const disc = Math.sqrt(Math.max(0, mid * mid - det));
  const lambda1 = Math.max(1e-4, mid + disc);
  const lambda2 = Math.max(1e-4, mid - disc);
  const rx = Math.sqrt(lambda1);
  const ry = Math.sqrt(lambda2);
  const angleRad = 0.5 * Math.atan2(2 * b, a - c);
  return {
    rx,
    ry,
    angleDeg: (angleRad * 180) / Math.PI,
    det,
  };
}

export interface BlendedSplatLayer {
  color: [number, number, number];
  alpha: number;
}

export interface BlendResult {
  color: [number, number, number];
  finalTransmittance: number;
  layersUsed: number;
  earlyStopped: boolean;
}

/**
 * Standard 3DGS front-to-back volumetric alpha blending with early termination (T < 0.0001).
 */
export function alphaBlendSplats(
  layers: BlendedSplatLayer[],
  bg: [number, number, number] = [0, 0, 0],
  earlyStopThreshold: number = 0.0001
): BlendResult {
  let r = 0;
  let g = 0;
  let b = 0;
  let T = 1.0;
  let layersUsed = 0;
  let earlyStopped = false;

  for (const layer of layers) {
    if (T < earlyStopThreshold) {
      earlyStopped = true;
      break;
    }
    const clampedAlpha = Math.max(0, Math.min(0.99, layer.alpha));
    const weight = clampedAlpha * T;
    r += layer.color[0] * weight;
    g += layer.color[1] * weight;
    b += layer.color[2] * weight;
    T *= 1 - clampedAlpha;
    layersUsed += 1;
  }

  r += bg[0] * T;
  g += bg[1] * T;
  b += bg[2] * T;

  return {
    color: [r, g, b],
    finalTransmittance: T,
    layersUsed,
    earlyStopped,
  };
}

export type AdcDecision = 'prune' | 'clone' | 'split' | 'keep';

/**
 * Classifies a single Gaussian under Adaptive Density Control (ADC).
 */
export function classifyAdcAction(params: {
  gradNorm: number;
  maxScale: number;
  opacity: number;
  sceneExtent: number;
  gradThreshold: number;
  percentDense: number;
  minOpacity?: number;
}): AdcDecision {
  const minOpacity = params.minOpacity ?? 0.005;
  if (params.opacity < minOpacity) {
    return 'prune';
  }
  if (params.gradNorm < params.gradThreshold) {
    return 'keep';
  }
  const scaleCutoff = params.percentDense * params.sceneExtent;
  if (params.maxScale > scaleCutoff) {
    return 'split';
  }
  return 'clone';
}

/**
 * Exponential learning rate decay used by 3DGS for Gaussian xyz positions.
 */
export function computePositionLr(
  iteration: number,
  lrInit: number = 0.00016,
  lrFinal: number = 0.0000016,
  maxSteps: number = 30000,
  spatialLrScale: number = 1.0
): number {
  const t = Math.max(0, Math.min(1, iteration / Math.max(1, maxSteps)));
  const logLerp = Math.exp(Math.log(lrInit) * (1 - t) + Math.log(lrFinal) * t);
  return logLerp * spatialLrScale;
}

export const SENSOR_MODE_META: Record<
  SensorModeId,
  {
    label: string;
    shortLabel: string;
    initPoints: number;
    poseNoise: number;
    depthPriorBonus: number;
    scaleKnown: boolean;
    coverageFactor: number;
  }
> = {
  'rgb-only': {
    label: '纯针孔图像 (COLMAP SfM)',
    shortLabel: '纯针孔 RGB',
    initPoints: 45000,
    poseNoise: 0.22,
    depthPriorBonus: 0,
    scaleKnown: false,
    coverageFactor: 0.86,
  },
  'fisheye-rig': {
    label: '鱼眼 / 全景多目相机',
    shortLabel: '鱼眼 / 全景',
    initPoints: 62000,
    poseNoise: 0.19,
    depthPriorBonus: 0.15,
    scaleKnown: false,
    coverageFactor: 0.96,
  },
  'lidar-imu': {
    label: 'LiDAR + IMU + RGB (紧耦合 LIO)',
    shortLabel: 'LiDAR + IMU',
    initPoints: 260000,
    poseNoise: 0.07,
    depthPriorBonus: 0.85,
    scaleKnown: true,
    coverageFactor: 0.94,
  },
  'rtk-fusion': {
    label: '全传感器融合 (RGB + LiDAR + IMU + RTK)',
    shortLabel: '全融合 RTK',
    initPoints: 340000,
    poseNoise: 0.03,
    depthPriorBonus: 1.0,
    scaleKnown: true,
    coverageFactor: 1.0,
  },
};

/**
 * Deterministic 3DGS training simulator linking sensor setup & hyperparameters to live quality/resource metrics.
 */
export function evaluateSandboxParams(params: SandboxParams): SandboxMetrics {
  const sensor = SENSOR_MODE_META[params.sensorMode];
  const iter = Math.max(0, Math.min(30000, params.iteration));
  const progress = iter / 30000;

  // Densification active between 500 and 15,000 iterations
  const densifyRatio =
    iter <= 500 ? 0 : Math.min(1, (iter - 500) / (15000 - 500));

  // Lower grad threshold => exponentially more Gaussians spawned
  const thresholdFactor = Math.pow(0.0002 / Math.max(0.00005, params.densifyGradThreshold), 0.72);
  const percentDenseFactor = Math.pow(0.01 / Math.max(0.002, params.percentDense), 0.25);

  // Opacity reset prunes redundant floaters periodically
  const resetCount = Math.floor(Math.min(iter, 15000) / Math.max(1000, params.opacityResetInterval));
  const pruneRetention = Math.max(0.72, 1 - resetCount * 0.032);

  const spawnedGaussians =
    420000 * Math.pow(densifyRatio, 0.82) * thresholdFactor * percentDenseFactor * pruneRetention;
  const postRefinePrune = iter > 15000 ? 1 - ((iter - 15000) / 15000) * 0.06 : 1;

  const gaussianCount = Math.round(
    Math.max(12000, (sensor.initPoints + spawnedGaussians) * postRefinePrune)
  );

  // Each 3D Gaussian in training stores params + Adam m/v moments (~640 bytes + raster buffers)
  const baseVramGb = 1.6;
  const gaussianVramGb = (gaussianCount / 1_000_000) * 3.85 * (0.78 + params.shDegree * 0.08);
  const vramGb = Number((baseVramGb + gaussianVramGb).toFixed(2));

  // PSNR calculation (dB)
  const basePsnr = 17.5 + (sensor.initPoints > 150000 ? 3.2 : 0.8);
  const convergenceGain = 11.4 * (1 - Math.exp(-progress * 5.2));
  const shBonus = Math.min(params.shDegree, Math.floor(iter / 1000)) * 0.48;
  const densityQuality =
    gaussianCount < 140000
      ? -1.8 * (1 - gaussianCount / 140000)
      : gaussianCount > 2400000
        ? -0.45
        : Math.min(1.1, Math.log10(gaussianCount / 140000) * 0.85);
  const dssimPenalty = Math.abs(params.lambdaDssim - 0.2) * 3.2;
  const depthBonus =
    params.depthWeight > 0
      ? (sensor.depthPriorBonus * 0.9 + 0.25) * Math.min(1, params.depthWeight * 1.4) -
        Math.max(0, params.depthWeight - 0.55) * 1.6
      : 0;
  const posePenalty = sensor.poseNoise * 3.4;

  const psnrDb = Number(
    Math.max(
      14.0,
      Math.min(
        35.8,
        basePsnr + convergenceGain + shBonus + densityQuality - dssimPenalty + depthBonus - posePenalty
      )
    ).toFixed(2)
  );

  const ssimScore = Number(
    Math.max(0.52, Math.min(0.968, 0.54 + (psnrDb - 15) * 0.021 + (params.lambdaDssim - 0.1) * 0.04)).toFixed(3)
  );

  // Floater risk evaluation
  let floaterScore = 0;
  if (params.densifyGradThreshold < 0.00012) floaterScore += 2;
  if (params.opacityResetInterval > 4500) floaterScore += 2;
  if (params.sensorMode === 'rgb-only' && params.depthWeight < 0.05) floaterScore += 1;
  if (params.shDegree >= 3 && iter < 4000) floaterScore += 1;
  const floaterRisk: '低' | '中' | '高' =
    floaterScore >= 3 ? '高' : floaterScore >= 1 ? '中' : '低';

  const geometryAccuracy = Math.round(
    Math.max(
      38,
      Math.min(
        99,
        52 +
          sensor.depthPriorBonus * 26 +
          Math.min(1, params.depthWeight * 1.5) * 12 +
          progress * 10 -
          (floaterRisk === '高' ? 11 : floaterRisk === '中' ? 4 : 0)
      )
    )
  );

  let activePhase = '初始化 (Init Pos + KNN)';
  if (iter >= 500 && iter <= 15000) {
    activePhase = '致密化与剪枝窗口 (ADC Active)';
  } else if (iter > 15000 && iter < 30000) {
    activePhase = '固定拓扑精修阶段 (Fine-Tuning)';
  } else if (iter >= 30000) {
    activePhase = '收敛完成 (Export .ply)';
  }

  const warnings: string[] = [];
  if (vramGb > 12) {
    warnings.push('高斯基元过多导致显存估算超过 12GB，建议适当调高 densify_grad_threshold');
  }
  if (params.opacityResetInterval > 4500) {
    warnings.push('Opacity Reset 间隔过长，近景与天空区域容易堆积漂浮物 (Floaters)');
  }
  if (params.sensorMode === 'rgb-only' && params.depthWeight > 0.45) {
    warnings.push('纯视觉模式缺少绝对尺度深度，过高的 depth_weight 可能引入单目深度估计偏差');
  }
  if (params.lambdaDssim > 0.4) {
    warnings.push('lambda_dssim 过高会削弱高频像素锐度，推荐维持在 0.15 ~ 0.25 之间');
  }

  return {
    gaussianCount,
    psnrDb,
    ssimScore,
    vramGb,
    floaterRisk,
    geometryAccuracy,
    scaleMetricKnown: sensor.scaleKnown,
    activePhase,
    positionLr: computePositionLr(iter),
    warnings,
  };
}

/**
 * Generates a 12-point PSNR & Gaussian count trajectory for the Sandbox charts.
 */
export function buildTrainingTrajectory(params: SandboxParams): Array<{
  iter: number;
  psnr: number;
  gaussiansK: number;
}> {
  const milestones = [0, 500, 1500, 3000, 5000, 7000, 10000, 13000, 15000, 20000, 25000, 30000];
  return milestones.map((iter) => {
    const res = evaluateSandboxParams({ ...params, iteration: iter });
    return {
      iter,
      psnr: res.psnrDb,
      gaussiansK: Math.round(res.gaussianCount / 1000),
    };
  });
}

export function flattenLessons(modules: CurriculumModule[]): Lesson[] {
  return modules.flatMap((m) => m.lessons);
}

export function getLessonById(
  modules: CurriculumModule[],
  id: LessonVisualId
): { module: CurriculumModule; lesson: Lesson } | null {
  for (const mod of modules) {
    const found = mod.lessons.find((l) => l.id === id);
    if (found) return { module: mod, lesson: found };
  }
  return null;
}

export function getAdjacentLesson(
  modules: CurriculumModule[],
  currentId: LessonVisualId,
  delta: -1 | 1
): Lesson | null {
  const all = flattenLessons(modules);
  const idx = all.findIndex((l) => l.id === currentId);
  if (idx === -1) return null;
  return all[idx + delta] ?? null;
}

export interface SearchMatch {
  lessonId: LessonVisualId;
  lessonTitle: string;
  moduleTitle: string;
  stepIndex: number;
  stepTitle: string;
  snippet: string;
}

export function searchCurriculum(modules: CurriculumModule[], rawQuery: string): SearchMatch[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return [];
  const results: SearchMatch[] = [];

  for (const mod of modules) {
    for (const lesson of mod.lessons) {
      const lessonMatch =
        lesson.title.toLowerCase().includes(q) ||
        lesson.englishSubtitle.toLowerCase().includes(q) ||
        lesson.summary.toLowerCase().includes(q);

      if (lessonMatch) {
        results.push({
          lessonId: lesson.id,
          lessonTitle: lesson.title,
          moduleTitle: `${mod.indexLabel}. ${mod.title}`,
          stepIndex: 0,
          stepTitle: lesson.steps[0]?.title ?? lesson.title,
          snippet: lesson.summary,
        });
      }

      lesson.steps.forEach((step, idx) => {
        const hay = `${step.title} ${step.shortTitle} ${step.paragraphs.join(' ')} ${step.noticeText} ${step.codeLines.map((c) => c.text).join(' ')}`.toLowerCase();
        if (hay.includes(q)) {
          // Avoid duplicating step 0 if already matched by lesson title
          if (idx === 0 && lessonMatch) return;
          results.push({
            lessonId: lesson.id,
            lessonTitle: lesson.title,
            moduleTitle: `${mod.indexLabel}. ${mod.title}`,
            stepIndex: idx,
            stepTitle: step.title,
            snippet: step.paragraphs[0] ?? step.noticeText,
          });
        }
      });
    }
  }
  return results.slice(0, 18);
}
