import * as THREE from 'three';

/**
 * STAGE 7 — DAY, NIGHT, WEATHER & SOUND HELPERS
 * Pure logic for 5-minute cycle, T skip-ahead, fountain attenuation,
 * daytime birds gating, engine pitch mapping, and soft additive lamp ground pools.
 */

export const STAGE7_CYCLE_SECONDS = 300; // 5 minutes per full 24h cycle
export const STAGE7_HOURS_PER_SEC = 24 / STAGE7_CYCLE_SECONDS; // 0.08 h/s
export const STAGE7_SUNSET_HEX = 0xff8a4a;
export const STAGE7_RAIN_ROAD_ROUGHNESS = 0.22;
export const STAGE7_RAIN_ROAD_METALNESS = 0.25;

/** Iconic landmarks cycled when pressing T (morning -> noon -> sunset -> night) */
export const STAGE7_TIME_LANDMARKS = [7.2, 12.5, 18.15, 22.0] as const;

export function skipAheadTimeOfDay(currentHour: number): number {
  const h = ((Number.isFinite(currentHour) ? currentHour : 7.2) % 24 + 24) % 24;
  for (const lm of STAGE7_TIME_LANDMARKS) {
    if (h + 0.35 < lm) {
      return lm;
    }
  }
  return STAGE7_TIME_LANDMARKS[0];
}

export function computeFountainAudioGain(distanceM: number, maxDistM = 36): number {
  if (!Number.isFinite(distanceM) || distanceM < 0) return 0;
  const atten = Math.max(0, 1 - distanceM / maxDistM);
  return Math.min(0.085, 0.08 * atten * atten);
}

export function shouldPlayDaytimeBirds(nightFactor: number, rainIntensity: number): boolean {
  return nightFactor < 0.35 && rainIntensity < 0.25;
}

export function computeEnginePitchHz(speedKmh: number): number {
  const spd = Math.max(0, Math.abs(Number.isFinite(speedKmh) ? speedKmh : 0));
  return Math.round((52 + Math.min(200, spd * 1.45)) * 10) / 10;
}

export interface LampGroundPoolsHandle {
  group: THREE.Group;
  poolCount: number;
  setIntensity: (factor01: number) => void;
  getIntensity: () => number;
  dispose: () => void;
}

function makeRadialLampPoolTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 2, half, half, half);
  grad.addColorStop(0, 'rgba(255, 224, 160, 0.92)');
  grad.addColorStop(0.32, 'rgba(255, 196, 118, 0.56)');
  grad.addColorStop(0.68, 'rgba(255, 170, 90, 0.18)');
  grad.addColorStop(1, 'rgba(255, 160, 80, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Creates lightweight additive warm ground light pools beneath street lamps
 * so night streets glow visibly without extra shadow-casting PointLights.
 */
export function createStreetLampGroundPools(
  lampCoords: ReadonlyArray<readonly [number, number, number]>
): LampGroundPoolsHandle {
  const group = new THREE.Group();
  group.name = 'stage7_lamp_ground_pools';
  const tex = makeRadialLampPoolTexture();
  const mat = new THREE.MeshBasicMaterial({
    color: 0xffd79e,
    ...(tex ? { map: tex } : {}),
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const geo = new THREE.PlaneGeometry(11.5, 11.5);
  geo.rotateX(-Math.PI / 2);

  for (const [lx, lz, yaw] of lampCoords) {
    // Project pool 1.25 m forward along lamp arm direction onto street edge
    const px = lx + Math.sin(yaw) * 1.25;
    const pz = lz + Math.cos(yaw) * 1.25;
    const disc = new THREE.Mesh(geo, mat);
    disc.position.set(px, 0.06, pz);
    disc.renderOrder = 3;
    group.add(disc);
  }
  group.visible = false;

  let current = 0;
  return {
    group,
    poolCount: lampCoords.length,
    setIntensity: (factor01: number) => {
      const clamped = Math.max(0, Math.min(1, Number.isFinite(factor01) ? factor01 : 0));
      current = clamped;
      mat.opacity = clamped * 0.62;
      group.visible = clamped > 0.02;
    },
    getIntensity: () => current,
    dispose: () => {
      geo.dispose();
      mat.dispose();
      tex?.dispose();
    },
  };
}
