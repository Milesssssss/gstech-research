export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface ProjectedPoint {
  x: number;
  y: number;
  depth: number;
  scale: number;
}

/**
 * Rotates a 3D point by yaw (around Y) and pitch (around X).
 */
export function rotatePoint3D(p: Vec3, yawRad: number, pitchRad: number): Vec3 {
  const cy = Math.cos(yawRad);
  const sy = Math.sin(yawRad);
  const x1 = p.x * cy - p.z * sy;
  const z1 = p.x * sy + p.z * cy;

  const cp = Math.cos(pitchRad);
  const sp = Math.sin(pitchRad);
  const y2 = p.y * cp - z1 * sp;
  const z2 = p.y * sp + z1 * cp;

  return { x: x1, y: y2, z: z2 };
}

/**
 * Weak-perspective 3D projection into SVG viewport coordinates.
 */
export function projectPoint3D(
  p: Vec3,
  yawRad: number,
  pitchRad: number,
  cx: number,
  cy: number,
  focal: number = 340,
  camDist: number = 5.2
): ProjectedPoint {
  const r = rotatePoint3D(p, yawRad, pitchRad);
  const depth = Math.max(0.6, camDist - r.z);
  const scale = focal / depth;
  return {
    x: cx + r.x * scale,
    y: cy - r.y * scale,
    depth,
    scale,
  };
}

export interface SceneGaussian3D {
  id: string;
  pos: Vec3;
  rx: number;
  ry: number;
  color: string;
  opacity: number;
  layer: 'surface' | 'floater' | 'edge';
}

/**
 * Generates a deterministic 3D architectural stepped tower of points/Gaussians
 * for interactive rotatable 3DGS visualizers (Init Pos, LiDAR, Sandbox).
 */
export function generateArchitecturalScene3D(
  mode: 'random' | 'sfm' | 'lidar' | 'trained',
  seedOffset: number = 0
): SceneGaussian3D[] {
  const items: SceneGaussian3D[] = [];

  if (mode === 'random') {
    for (let i = 0; i < 68; i++) {
      const a = (i * 1.618 + seedOffset) % 1;
      const b = (i * 0.7548 + 0.13) % 1;
      const c = (i * 0.5698 + 0.37) % 1;
      items.push({
        id: `rnd-${i}`,
        pos: {
          x: (a - 0.5) * 2.5,
          y: (b - 0.5) * 2.1,
          z: (c - 0.5) * 2.5,
        },
        rx: 11 + (i % 4) * 2,
        ry: 9 + (i % 3) * 2,
        color: i % 3 === 0 ? '#C67D1A' : i % 3 === 1 ? '#DC5B3E' : '#5C626B',
        opacity: 0.45,
        layer: 'floater',
      });
    }
    return items;
  }

  // Build an architectural stepped building (base block + upper tower)
  const addBoxPoints = (
    w: number,
    h: number,
    d: number,
    yBase: number,
    steps: number,
    onlyEdges: boolean,
    palette: [string, string, string]
  ) => {
    for (let ix = 0; ix <= steps; ix++) {
      for (let iy = 0; iy <= steps; iy++) {
        for (let iz = 0; iz <= steps; iz++) {
          const onX = ix === 0 || ix === steps;
          const onY = iy === 0 || iy === steps;
          const onZ = iz === 0 || iz === steps;
          const faceCount = (onX ? 1 : 0) + (onY ? 1 : 0) + (onZ ? 1 : 0);
          if (faceCount === 0) continue; // skip interior
          if (onlyEdges && faceCount < 2) continue; // SfM prefers high-gradient corners/edges

          const x = ((ix / steps) - 0.5) * w;
          const y = yBase + (iy / steps) * h;
          const z = ((iz / steps) - 0.5) * d;

          const color = onY && iy === steps ? palette[0] : onX ? palette[1] : palette[2];
          items.push({
            id: `p-${items.length}`,
            pos: { x, y, z },
            rx: mode === 'sfm' ? 8.5 : mode === 'lidar' ? 5.2 : 9.5,
            ry: mode === 'sfm' ? 7 : mode === 'lidar' ? 4.4 : 6.2,
            color,
            opacity: mode === 'trained' ? 0.86 : 0.78,
            layer: faceCount >= 2 ? 'edge' : 'surface',
          });
        }
      }
    }
  };

  if (mode === 'sfm') {
    // Lower main pavilion body (cobalt + ink corners) + Upper red crown (vermilion corners)
    addBoxPoints(1.7, 1.0, 1.5, -0.75, 4, true, ['#2563EB', '#1D4ED8', '#0D9488']);
    addBoxPoints(0.95, 0.75, 0.9, 0.25, 3, true, ['#DC5B3E', '#F49A83', '#DC5B3E']);
  } else if (mode === 'lidar') {
    // Active LiDAR scan returns covering both tiers of the unified pavilion
    addBoxPoints(1.7, 1.0, 1.5, -0.75, 5, false, ['#0D9488', '#14B8A6', '#0F766E']);
    addBoxPoints(0.95, 0.75, 0.9, 0.25, 4, false, ['#DC5B3E', '#2DD4BF', '#0D9488']);
  } else {
    // Trained 3DGS Pavilion: Cobalt/stone lower body + Vermilion upper crown
    addBoxPoints(1.7, 1.0, 1.5, -0.75, 4, false, ['#2563EB', '#22262C', '#0D9488']);
    addBoxPoints(0.95, 0.75, 0.9, 0.25, 3, false, ['#DC5B3E', '#22262C', '#F0785A']);
  }

  return items;
}

