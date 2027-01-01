import * as THREE from 'three';

export interface FootstepDropVector {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  scale: number;
  life: number;
}

export interface TireWheelWorldPoint {
  x: number;
  y: number;
  z: number;
  /** Vehicle forward unit vector X (travel direction) */
  fwdX: number;
  /** Vehicle forward unit vector Z (travel direction) */
  fwdZ: number;
  /** Signed or positive travel speed in m/s */
  speedMps: number;
  /** Width multiplier (1 = car, 1.35 = bus/truck, 0.45 = bike/scooter) */
  widthScale?: number;
  /** Emit heavier plume (buses, trucks, rear drive tires) */
  isRear?: boolean;
}

export interface WetSplashAndSprayHandle {
  group: THREE.Group;
  spawnFootstepRing: (
    x: number,
    y: number,
    z: number,
    wetness: number,
    sprintFactor?: number
  ) => void;
  spawnTireSprayBurst: (wheel: TireWheelWorldPoint, dt: number, wetness: number) => void;
  update: (dt: number, camera: THREE.Camera) => void;
  getStats: () => {
    activeDrops: number;
    activeRings: number;
    activeSprayPuffs: number;
    totalFootstepRingsSpawned: number;
    totalSprayPuffsSpawned: number;
  };
  dispose: () => void;
}

const GRAVITY_MPS2 = 9.81;

/**
 * Pure deterministic helper computing an even radial ring of water droplets
 * thrown upward and outward wherever a foot lands on wet ground.
 */
export function computeFootstepDropRingVectors(
  footX: number,
  footY: number,
  footZ: number,
  count: number,
  seed: number,
  wetness = 1.0,
  sprintFactor = 0.0
): FootstepDropVector[] {
  const safeCount = Math.max(4, Math.min(24, Math.round(count)));
  const wet = Math.max(0.15, Math.min(1.2, wetness));
  const boost = 1.0 + Math.max(0, Math.min(1, sprintFactor)) * 0.55;
  const out: FootstepDropVector[] = [];

  for (let i = 0; i < safeCount; i++) {
    const frac = i / safeCount;
    const hash = Math.sin((seed * 12.9898 + i * 78.233) * 43758.5453) % 1;
    const jitter = (hash - Math.floor(hash)) * 2 - 1;
    const angle = frac * Math.PI * 2 + jitter * 0.16;
    const horizSpeed = (1.15 + 0.55 * Math.abs(jitter)) * (0.65 + 0.5 * wet) * boost;
    const upSpeed = (1.05 + 0.65 * Math.max(0, jitter * 0.5 + 0.5)) * (0.6 + 0.55 * wet) * boost;

    out.push({
      x: footX + Math.cos(angle) * 0.06,
      y: footY + 0.04,
      z: footZ + Math.sin(angle) * 0.06,
      vx: Math.cos(angle) * horizSpeed,
      vy: upSpeed,
      vz: Math.sin(angle) * horizSpeed,
      scale: (0.022 + 0.014 * wet) * (0.85 + 0.3 * Math.abs(jitter)),
      life: 0.34 + 0.16 * wet,
    });
  }
  return out;
}

/**
 * Pure helper computing tire spray puff emission rate (puffs/sec per wheel)
 * from vehicle speed, road wetness, and axle weight class.
 */
export function computeWheelSprayEmissionRate(
  speedMps: number,
  wetness: number,
  widthScale = 1.0,
  isRear = true
): number {
  const absSpeed = Math.abs(speedMps);
  const wet = Math.max(0, Math.min(1, wetness));
  if (absSpeed < 0.7 || wet < 0.08) return 0;
  const speedNorm = Math.min(1.6, absSpeed / 12.0);
  const axleMult = isRear ? 1.0 : 0.42;
  const heavyMult = Math.max(0.45, Math.min(1.45, widthScale));
  return speedNorm * wet * 42 * axleMult * heavyMult;
}

/**
 * Pure ballistic integrator helper for unit tests verifying droplet arc and ground clamping.
 */
