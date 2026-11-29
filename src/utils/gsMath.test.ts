import test from 'node:test';
import assert from 'node:assert/strict';
import {
  alphaBlendSplats,
  applyBrownConradyDistortion,
  applyKannalaBrandtFisheye,
  buildExtrinsicsW2C,
  buildTrainingTrajectory,
  classifyAdcAction,
  computeCalibrationTriangulationError,
  computePerspectiveNDC,
  computePinholeIntrinsics,
  computePositionLr,
  computeSplat2DEllipse,
  computeStereoRayIntersection2D,
  evaluateSandboxParams,
  projectIsometric,
  projectWorldToPixel,
} from './gsMath';
import {
  generateArchitecturalScene3D,
  interpCloudPoints,
  projectAndSortGaussians3D,
  projectPoint3D,
  rotatePoint3D,
  smoothstep,
  stepRangeWeight,
  stepWeight,
} from './scene3d';
import type { SandboxParams } from '../types/curriculum';

test('Brown-Conrady distortion preserves optical center and bends corners radially', () => {
  const center = applyBrownConradyDistortion(0, 0, -0.35, 0.12);
  assert.equal(center.x, 0);
  assert.equal(center.y, 0);

  // Barrel distortion (k1 < 0) pulls corners inward toward origin
  const barrel = applyBrownConradyDistortion(1, 0, -0.3, 0);
  assert.ok(barrel.x < 1 && barrel.x > 0.5);

  // Pincushion distortion (k1 > 0) pushes corners outward
  const pincushion = applyBrownConradyDistortion(1, 0, 0.3, 0);
  assert.ok(pincushion.x > 1);
});

test('Kannala-Brandt fisheye model returns monotonic angle mapping', () => {
  const a1 = applyKannalaBrandtFisheye(0.4, 0.05, 0.01);
  const a2 = applyKannalaBrandtFisheye(0.8, 0.05, 0.01);
  assert.ok(a2 > a1);
  assert.equal(applyKannalaBrandtFisheye(0, 0.1, 0.02), 0);
});

test('Isometric projection maps origin and vertical height accurately', () => {
  const origin = projectIsometric({ x: 0, y: 0, z: 0 }, 300, 200, 10);
  assert.equal(origin.x, 300);
  assert.equal(origin.y, 200);

  const lifted = projectIsometric({ x: 0, y: 5, z: 0 }, 300, 200, 10);
  assert.equal(lifted.x, 300);
  assert.equal(lifted.y, 150);
});

test('2D EWA splat covariance eigenvalues yield valid semi-axes', () => {
  const circle = computeSplat2DEllipse(9, 0, 9);
  assert.ok(Math.abs(circle.rx - 3) < 1e-6);
  assert.ok(Math.abs(circle.ry - 3) < 1e-6);

  const tilted = computeSplat2DEllipse(16, 4, 4);
  assert.ok(tilted.rx > tilted.ry);
  assert.ok(tilted.angleDeg > 0 && tilted.angleDeg < 45);
});

test('Alpha blending respects transmittance decay and early termination', () => {
  const res = alphaBlendSplats(
    [
      { color: [1, 0, 0], alpha: 0.99 },
      { color: [0, 1, 0], alpha: 0.99 },
      { color: [0, 0, 1], alpha: 0.99 },
      { color: [1, 1, 1], alpha: 0.99 },
    ],
    [0, 0, 0],
    0.0001
  );
  assert.ok(res.color[0] > 0.98);
  assert.equal(res.earlyStopped, true);
  assert.ok(res.layersUsed <= 3);
  assert.ok(res.finalTransmittance < 0.001);
});

test('ADC classifier correctly routes prune, keep, clone, and split', () => {
  assert.equal(
    classifyAdcAction({
      gradNorm: 0.0005,
      maxScale: 0.01,
      opacity: 0.001,
      sceneExtent: 5,
      gradThreshold: 0.0002,
      percentDense: 0.01,
    }),
    'prune'
  );

  assert.equal(
    classifyAdcAction({
      gradNorm: 0.0001,
      maxScale: 0.02,
      opacity: 0.6,
      sceneExtent: 5,
      gradThreshold: 0.0002,
      percentDense: 0.01,
    }),
    'keep'
  );

  assert.equal(
    classifyAdcAction({
      gradNorm: 0.0004,
      maxScale: 0.02,
      opacity: 0.6,
      sceneExtent: 5,
      gradThreshold: 0.0002,
      percentDense: 0.01,
    }),
    'clone'
  );

  assert.equal(
    classifyAdcAction({
      gradNorm: 0.0004,
      maxScale: 0.12,
      opacity: 0.6,
      sceneExtent: 5,
      gradThreshold: 0.0002,
      percentDense: 0.01,
    }),
    'split'
  );
});

