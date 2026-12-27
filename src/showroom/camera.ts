import * as THREE from 'three';
import { DESK_GEOMETRY, type CameraPose } from '../content';
import { easeInOutCubic, smoothstep } from './util';

export interface IntroKeyframe {
  t: number; // 0..1 normalized
  pos: [number, number, number];
  target: [number, number, number];
  fov: number;
  lightFactor: number;
  undersideBoost: number;
}

/**
 * 6-beat cinematic opening choreography requested in Section 4:
 * 1. Sculpted metal foot close-up
 * 2. Climb up the vertical telescopic support column
 * 3. Sweep toward underside front edge
 * 4. Reveal integrated headphone hook and cup holder
 * 5. Glide across diagonal twill carbon-fibre desktop
 * 6. Pull back to final hero three-quarter reveal with halo light activation
 */
export const INTRO_KEYFRAMES: IntroKeyframe[] = [
  {
    t: 0.0,
    pos: [-1.14, 0.14, 0.58],
    target: [-0.61, 0.055, 0.08],
    fov: 32,
    lightFactor: 0.25,
    undersideBoost: 0.0,
  },
  {
    t: 0.2,
    pos: [-1.22, 0.52, 0.72],
    target: [-0.61, 0.44, -0.015],
    fov: 34,
    lightFactor: 0.42,
    undersideBoost: 0.15,
  },
  {
    t: 0.38,
    pos: [-0.88, 0.65, 0.96],
    target: [-0.46, 0.81, 0.42],
    fov: 34,
    lightFactor: 0.55,
    undersideBoost: 0.85,
  },
  {
    t: 0.56,
    pos: [-0.14, 0.72, 0.92],
    target: [-0.28, 0.82, 0.42],
    fov: 33,
    lightFactor: 0.65,
    undersideBoost: 0.8,
  },
  {
    t: 0.76,
    pos: [-0.55, 1.38, 0.78],
    target: [0.16, 0.90, -0.10],
    fov: 35,
    lightFactor: 0.85,
    undersideBoost: 0.1,
  },
  {
    t: 1.0,
    pos: [-2.15, 1.52, 2.55],
    target: [0.02, 0.56, 0.04],
    fov: 38,
    lightFactor: 1.0,
    undersideBoost: 0.0,
  },
];

export const INTRO_DURATION_SEC = 7.4;

export interface IntroSample {
  pos: THREE.Vector3;
  target: THREE.Vector3;
  fov: number;
  lightFactor: number;
  undersideBoost: number;
}

const _posA = new THREE.Vector3();
const _posB = new THREE.Vector3();
const _tgtA = new THREE.Vector3();
const _tgtB = new THREE.Vector3();

/** Evaluates smooth interpolated camera state for intro progress in [0, 1]. */
export function sampleIntro(progress: number, out: IntroSample): void {
  const p = Math.max(0, Math.min(1, progress));
  let idx = 0;
  while (idx < INTRO_KEYFRAMES.length - 2 && p > INTRO_KEYFRAMES[idx + 1].t) {
    idx++;
  }
  const a = INTRO_KEYFRAMES[idx];
  const b = INTRO_KEYFRAMES[idx + 1];
  const localT = (p - a.t) / Math.max(0.0001, b.t - a.t);
  const s = easeInOutCubic(localT);

  _posA.set(a.pos[0], a.pos[1], a.pos[2]);
  _posB.set(b.pos[0], b.pos[1], b.pos[2]);
  _tgtA.set(a.target[0], a.target[1], a.target[2]);
  _tgtB.set(b.target[0], b.target[1], b.target[2]);

  out.pos.lerpVectors(_posA, _posB, s);
  out.target.lerpVectors(_tgtA, _tgtB, s);
  out.fov = THREE.MathUtils.lerp(a.fov, b.fov, s);
  out.lightFactor = THREE.MathUtils.lerp(a.lightFactor, b.lightFactor, smoothstep(localT));
  out.undersideBoost = THREE.MathUtils.lerp(a.undersideBoost, b.undersideBoost, s);
}

/** Resolves a CameraPose taking responsive viewport aspect & current desk height into account. */
export function resolvePose(
  pose: CameraPose,
  heightM: number,
  aspect: number,
  outPos: THREE.Vector3,
  outTarget: THREE.Vector3,
): number {
  const deltaY = heightM - DESK_GEOMETRY.initialHeightM;
  const dy = deltaY * pose.trackHeight;

  outPos.set(pose.position[0], pose.position[1] + dy, pose.position[2]);
  outTarget.set(pose.target[0], pose.target[1] + dy, pose.target[2]);

  // Pull back gracefully on narrow/portrait viewports so the full 160 cm desk stays framed
  if (aspect < 1.05) {
    const scale = Math.min(1.68, 1.05 / Math.max(0.45, aspect) * 0.96);
    const offset = outPos.clone().sub(outTarget).multiplyScalar(scale);
    outPos.copy(outTarget).add(offset);
    return (pose.fov ?? 38) + 4;
  } else if (aspect < 1.35) {
    const scale = THREE.MathUtils.lerp(1.16, 1.0, (aspect - 1.05) / 0.3);
    const offset = outPos.clone().sub(outTarget).multiplyScalar(scale);
    outPos.copy(outTarget).add(offset);
  }
  return pose.fov ?? 38;
}