export function stepBallisticDrop(
  drop: FootstepDropVector,
  groundY: number,
  dt: number
): FootstepDropVector {
  const safeDt = Math.max(0, Math.min(0.1, dt));
  const drag = Math.exp(-1.8 * safeDt);
  const vx = drop.vx * drag;
  const vz = drop.vz * drag;
  const vy = drop.vy - GRAVITY_MPS2 * safeDt;
  const x = drop.x + vx * safeDt;
  const z = drop.z + vz * safeDt;
  const y = Math.max(groundY + 0.01, drop.y + vy * safeDt);
  return {
    x,
    y,
    z,
    vx,
    vy: y <= groundY + 0.011 ? 0 : vy,
    vz,
    scale: drop.scale,
    life: Math.max(0, drop.life - safeDt),
  };
}

function createSoftSprayTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, size, size);
  const grad = ctx.createRadialGradient(
    size * 0.5,
    size * 0.5,
    size * 0.04,
    size * 0.5,
    size * 0.5,
    size * 0.5
  );
  grad.addColorStop(0.0, 'rgba(232, 241, 248, 0.72)');
  grad.addColorStop(0.32, 'rgba(216, 230, 242, 0.44)');
  grad.addColorStop(0.68, 'rgba(195, 214, 230, 0.14)');
  grad.addColorStop(1.0, 'rgba(184, 205, 224, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle scattered water specks inside the mist puff for realistic texture
  ctx.fillStyle = 'rgba(244, 250, 255, 0.55)';
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + (i * 1.7);
    const r = (0.1 + ((i * 37) % 10) * 0.032) * size;
    const px = size * 0.5 + Math.cos(a) * r;
    const py = size * 0.5 + Math.sin(a) * r;
    ctx.beginPath();
    ctx.arc(px, py, 1.5 + (i % 3) * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Pooled 3-draw-call GPU-friendly wet road FX system:
 *  1. Footstep drop ring droplets (radial ballistic arcs)
 *  2. Expanding thin water ripple rings on the ground where each foot lands
 *  3. Soft billboarding tire spray mist plumes kicked back off wet spinning tires
 */
export function createWetSplashAndSpraySystem(
  scene: THREE.Scene,
  isSoftwareGl: boolean
): WetSplashAndSprayHandle {
  const group = new THREE.Group();
  group.name = 'wet_splash_and_spray_system';
  scene.add(group);

  const MAX_DROPS = isSoftwareGl ? 320 : 640;
  const MAX_RINGS = isSoftwareGl ? 28 : 56;
  const MAX_SPRAY = isSoftwareGl ? 220 : 480;

  // --- 1. Drop ring droplets (single InstancedMesh) ---
  const dropGeo = new THREE.SphereGeometry(1, 6, 5);
  const dropMat = new THREE.MeshBasicMaterial({
    color: 0xdcebf7,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
  });
  const dropMesh = new THREE.InstancedMesh(dropGeo, dropMat, MAX_DROPS);
  dropMesh.name = 'footstep_ring_droplets';
  dropMesh.frustumCulled = false;
  dropMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(dropMesh);

  const dropPos = new Float32Array(MAX_DROPS * 3);
  const dropVel = new Float32Array(MAX_DROPS * 3);
  const dropGroundY = new Float32Array(MAX_DROPS);
  const dropAge = new Float32Array(MAX_DROPS);
  const dropLife = new Float32Array(MAX_DROPS);
  const dropScale = new Float32Array(MAX_DROPS);
  let dropCursor = 0;

  // --- 2. Ground ripple rings (single InstancedMesh) ---
  const ringGeo = new THREE.RingGeometry(0.76, 1.0, 24);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xe6f2fc,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const ringMesh = new THREE.InstancedMesh(ringGeo, ringMat, MAX_RINGS);
  ringMesh.name = 'footstep_splash_rings';
  ringMesh.frustumCulled = false;
  ringMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(ringMesh);

  const ringPos = new Float32Array(MAX_RINGS * 3);
  const ringAge = new Float32Array(MAX_RINGS);
  const ringLife = new Float32Array(MAX_RINGS);
  const ringMaxR = new Float32Array(MAX_RINGS);
  let ringCursor = 0;

  // --- 3. Tire spray plumes (single soft billboarding InstancedMesh) ---
  const sprayTex = createSoftSprayTexture();
  const sprayGeo = new THREE.PlaneGeometry(1, 1);
  const sprayMat = new THREE.MeshBasicMaterial({
    color: 0xe6eff7,
    map: sprayTex || undefined,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const sprayMesh = new THREE.InstancedMesh(sprayGeo, sprayMat, MAX_SPRAY);
  sprayMesh.name = 'vehicle_tire_spray';
  sprayMesh.frustumCulled = false;
  sprayMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(sprayMesh);

  const sprayPos = new Float32Array(MAX_SPRAY * 3);
  const sprayVel = new Float32Array(MAX_SPRAY * 3);
  const sprayGroundY = new Float32Array(MAX_SPRAY);
  const sprayAge = new Float32Array(MAX_SPRAY);
  const sprayLife = new Float32Array(MAX_SPRAY);
  const sprayStartScale = new Float32Array(MAX_SPRAY);
  const sprayEndScale = new Float32Array(MAX_SPRAY);
  const sprayRot = new Float32Array(MAX_SPRAY);
  let sprayCursor = 0;

  let seedCounter = 1;
  let totalFootstepRingsSpawned = 0;
  let totalSprayPuffsSpawned = 0;
  const emissionAccumByKey = new Map<string, number>();

  // Scratch transform helpers (zero GC inside tick)
  const _dummyPos = new THREE.Vector3();
  const _dummyQuat = new THREE.Quaternion();
  const _dummyScale = new THREE.Vector3();
  const _dummyMat = new THREE.Matrix4();
  const _spinQuat = new THREE.Quaternion();
  const _zAxis = new THREE.Vector3(0, 0, 1);
  const _up = new THREE.Vector3(0, 1, 0);
  const _dir = new THREE.Vector3();

  // Initialize every instance hidden at scale 0
  _dummyMat.makeScale(0, 0, 0);
  for (let i = 0; i < MAX_DROPS; i++) dropMesh.setMatrixAt(i, _dummyMat);
  for (let i = 0; i < MAX_RINGS; i++) ringMesh.setMatrixAt(i, _dummyMat);
  for (let i = 0; i < MAX_SPRAY; i++) sprayMesh.setMatrixAt(i, _dummyMat);
  dropMesh.instanceMatrix.needsUpdate = true;
  ringMesh.instanceMatrix.needsUpdate = true;
  sprayMesh.instanceMatrix.needsUpdate = true;

  const spawnFootstepRing = (
    x: number,
    y: number,
    z: number,
    wetness: number,
    sprintFactor = 0
  ) => {
    const wet = Math.max(0, Math.min(1, wetness));
    if (wet < 0.08) return;
    seedCounter += 1;
    totalFootstepRingsSpawned += 1;

    const dropCount = isSoftwareGl ? 10 : Math.round(10 + wet * 4);
    const drops = computeFootstepDropRingVectors(x, y, z, dropCount, seedCounter, wet, sprintFactor);
    for (let i = 0; i < drops.length; i++) {
      const idx = dropCursor;
      dropCursor = (dropCursor + 1) % MAX_DROPS;
      const d = drops[i];
      dropPos[idx * 3] = d.x;
      dropPos[idx * 3 + 1] = d.y;
      dropPos[idx * 3 + 2] = d.z;
      dropVel[idx * 3] = d.vx;
      dropVel[idx * 3 + 1] = d.vy;
      dropVel[idx * 3 + 2] = d.vz;
      dropGroundY[idx] = y;
      dropAge[idx] = 0;
      dropLife[idx] = d.life;
      dropScale[idx] = d.scale;
    }

    // Paired expanding water ripple ring right on the ground surface
    const rIdx = ringCursor;
    ringCursor = (ringCursor + 1) % MAX_RINGS;
    ringPos[rIdx * 3] = x;
    ringPos[rIdx * 3 + 1] = y + 0.025;
    ringPos[rIdx * 3 + 2] = z;
    ringAge[rIdx] = 0;
    ringLife[rIdx] = 0.42 + wet * 0.16;
    ringMaxR[rIdx] = 0.48 + wet * 0.24 + sprintFactor * 0.22;
  };

  const emitOneSprayPuff = (wheel: TireWheelWorldPoint, wet: number) => {
    const idx = sprayCursor;
    sprayCursor = (sprayCursor + 1) % MAX_SPRAY;
    totalSprayPuffsSpawned += 1;
    seedCounter += 0.37;

    const r1 = Math.sin(seedCounter * 91.3) * 0.5 + 0.5;
    const r2 = Math.sin(seedCounter * 47.1 + 2.1) * 0.5 + 0.5;
    const r3 = Math.sin(seedCounter * 123.7 + 4.3) * 0.5 + 0.5;

    const speed = Math.min(28, Math.abs(wheel.speedMps));
    const speedDir = wheel.speedMps >= 0 ? -1 : 1; // backward relative to motion
    const backX = wheel.fwdX * speedDir;
    const backZ = wheel.fwdZ * speedDir;
    const sideX = -backZ;
    const sideZ = backX;
    const wScale = wheel.widthScale ?? 1.0;

    // Slight jitter across tire contact patch
    const latOffset = (r1 - 0.5) * 0.22 * wScale;
    sprayPos[idx * 3] = wheel.x + sideX * latOffset + backX * (0.18 + r2 * 0.22);
    sprayPos[idx * 3 + 1] = wheel.y + 0.08 + r3 * 0.14;
    sprayPos[idx * 3 + 2] = wheel.z + sideZ * latOffset + backZ * (0.18 + r2 * 0.22);

    const kickBack = (1.6 + speed * 0.34) * (0.75 + r1 * 0.45);
    const spread = (r2 - 0.5) * (0.65 + speed * 0.05) * wScale;
    const lift = (0.75 + speed * 0.085) * (0.6 + r3 * 0.6) * (wheel.isRear === false ? 0.6 : 1.0);

    sprayVel[idx * 3] = backX * kickBack + sideX * spread;
    sprayVel[idx * 3 + 1] = lift;
    sprayVel[idx * 3 + 2] = backZ * kickBack + sideZ * spread;

    sprayGroundY[idx] = wheel.y;
    sprayAge[idx] = 0;
    sprayLife[idx] = 0.44 + r3 * 0.28 + Math.min(0.22, speed * 0.012);
    sprayStartScale[idx] = (0.24 + 0.12 * wet) * Math.max(0.7, wScale * 0.85);
    sprayEndScale[idx] = (0.95 + 0.65 * wet + speed * 0.04) * Math.max(0.75, wScale * 0.9);
    sprayRot[idx] = r1 * Math.PI * 2;
  };

  const spawnTireSprayBurst = (wheel: TireWheelWorldPoint, dt: number, wetness: number) => {
    const rate = computeWheelSprayEmissionRate(
      wheel.speedMps,
      wetness,
      wheel.widthScale ?? 1.0,
      wheel.isRear !== false
    );
    if (rate <= 0) return;

    // Fractional accumulator per rounded wheel coordinate so multiple vehicles emit cleanly
    const key = `${Math.round(wheel.x * 2)}_${Math.round(wheel.z * 2)}_${wheel.isRear === false ? 0 : 1}`;
    const prev = emissionAccumByKey.get(key) ?? 0;
    const next = Math.min(3.5, prev + rate * Math.max(0, Math.min(0.1, dt)));
    const emitCount = Math.floor(next);
    emissionAccumByKey.set(key, next - emitCount);
    if (emissionAccumByKey.size > 160) emissionAccumByKey.clear();

    for (let i = 0; i < emitCount; i++) {
      emitOneSprayPuff(wheel, wetness);
    }

    // Add occasional crisp side droplets from fast wheels
    if (emitCount > 0 && Math.abs(wheel.speedMps) > 2.2) {
      const idx = dropCursor;
      dropCursor = (dropCursor + 1) % MAX_DROPS;
      const speedDir = wheel.speedMps >= 0 ? -1 : 1;
      const bx = wheel.fwdX * speedDir;
      const bz = wheel.fwdZ * speedDir;
      const sx = -bz;
      const sz = bx;
      const r = Math.sin((seedCounter + iRandomOffset(idx)) * 37.7);
      dropPos[idx * 3] = wheel.x + bx * 0.22;
      dropPos[idx * 3 + 1] = wheel.y + 0.08;
      dropPos[idx * 3 + 2] = wheel.z + bz * 0.22;
      dropVel[idx * 3] = bx * (1.8 + Math.abs(wheel.speedMps) * 0.22) + sx * r * 0.85;
      dropVel[idx * 3 + 1] = 0.85 + Math.abs(r) * 1.15;
      dropVel[idx * 3 + 2] = bz * (1.8 + Math.abs(wheel.speedMps) * 0.22) + sz * r * 0.85;
      dropGroundY[idx] = wheel.y;
      dropAge[idx] = 0;
      dropLife[idx] = 0.36;
      dropScale[idx] = 0.026 + wetness * 0.015;
    }
  };

  function iRandomOffset(i: number): number {
    return (i % 13) * 0.41;
  }

  let activeDrops = 0;
  let activeRings = 0;
  let activeSprayPuffs = 0;

  const update = (dt: number, camera: THREE.Camera) => {
    const safeDt = Math.max(0, Math.min(0.06, dt));
    let dropsLive = 0;
    let ringsLive = 0;
    let sprayLive = 0;

    // 1. Update radial droplets (stretched along velocity vector)
    for (let i = 0; i < MAX_DROPS; i++) {
      const life = dropLife[i];
      if (life <= 0) continue;
      const age = dropAge[i] + safeDt;
      if (age >= life) {
        dropLife[i] = 0;
        _dummyMat.makeScale(0, 0, 0);
        dropMesh.setMatrixAt(i, _dummyMat);
        continue;
      }
      dropAge[i] = age;
      dropsLive++;

      const drag = Math.exp(-1.8 * safeDt);
      const vx = dropVel[i * 3] * drag;
      const vy = dropVel[i * 3 + 1] - GRAVITY_MPS2 * safeDt;
      const vz = dropVel[i * 3 + 2] * drag;
      dropVel[i * 3] = vx;
      dropVel[i * 3 + 1] = vy;
      dropVel[i * 3 + 2] = vz;

      const x = dropPos[i * 3] + vx * safeDt;
      const z = dropPos[i * 3 + 2] + vz * safeDt;
      const y = Math.max(dropGroundY[i] + 0.01, dropPos[i * 3 + 1] + vy * safeDt);
      dropPos[i * 3] = x;
      dropPos[i * 3 + 1] = y;
      dropPos[i * 3 + 2] = z;

      const t = age / life;
      const fade = Math.max(0, 1 - t * t);
      const baseS = dropScale[i] * fade;
      const speedLen = Math.hypot(vx, vy, vz);

      _dummyPos.set(x, y, z);
      if (speedLen > 0.25) {
        _dir.set(vx / speedLen, vy / speedLen, vz / speedLen);
        _dummyQuat.setFromUnitVectors(_up, _dir);
        _dummyScale.set(baseS * 0.72, baseS * (1.2 + Math.min(2.2, speedLen * 0.45)), baseS * 0.72);
      } else {
        _dummyQuat.identity();
        _dummyScale.setScalar(baseS);
      }
      _dummyMat.compose(_dummyPos, _dummyQuat, _dummyScale);
      dropMesh.setMatrixAt(i, _dummyMat);
    }
    dropMesh.instanceMatrix.needsUpdate = true;

    // 2. Update ground ripple rings (expanding flat ring fading out smoothly)
    for (let i = 0; i < MAX_RINGS; i++) {
      const life = ringLife[i];
      if (life <= 0) continue;
      const age = ringAge[i] + safeDt;
      if (age >= life) {
        ringLife[i] = 0;
        _dummyMat.makeScale(0, 0, 0);
        ringMesh.setMatrixAt(i, _dummyMat);
        continue;
      }
      ringAge[i] = age;
      ringsLive++;

      const t = age / life;
      const easeOut = 1 - (1 - t) * (1 - t);
      const radius = 0.09 + easeOut * ringMaxR[i];
      const thicknessY = Math.max(0.15, 1 - t);

      _dummyPos.set(ringPos[i * 3], ringPos[i * 3 + 1], ringPos[i * 3 + 2]);
      _dummyQuat.identity();
      _dummyScale.set(radius, thicknessY, radius);
      _dummyMat.compose(_dummyPos, _dummyQuat, _dummyScale);
      ringMesh.setMatrixAt(i, _dummyMat);
    }
    ringMesh.instanceMatrix.needsUpdate = true;

    // 3. Update billboarding tire spray mist plumes
    const camQuat = camera.quaternion;
    for (let i = 0; i < MAX_SPRAY; i++) {
      const life = sprayLife[i];
      if (life <= 0) continue;
      const age = sprayAge[i] + safeDt;
      if (age >= life) {
        sprayLife[i] = 0;
        _dummyMat.makeScale(0, 0, 0);
        sprayMesh.setMatrixAt(i, _dummyMat);
        continue;
      }
      sprayAge[i] = age;
      sprayLive++;

      const drag = Math.exp(-2.6 * safeDt);
      const vx = sprayVel[i * 3] * drag;
      const vy = sprayVel[i * 3 + 1] - GRAVITY_MPS2 * 0.16 * safeDt;
      const vz = sprayVel[i * 3 + 2] * drag;
      sprayVel[i * 3] = vx;
      sprayVel[i * 3 + 1] = vy;
      sprayVel[i * 3 + 2] = vz;

      const x = sprayPos[i * 3] + vx * safeDt;
      const z = sprayPos[i * 3 + 2] + vz * safeDt;
      const y = Math.max(sprayGroundY[i] + 0.08, sprayPos[i * 3 + 1] + vy * safeDt);
      sprayPos[i * 3] = x;
      sprayPos[i * 3 + 1] = y;
      sprayPos[i * 3 + 2] = z;

      const t = age / life;
      const sizeLerp =
        sprayStartScale[i] + (sprayEndScale[i] - sprayStartScale[i]) * (1 - (1 - t) * (1 - t));
      const fade = Math.sin(Math.min(1, t) * Math.PI * 0.85) * (1 - t * 0.72);
      const finalScale = Math.max(0.01, sizeLerp * Math.max(0.18, fade));

      _dummyPos.set(x, y, z);
      _spinQuat.setFromAxisAngle(_zAxis, sprayRot[i] + t * 0.7);
      _dummyQuat.copy(camQuat).multiply(_spinQuat);
      _dummyScale.set(finalScale * 1.15, finalScale * 0.92, 1);
      _dummyMat.compose(_dummyPos, _dummyQuat, _dummyScale);
      sprayMesh.setMatrixAt(i, _dummyMat);
    }
    sprayMesh.instanceMatrix.needsUpdate = true;

    activeDrops = dropsLive;
    activeRings = ringsLive;
    activeSprayPuffs = sprayLive;
  };

  const dispose = () => {
    scene.remove(group);
    dropGeo.dispose();
    dropMat.dispose();
    ringGeo.dispose();
    ringMat.dispose();
    sprayGeo.dispose();
    sprayMat.dispose();
    sprayTex?.dispose();
  };

  return {
    group,
    spawnFootstepRing,
    spawnTireSprayBurst,
    update,
    getStats: () => ({
      activeDrops,
      activeRings,
      activeSprayPuffs,
      totalFootstepRingsSpawned,
      totalSprayPuffsSpawned,
    }),
    dispose,
  };
}