test('Position learning rate decays exponentially from lrInit to lrFinal', () => {
  const start = computePositionLr(0, 0.00016, 0.0000016, 30000, 1);
  const mid = computePositionLr(15000, 0.00016, 0.0000016, 30000, 1);
  const end = computePositionLr(30000, 0.00016, 0.0000016, 30000, 1);
  assert.ok(Math.abs(start - 0.00016) < 1e-9);
  assert.ok(Math.abs(mid - 0.000016) < 1e-8);
  assert.ok(Math.abs(end - 0.0000016) < 1e-9);
});

test('Training simulator responds accurately to sensor modes and grad threshold', () => {
  const base: SandboxParams = {
    sensorMode: 'rgb-only',
    iteration: 15000,
    densifyGradThreshold: 0.0002,
    percentDense: 0.01,
    shDegree: 3,
    lambdaDssim: 0.2,
    opacityResetInterval: 3000,
    depthWeight: 0.1,
  };

  const rgbRes = evaluateSandboxParams(base);
  const rtkRes = evaluateSandboxParams({ ...base, sensorMode: 'rtk-fusion', depthWeight: 0.35 });
  const denseRes = evaluateSandboxParams({ ...base, densifyGradThreshold: 0.00008 });

  assert.ok(rtkRes.geometryAccuracy > rgbRes.geometryAccuracy);
  assert.equal(rtkRes.scaleMetricKnown, true);
  assert.equal(rgbRes.scaleMetricKnown, false);
  assert.ok(denseRes.gaussianCount > rgbRes.gaussianCount);
  assert.ok(denseRes.vramGb > rgbRes.vramGb);

  const curve = buildTrainingTrajectory(base);
  assert.equal(curve.length, 12);
  assert.ok(curve[curve.length - 1].psnr > curve[0].psnr);
});

test('3D rotation and projection preserve depth ordering back-to-front', () => {
  const r0 = rotatePoint3D({ x: 1, y: 0, z: 0 }, 0, 0);
  assert.equal(r0.x, 1);
  assert.equal(r0.z, 0);

  const near = projectPoint3D({ x: 0, y: 0, z: 1 }, 0, 0, 300, 200);
  const far = projectPoint3D({ x: 0, y: 0, z: -1 }, 0, 0, 300, 200);
  assert.ok(near.depth < far.depth);
  assert.ok(near.scale > far.scale);

  const scene = generateArchitecturalScene3D('lidar');
  assert.ok(scene.length > 60);
  const sorted = projectAndSortGaussians3D(scene, 0.5, 0.3, 360, 210);
  assert.ok(sorted[0].depth >= sorted[sorted.length - 1].depth);
});

test('Step choreography helpers smoothly interpolate weights and 3D point clouds', () => {
  assert.equal(smoothstep(0, 1, 0), 0);
  assert.equal(smoothstep(0, 1, 0.5), 0.5);
  assert.equal(smoothstep(0, 1, 1), 1);

  assert.equal(stepWeight(1, 1), 1);
  assert.equal(stepWeight(0, 2), 0);
  assert.ok(stepWeight(1.3, 1) > 0 && stepWeight(1.3, 1) < 1);

  assert.equal(stepRangeWeight(1.5, 1, 2), 1);
  assert.equal(stepRangeWeight(0, 2, 3), 0);

  const rnd = generateArchitecturalScene3D('random');
  const sfm = generateArchitecturalScene3D('sfm');
  const mid = interpCloudPoints(rnd, sfm, 0.5);
  assert.equal(mid.length, Math.max(rnd.length, sfm.length));
  assert.ok(Math.abs(mid[0].pos.x - (rnd[0].pos.x + sfm[0].pos.x) / 2) < 1e-6);
});

test('Pinhole intrinsics derive pixel focal length and FOV accurately from physical CMOS specs', () => {
  // 24mm lens on 1920x1080 sensor with 18.75um pixel pitch => 36mm wide sensor => fx = 1280px
  const k = computePinholeIntrinsics(24, 18.75, 1920, 1080);
  assert.ok(Math.abs(k.fx - 1280) < 1e-6);
  assert.equal(k.cx, 960);
  assert.equal(k.cy, 540);
  assert.ok(Math.abs(k.sensorWidthMm - 36) < 1e-6);
  assert.ok(k.fovXDeg > 73 && k.fovXDeg < 74.5);
});

test('SO(3) W2C extrinsics satisfy R^T R = I, det(R) = +1, and C = -R^T t', () => {
  const C = { x: 1.25, y: -0.4, z: 2.1 };
  const { R, t } = buildExtrinsicsW2C(C, 22, -11);

  // Verify orthonormality R^T R == I
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      const dot = R[0][i] * R[0][j] + R[1][i] * R[1][j] + R[2][i] * R[2][j];
      assert.ok(Math.abs(dot - (i === j ? 1 : 0)) < 1e-9);
    }
  }

  // Verify det(R) == +1
  const det =
    R[0][0] * (R[1][1] * R[2][2] - R[1][2] * R[2][1]) -
    R[0][1] * (R[1][0] * R[2][2] - R[1][2] * R[2][0]) +
    R[0][2] * (R[1][0] * R[2][1] - R[1][1] * R[2][0]);
  assert.ok(Math.abs(det - 1) < 1e-9);

  // Verify C == -R^T t
  const recX = -(R[0][0] * t.x + R[1][0] * t.y + R[2][0] * t.z);
  const recY = -(R[0][1] * t.x + R[1][1] * t.y + R[2][1] * t.z);
  const recZ = -(R[0][2] * t.x + R[1][2] * t.y + R[2][2] * t.z);
  assert.ok(Math.abs(recX - C.x) < 1e-9);
  assert.ok(Math.abs(recY - C.y) < 1e-9);
  assert.ok(Math.abs(recZ - C.z) < 1e-9);
});