/**
 * Depth-sorts 3D Gaussians back-to-front (painter's order) for crisp SVG rendering.
 */
export function projectAndSortGaussians3D(
  gaussians: SceneGaussian3D[],
  yawRad: number,
  pitchRad: number,
  cx: number,
  cy: number,
  focal: number = 320,
  camDist: number = 5.2
): Array<SceneGaussian3D & ProjectedPoint> {
  return gaussians
    .map((g) => ({
      ...g,
      ...projectPoint3D(g.pos, yawRad, pitchRad, cx, cy, focal, camDist),
    }))
    .sort((a, b) => b.depth - a.depth);
}

export function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge0 === edge1) return x < edge0 ? 0 : 1;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Smooth bell-shaped visibility weight centered on targetStep.
 * Returns 1 when smoothStep === targetStep and smoothly falls to 0 outside falloff.
 */
export function stepWeight(smoothStep: number, targetStep: number, falloff: number = 0.52): number {
  const dist = Math.abs(smoothStep - targetStep);
  if (dist >= falloff) return 0;
  const u = 1 - dist / falloff;
  return u * u * (3 - 2 * u);
}

/**
 * Smooth visibility weight that stays 1 across [startStep, endStep] and fades smoothly outside.
 */
export function stepRangeWeight(
  smoothStep: number,
  startStep: number,
  endStep: number,
  falloff: number = 0.75
): number {
  if (smoothStep >= startStep && smoothStep <= endStep) return 1;
  if (smoothStep < startStep) {
    return smoothstep(startStep - falloff, startStep, smoothStep);
  }
  return 1 - smoothstep(endStep, endStep + falloff, smoothStep);
}

/**
 * Smoothly morphs two 3D Gaussian point clouds of arbitrary sizes into a unified cloud.
 */
export function interpCloudPoints(
  from: SceneGaussian3D[],
  to: SceneGaussian3D[],
  tRaw: number
): SceneGaussian3D[] {
  const t = clamp01(tRaw);
  const count = Math.max(from.length, to.length);
  const out: SceneGaussian3D[] = [];
  for (let i = 0; i < count; i++) {
    const a = from[i % from.length];
    const b = to[i % to.length];
    out.push({
      id: `m-${i}`,
      pos: {
        x: lerp(a.pos.x, b.pos.x, t),
        y: lerp(a.pos.y, b.pos.y, t),
        z: lerp(a.pos.z, b.pos.z, t),
      },
      rx: lerp(a.rx, b.rx, t),
      ry: lerp(a.ry, b.ry, t),
      color: t < 0.5 ? a.color : b.color,
      opacity: lerp(a.opacity, b.opacity, t),
      layer: t < 0.5 ? a.layer : b.layer,
    });
  }
  return out;
}

/**
 * Evaluates a smooth C1 continuous keyframe track at continuous step index `smoothStep`.
 */
export function sampleTimeline(smoothStep: number, keyframes: number[]): number {
  if (keyframes.length === 0) return 0;
  if (smoothStep <= 0) return keyframes[0];
  const last = keyframes.length - 1;
  if (smoothStep >= last) return keyframes[last];
  const i = Math.floor(smoothStep);
  const f = smoothstep(0, 1, smoothStep - i);
  return lerp(keyframes[i], keyframes[i + 1], f);
}