test('Full camera projection pipeline transforms World -> Camera -> Distortion -> Pixel accurately', () => {
  const k = computePinholeIntrinsics(28, 18.75, 1920, 1080);
  // Point centered along optical axis (z = 4m, x = 0, y = 0) projects straight to principal point (cx, cy)
  const centerProj = projectWorldToPixel(
    { x: 0, y: 0, z: 4 },
    { camPosWorld: { x: 0, y: 0, z: 0 }, yawDeg: 0, pitchDeg: 0 },
    k,
    -0.25
  );
  assert.equal(centerProj.inFront, true);
  assert.ok(Math.abs(centerProj.pixelIdeal.x - k.cx) < 1e-6);
  assert.ok(Math.abs(centerProj.pixelDistorted.x - k.cx) < 1e-6);

  // Off-axis point bends inward under barrel distortion (k1 < 0)
  const offAxis = projectWorldToPixel(
    { x: 1.5, y: 0, z: 3 },
    { camPosWorld: { x: 0, y: 0, z: 0 }, yawDeg: 0, pitchDeg: 0 },
    k,
    -0.3
  );
  assert.ok(offAxis.pixelIdeal.x > k.cx);
  assert.ok(offAxis.pixelDistorted.x < offAxis.pixelIdeal.x);

  // Point behind camera reports inFront = false
  const behind = projectWorldToPixel(
    { x: 0, y: 0, z: -2 },
    { camPosWorld: { x: 0, y: 0, z: 0 }, yawDeg: 0, pitchDeg: 0 },
    k,
    0
  );
  assert.equal(behind.inFront, false);
});

test('Stereo 2D ray intersection hits exact target when error is zero and drifts under perturbation', () => {
  const exact = computeStereoRayIntersection2D(1.2, 6.0, 0, 0);
  assert.ok(Math.abs(exact.xEst) < 1e-9);
  assert.ok(Math.abs(exact.zEst - 6.0) < 1e-9);
  assert.ok(exact.wallMissM < 1e-9);
  assert.equal(exact.divergent, false);

  // Pure +2% focal length over-estimation scales depth outward by exactly +2% (6.12m)
  const focalOnly = computeStereoRayIntersection2D(1.2, 6.0, 2.0, 0);
  assert.ok(Math.abs(focalOnly.zEst - 6.12) < 1e-6);

  const yawPerturbed = computeStereoRayIntersection2D(1.2, 6.0, 1.5, 0.8);
  assert.ok(yawPerturbed.depthErrorM > 0.25);
  assert.ok(yawPerturbed.wallMissM > 0.08);
});

test('Perspective NDC projection maps znear->0, zfar->1, and optical axis to (0,0)', () => {
  const nearPt = computePerspectiveNDC({ x: 0, y: 0, z: 0.01 }, 60, 16 / 9, 0.01, 100);
  const farPt = computePerspectiveNDC({ x: 0, y: 0, z: 100 }, 60, 16 / 9, 0.01, 100);
  const midPt = computePerspectiveNDC({ x: 0.4, y: -0.3, z: 3.1 }, 60, 16 / 9, 0.01, 100);

  assert.equal(nearPt.ndcX, 0);
  assert.ok(Math.abs(nearPt.ndcZ) < 1e-6);
  assert.ok(Math.abs(farPt.ndcZ - 1) < 1e-6);
  assert.equal(midPt.inFrustum, true);
  assert.ok(midPt.ndcX > 0 && midPt.ndcX < 1);
  assert.ok(midPt.ndcY < 0 && midPt.ndcY > -1);
});

test('Calibration error propagation increases depth drift and reprojection error monotonically', () => {
  const clean = computeCalibrationTriangulationError(1.2, 6.0, 0, 0);
  const mild = computeCalibrationTriangulationError(1.2, 6.0, 1.0, 0.3);
  const severe = computeCalibrationTriangulationError(1.2, 6.0, 2.5, 1.2);

  assert.equal(clean.severity, '精准标定');
  assert.ok(mild.reprojErrorPx > clean.reprojErrorPx);
  assert.ok(severe.depthErrorCm > mild.depthErrorCm);
  assert.ok(severe.psnrDropDb > mild.psnrDropDb);
  assert.equal(severe.severity, '严重错位');
});



