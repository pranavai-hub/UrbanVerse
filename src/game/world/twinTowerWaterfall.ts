import * as THREE from 'three';
import {
  LAGOON_REFLECTION_EXCLUDED_LAYER,
  LAGOON_WATER_CONSTANTS,
} from './unifiedWaterEngine';
import {
  buildTowerReflectiveWindows,
  createSharedWindowGlassMaterial,
} from './reflectiveWindowGlass';

export const WATERFALL_HEIGHT_M = 120.0;
export const WATERFALL_GRAVITY_MPS2 = 9.8;
export const WATERFALL_TERMINAL_SPEED_MPS = 25.0;
export const WATERFALL_DESKTOP_DROP_COUNT = 40_000;
export const WATERFALL_MOBILE_DROP_COUNT = 8_000;
export const WATERFALL_MIST_SPRITE_COUNT = 1_500;
export const WATERFALL_MIST_OPACITY = 0.05;
export const WATERFALL_MIST_GROUND_FADE_M = 4.5;
export const WATERFALL_WIDTH_M = 24.0;
export const WATERFALL_TOWER_HEIGHT_M = 130.0;
export const WATERFALL_TOWER_GAP_M = 28.0;

/** Open calm-lagoon site just east of the Vice Bay promenade, clear of existing buildings and the pier. */
export const WATERFALL_SITE = {
  x: 112.0,
  z: -76.0,
  groundY: LAGOON_WATER_CONSTANTS.waterSurfaceY,
  rotationY: -Math.PI * 0.34, // angled toward the promenade, main spawn & lagoon overlook
} as const;

export interface WaterfallBallistics {
  gravityMps2: number;
  terminalSpeedMps: number;
  heightM: number;
  timeToTerminalS: number;
  distToTerminalM: number;
  totalFallDurationS: number;
}

export interface WaterfallStats {
  heightM: number;
  dropCount: number;
  mistCount: number;
  drawCallsForParticles: number;
  isPhone: boolean;
  gravityMps2: number;
  terminalSpeedMps: number;
  totalFallDurationS: number;
  mistOpacity: number;
  depthWrite: boolean;
  blending: 'normal';
  position: { x: number; y: number; z: number };
  windowGlass?: {
    totalPanels: number;
    litCurtainLampPanels: number;
    maxAppliedTiltDeg: number;
    roughness: number;
    metalness: number;
    colorHex: string;
    envMapIntensity: number;
    hasEnvMap: boolean;
  };
}

export function resolveWaterfallDropCount(isPhone: boolean): number {
  return isPhone ? WATERFALL_MOBILE_DROP_COUNT : WATERFALL_DESKTOP_DROP_COUNT;
}

/**
 * Analytic gravity fall with terminal velocity clamp:
 * - Accelerates at 9.8 m/s² from rest until hitting 25 m/s (~2.55 s, ~31.89 m drop).
 * - Continues at 25 m/s for the remaining fall distance.
 */
export function computeWaterfallBallistics(
  heightM = WATERFALL_HEIGHT_M,
  gravityMps2 = WATERFALL_GRAVITY_MPS2,
  terminalSpeedMps = WATERFALL_TERMINAL_SPEED_MPS
): WaterfallBallistics {
  const g = Math.max(0.1, gravityMps2);
  const vt = Math.max(0.1, terminalSpeedMps);
  const h = Math.max(1.0, heightM);
  const timeToTerminalS = vt / g;
  const distToTerminalM = 0.5 * g * timeToTerminalS * timeToTerminalS;

  const totalFallDurationS =
    h <= distToTerminalM
      ? Math.sqrt((2 * h) / g)
      : timeToTerminalS + (h - distToTerminalM) / vt;

  return {
    gravityMps2: g,
    terminalSpeedMps: vt,
    heightM: h,
    timeToTerminalS,
    distToTerminalM,
    totalFallDurationS,
  };
}

/** Evaluates drop fall distance (m) and downward speed (m/s) at time `t` seconds. */
export function evaluateWaterfallDropKinematics(
  ageSeconds: number,
  ballistics: WaterfallBallistics = computeWaterfallBallistics()
): { dropMeters: number; speedMps: number } {
  const t = Math.max(0, ageSeconds);
  if (t <= ballistics.timeToTerminalS) {
    return {
      dropMeters: 0.5 * ballistics.gravityMps2 * t * t,
      speedMps: ballistics.gravityMps2 * t,
    };
  }
  const extraT = t - ballistics.timeToTerminalS;
  return {
    dropMeters: ballistics.distToTerminalM + ballistics.terminalSpeedMps * extraT,
    speedMps: ballistics.terminalSpeedMps,
  };
}

/** Deterministic PRNG so layout is reproducible and flicker-free across sessions. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Generates a soft radial mist puff texture with zero hard border. */
function createSoftMistTexture(size = 128): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size * 0.5;
    const cy = size * 0.5;
    ctx.clearRect(0, 0, size, size);
    const grad = ctx.createRadialGradient(cx, cy, size * 0.04, cx, cy, size * 0.49);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    grad.addColorStop(0.32, 'rgba(244, 249, 252, 0.72)');
    grad.addColorStop(0.66, 'rgba(228, 239, 247, 0.24)');
    grad.addColorStop(1.0, 'rgba(220, 235, 245, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/** Generates architectural concrete mullion/spandrel framing texture for the twin towers (real glass & interiors sit in the bays). */
function createTwinTowerFacadeTexture(maxAnisotropy = 8): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const w = 256;
  const h = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const cCtx = colorCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rCtx = roughCanvas.getContext('2d');

  if (cCtx && rCtx) {
    // Pale warm architectural concrete frame
    cCtx.fillStyle = '#c8c3ba';
    cCtx.fillRect(0, 0, w, h);
    rCtx.fillStyle = '#d8d8d8'; // matte concrete (~0.85)
    rCtx.fillRect(0, 0, w, h);

    // Subtle concrete horizontal slab joints & tonal variation
    const rows = 14;
    const cellH = h / rows;
    for (let r = 0; r < rows; r++) {
      cCtx.fillStyle = r % 2 === 0 ? 'rgba(170,165,155,0.28)' : 'rgba(215,210,202,0.18)';
      cCtx.fillRect(0, r * cellH, w, cellH);
      cCtx.fillStyle = '#b4aea3';
      cCtx.fillRect(0, r * cellH, w, 4);
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1, 2);
  map.anisotropy = Math.min(8, maxAnisotropy);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(1, 2);
  roughnessMap.anisotropy = Math.min(8, maxAnisotropy);

  return { map, roughnessMap };
}

export const WATERFALL_DROP_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uHeightM;
  uniform float uGravity;
  uniform float uTerminalSpeed;
  uniform float uCycleDuration;
  uniform float uDropWidthScale;
  uniform float uCameraPosLocalY;

  attribute vec4 aSeed;   // x: startTimeOffset, y: lateralX, z: depthZ, w: baseSize
  attribute vec4 aMotion; // x: speedJitter, y: driftVelX, z: driftVelZ, w: tintSeed

  varying vec2 vUv;
  varying float vAlpha;
  varying float vSpeedNorm;
  varying float vTintSeed;
  varying float vFogDepth;

  void main() {
    vUv = uv;
    vTintSeed = aMotion.w;

    float age = mod(uTime + aSeed.x, uCycleDuration);
    float g = uGravity;
    float vt = uTerminalSpeed * (0.94 + aMotion.x * 0.14);
    float tTerminal = vt / g;
    float yTerminal = 0.5 * g * tTerminal * tTerminal;

    float dropDist;
    float speed;
    if (age <= tTerminal) {
      dropDist = 0.5 * g * age * age;
      speed = g * age;
    } else {
      float extraT = age - tTerminal;
      dropDist = yTerminal + vt * extraT;
      speed = vt;
    }

    float yPos = uHeightM - dropDist;
    // Slight parabolic outward spill from the spillway lip + gentle spray spread
    float spillT = clamp(age / 1.4, 0.0, 1.0);
    float spread = 0.18 * age * age * 0.08 + age * 0.28;
    vec3 center = vec3(
      aSeed.y + aMotion.y * spread,
      yPos,
      aSeed.z + (0.65 * age + 0.15 * spillT * spillT) + aMotion.z * spread
    );

    // Velocity-stretched vertical streak aligned with gravity direction
    float speedNorm = clamp(speed / max(1.0, uTerminalSpeed), 0.0, 1.15);
    vSpeedNorm = speedNorm;

    float width = aSeed.w * uDropWidthScale;
    float lengthM = width * (1.25 + speed * 0.26);

    // Cylindrical vertical billboard: streak stays upright along fall axis while facing camera horizontally
    vec3 camLocal = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
    vec3 toCamXZ = camLocal - center;
    toCamXZ.y = 0.0;
    float toCamLen = length(toCamXZ);
    vec3 rightDir = (toCamLen > 0.001) ? normalize(vec3(toCamXZ.z, 0.0, -toCamXZ.x)) : vec3(1.0, 0.0, 0.0);

    vec3 fallDir = normalize(vec3(aMotion.y * 0.03, -1.0, 0.05 + aMotion.z * 0.03));
    vec3 vertexPos = center
      + rightDir * (position.x * width)
      + (-fallDir) * (position.y * lengthM);

    // Fade gently at top lip and right as fast streaks plunge into the base mist cloud
    float topFade = smoothstep(0.0, 0.85, dropDist);
    float bottomFade = smoothstep(0.0, 1.4, yPos);
    float overMask = step(0.0, yPos) * step(-0.5, dropDist);
    // Slightly thinner per-pixel alpha at peak stretch so overlapping sheet reads silky, never solid white
    float stretchFade = mix(0.62, 0.42, speedNorm);
    vAlpha = topFade * bottomFade * overMask * stretchFade;

    vec4 mvPos = modelViewMatrix * vec4(vertexPos, 1.0);
    vFogDepth = -mvPos.z;
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const WATERFALL_DROP_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uSunColor;
  uniform vec3 uAmbientColor;
  uniform vec3 uFogColor;
  uniform float uFogDensity;

  varying vec2 vUv;
  varying float vAlpha;
  varying float vSpeedNorm;
  varying float vTintSeed;
  varying float vFogDepth;

  void main() {
    // Tapered teardrop / motion-streak shape
    vec2 p = vUv * 2.0 - 1.0;
    float rx = p.x * (1.0 + max(0.0, -p.y) * 0.45);
    float distSq = rx * rx + p.y * p.y * 0.92;
    float mask = smoothstep(1.0, 0.14, distSq);
    float alpha = mask * vAlpha;
    if (alpha < 0.01) discard;

    // Aerated whitewater foam brighter at fast turbulent speeds, cool blue-teal in slower upper ribbons
    vec3 slowCol = vec3(0.68, 0.83, 0.88);
    vec3 fastCol = vec3(0.95, 0.97, 0.99);
    vec3 baseWater = mix(slowCol, fastCol, clamp(vSpeedNorm * 0.85 + vTintSeed * 0.2, 0.0, 1.0));
    vec3 lit = baseWater * (uAmbientColor * 0.58 + uSunColor * 0.56);

    float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
    vec3 finalCol = mix(lit, uFogColor, clamp(fogFactor, 0.0, 1.0));

    gl_FragColor = vec4(finalCol, alpha);
  }
`;

export const WATERFALL_MIST_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uGroundY;
  uniform float uMistOpacity;
  uniform float uGroundFadeM;

  attribute vec4 aMistSeed;   // x: startTimeOffset, y: lifeSeconds, z: startX, w: startZ
  attribute vec4 aMistMotion; // x: dirX, y: dirZ, z: outwardSpeed, w: baseSize

  varying vec2 vUv;
  varying float vAlpha;
  varying float vWorldY;
  varying float vFogDepth;

  void main() {
    vUv = uv;

    float life = max(2.0, aMistSeed.y);
    float age = mod(uTime + aMistSeed.x, life);
    float tNorm = age / life;

    // Outward radial drift across the lagoon surface + soft billowing rise
    float radialDist = aMistMotion.z * age;
    float rise = 0.8 + 4.8 * pow(tNorm, 0.72) + 0.55 * sin(uTime * 0.4 + aMistSeed.x);
    float size = aMistMotion.w * (0.72 + 1.15 * tNorm);

    vec3 center = vec3(
      aMistSeed.z + aMistMotion.x * radialDist,
      rise,
      aMistSeed.w + aMistMotion.y * radialDist
    );

    // Full camera-facing billboard for volumetric soft mist puffs
    vec3 rightDir = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vec3 upDir = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    vec3 vertexPos = center
      + rightDir * (position.x * size)
      + upDir * (position.y * size);

    vec4 worldPos = modelMatrix * vec4(vertexPos, 1.0);
    vWorldY = worldPos.y;

    float fadeIn = smoothstep(0.0, 0.16, tNorm);
    float fadeOut = 1.0 - smoothstep(0.55, 1.0, tNorm);
    float groundFade = smoothstep(0.0, max(0.5, uGroundFadeM), max(0.0, vWorldY - uGroundY));

    vAlpha = uMistOpacity * fadeIn * fadeOut * groundFade;

    vec4 mvPos = viewMatrix * worldPos;
    vFogDepth = -mvPos.z;
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const WATERFALL_MIST_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uMistMap;
  uniform vec3 uSunColor;
  uniform vec3 uAmbientColor;
  uniform vec3 uFogColor;
  uniform float uFogDensity;

  varying vec2 vUv;
  varying float vAlpha;
  varying float vWorldY;
  varying float vFogDepth;

  void main() {
    float puff = texture2D(uMistMap, vUv).a;
    float alpha = puff * vAlpha;
    if (alpha < 0.001) discard;

    vec3 mistBase = vec3(0.93, 0.95, 0.97) * (uAmbientColor * 0.56 + uSunColor * 0.54);
    float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
    vec3 finalCol = mix(mistBase, uFogColor, clamp(fogFactor, 0.0, 1.0));

    gl_FragColor = vec4(finalCol, alpha);
  }
`;

export interface TwinTowerWaterfallOptions {
  isPhone?: boolean;
  heightM?: number;
  maxAnisotropy?: number;
  position?: { x: number; y: number; z: number };
  rotationY?: number;
  includeTowers?: boolean;
  sharedGlassMaterial?: THREE.MeshStandardMaterial;
  envMap?: THREE.Texture | null;
}

export interface TwinTowerWaterfallController {
  group: THREE.Group;
  dropsMesh: THREE.Mesh;
  mistMesh: THREE.Mesh;
  glassMaterial: THREE.MeshStandardMaterial;
  setWindowEnvMap: (envMap: THREE.Texture | null) => void;
  setPhoneMode: (isPhone: boolean) => void;
  update: (
    elapsedSeconds: number,
    lighting?: {
      sunColorHex?: number;
      ambientColorHex?: number;
      fogColorHex?: number;
      fogDensity?: number;
    }
  ) => void;
  getStats: () => WaterfallStats;
  dispose: () => void;
}

/**
 * Builds the 120 m twin-tower waterfall landmark:
 * - Two 130 m glass-and-concrete towers flanking a 28 m canyon with a 120 m spillway channel.
 * - Single instanced GPU draw call for 40,000 drops (8,000 on phones) accelerating under 9.8 m/s²
 *   up to 25 m/s terminal velocity and stretching with speed.
 * - Single instanced GPU draw call for 1,500 large soft mist sprites at the base (5% opacity,
 *   drifting outward, fading softly where they meet the ground/water).
 */
export function createTwinTowerWaterfall(
  options: TwinTowerWaterfallOptions = {}
): TwinTowerWaterfallController {
  const heightM = options.heightM ?? WATERFALL_HEIGHT_M;
  const maxAnisotropy = options.maxAnisotropy ?? 8;
  const pos = options.position ?? {
    x: WATERFALL_SITE.x,
    y: WATERFALL_SITE.groundY,
    z: WATERFALL_SITE.z,
  };
  const rotationY = options.rotationY ?? WATERFALL_SITE.rotationY;
  const includeTowers = options.includeTowers ?? true;
  let isPhone = Boolean(options.isPhone);

  const ballistics = computeWaterfallBallistics(heightM);
  const group = new THREE.Group();
  group.name = 'twin_tower_waterfall_landmark';
  group.position.set(pos.x, pos.y, pos.z);
  group.rotation.y = rotationY;

  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];
  const disposableTexs: THREE.Texture[] = [];
  const ownsGlassMaterial = !options.sharedGlassMaterial;
  const glassMaterial =
    options.sharedGlassMaterial ?? createSharedWindowGlassMaterial(options.envMap ?? null);
  if (ownsGlassMaterial) disposableMats.push(glassMaterial);

  let windowSystem: ReturnType<typeof buildTowerReflectiveWindows> | null = null;

  if (includeTowers) {
    const facade = createTwinTowerFacadeTexture(maxAnisotropy);
    disposableTexs.push(facade.map, facade.roughnessMap);

    const towerMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: facade.map,
      roughnessMap: facade.roughnessMap,
      roughness: 0.78,
      metalness: 0.14,
    });
    const stoneTrimMat = new THREE.MeshStandardMaterial({
      color: 0xbfb8ac,
      roughness: 0.84,
      metalness: 0.04,
    });
    const spillwayWaterMat = new THREE.MeshStandardMaterial({
      color: 0x3b969c,
      roughness: 0.18,
      metalness: 0.08,
    });
    disposableMats.push(towerMat, stoneTrimMat, spillwayWaterMat);

    const towerW = 16;
    const towerD = 16;
    const towerH = Math.max(heightM + 10, WATERFALL_TOWER_HEIGHT_M);
    const halfSpan = WATERFALL_TOWER_GAP_M * 0.5 + towerW * 0.5;

    const towerGeo = new THREE.BoxGeometry(towerW, towerH, towerD);
    const capGeo = new THREE.BoxGeometry(towerW + 1.2, 2.4, towerD + 1.2);
    const plinthGeo = new THREE.BoxGeometry(towerW + 3.0, 5.0, towerD + 3.0);
    disposableGeos.push(towerGeo, capGeo, plinthGeo);

    for (const side of [-1, 1] as const) {
      const tx = side * halfSpan;
      const tower = new THREE.Mesh(towerGeo, towerMat);
      tower.name = side < 0 ? 'waterfall_tower_west' : 'waterfall_tower_east';
      tower.position.set(tx, towerH * 0.5 - 2.0, -4.0);
      tower.castShadow = true;
      tower.receiveShadow = true;
      group.add(tower);

      const cap = new THREE.Mesh(capGeo, stoneTrimMat);
      cap.position.set(tx, towerH - 0.8, -4.0);
      cap.castShadow = true;
      cap.receiveShadow = true;
      group.add(cap);

      const plinth = new THREE.Mesh(plinthGeo, stoneTrimMat);
      plinth.position.set(tx, 0.5, -4.0);
      plinth.castShadow = true;
      plinth.receiveShadow = true;
      group.add(plinth);
    }

    // Real sky-reflective glass panes (single shared material, <=0.3° tilted normals) + 1-in-5 curtains & warm lamps
    windowSystem = buildTowerReflectiveWindows(
      glassMaterial,
      {
        towerWidthM: towerW,
        towerHeightM: towerH,
        towerDepthM: towerD,
        towerOffsets: [
          { x: -halfSpan, y: towerH * 0.5 - 2.0, z: -4.0 },
          { x: halfSpan, y: towerH * 0.5 - 2.0, z: -4.0 },
        ],
        columns: 4,
        rows: 30,
        mullionFracX: 0.14,
        spandrelFracY: 0.22,
        maxTiltDeg: 0.3,
        litRatio: 0.2,
      },
      maxAnisotropy
    );
    group.add(windowSystem.interiorMesh);
    group.add(windowSystem.glassMesh);

    // Elevated sky-canal spillway bridge right at heightM (120 m) between the two towers
    const bridgeGeo = new THREE.BoxGeometry(WATERFALL_TOWER_GAP_M + 2.0, 3.2, 10.0);
    const bridgeDeck = new THREE.Mesh(bridgeGeo, stoneTrimMat);
    bridgeDeck.name = 'waterfall_spillway_bridge';
    bridgeDeck.position.set(0, heightM - 1.6, -2.5);
    bridgeDeck.castShadow = true;
    bridgeDeck.receiveShadow = true;
    group.add(bridgeDeck);

    const lipGeo = new THREE.BoxGeometry(WATERFALL_WIDTH_M + 1.2, 1.0, 3.0);
    const lipMesh = new THREE.Mesh(lipGeo, stoneTrimMat);
    lipMesh.name = 'waterfall_spillway_lip';
    lipMesh.position.set(0, heightM - 0.5, 1.2);
    group.add(lipMesh);

    const basinTopGeo = new THREE.PlaneGeometry(WATERFALL_WIDTH_M, 7.5);
    const basinTop = new THREE.Mesh(basinTopGeo, spillwayWaterMat);
    basinTop.rotation.x = -Math.PI / 2;
    basinTop.position.set(0, heightM + 0.05, -2.0);
    basinTop.userData.excludeFromGtao = true;
    group.add(basinTop);
    disposableGeos.push(bridgeGeo, lipGeo, basinTopGeo);
  }

  // --- 1. GPU INSTANCED WATERFALL DROPS (40,000 desktop / 8,000 phone in ONE draw call) ---
  const rng = mulberry32(0x7a1f3d2b);
  const maxDrops = WATERFALL_DESKTOP_DROP_COUNT;
  const baseQuad = new THREE.PlaneGeometry(1, 1);
  const dropGeo = new THREE.InstancedBufferGeometry();
  dropGeo.index = baseQuad.index;
  dropGeo.setAttribute('position', baseQuad.getAttribute('position').clone());
  dropGeo.setAttribute('uv', baseQuad.getAttribute('uv').clone());
  baseQuad.dispose();

  const seedArr = new Float32Array(maxDrops * 4);
  const motionArr = new Float32Array(maxDrops * 4);
  for (let i = 0; i < maxDrops; i++) {
    const startTimeOffset = rng() * ballistics.totalFallDurationS;
    // Slight ribbon clustering across the 24 m lip for natural curtain streaks
    const rawU = rng();
    const curtainCluster = Math.sin(rawU * Math.PI * 10.0) * 0.015;
    const lateralX = (rawU - 0.5 + curtainCluster) * WATERFALL_WIDTH_M;
    const depthZ = (rng() - 0.5) * 1.45;
    const baseSize = 0.14 + rng() * 0.18;

    seedArr[i * 4 + 0] = startTimeOffset;
    seedArr[i * 4 + 1] = lateralX;
    seedArr[i * 4 + 2] = depthZ;
    seedArr[i * 4 + 3] = baseSize;

    motionArr[i * 4 + 0] = rng() - 0.5; // terminal speed jitter
    motionArr[i * 4 + 1] = (rng() - 0.5) * 0.55; // keep streaks cleanly inside the 28 m canyon between towers
    motionArr[i * 4 + 2] = rng() * 1.45; // forward Z arc spread
    motionArr[i * 4 + 3] = rng(); // tint seed
  }

  dropGeo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seedArr, 4));
  dropGeo.setAttribute('aMotion', new THREE.InstancedBufferAttribute(motionArr, 4));
  dropGeo.instanceCount = resolveWaterfallDropCount(isPhone);
  dropGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, heightM * 0.5, 2.0), heightM * 0.72);
  disposableGeos.push(dropGeo);

  const dropMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0.0 },
      uHeightM: { value: heightM },
      uGravity: { value: ballistics.gravityMps2 },
      uTerminalSpeed: { value: ballistics.terminalSpeedMps },
      uCycleDuration: { value: ballistics.totalFallDurationS },
      uDropWidthScale: { value: isPhone ? 1.55 : 1.0 },
      uSunColor: { value: new THREE.Color(0xffd2a1) },
      uAmbientColor: { value: new THREE.Color(0x9bc4f0) },
      uFogColor: { value: new THREE.Color(0xb4cbe4) },
      uFogDensity: { value: 0.0011 },
    },
    vertexShader: WATERFALL_DROP_VERTEX_SHADER,
    fragmentShader: WATERFALL_DROP_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: THREE.NormalBlending,
    side: THREE.DoubleSide,
  });
  dropMat.userData.excludeFromGtao = true;
  disposableMats.push(dropMat);

  const dropsMesh = new THREE.Mesh(dropGeo, dropMat);
  dropsMesh.name = 'waterfall_gpu_drops';
  dropsMesh.frustumCulled = true;
  dropsMesh.renderOrder = 4;
  dropsMesh.userData.excludeFromGtao = true;
  dropsMesh.layers.set(LAGOON_REFLECTION_EXCLUDED_LAYER);
  group.add(dropsMesh);

  // --- 2. 1,500 LARGE SOFT MIST SPRITES AT BASE (5% opacity, drifting outward, soft ground fade) ---
  const mistRng = mulberry32(0x1b4e9c77);
  const mistQuad = new THREE.PlaneGeometry(1, 1);
  const mistGeo = new THREE.InstancedBufferGeometry();
  mistGeo.index = mistQuad.index;
  mistGeo.setAttribute('position', mistQuad.getAttribute('position').clone());
  mistGeo.setAttribute('uv', mistQuad.getAttribute('uv').clone());
  mistQuad.dispose();

  const mistSeedArr = new Float32Array(WATERFALL_MIST_SPRITE_COUNT * 4);
  const mistMotionArr = new Float32Array(WATERFALL_MIST_SPRITE_COUNT * 4);
  for (let i = 0; i < WATERFALL_MIST_SPRITE_COUNT; i++) {
    const life = 6.5 + mistRng() * 5.5;
    const startOffset = mistRng() * life;
    const startX = (mistRng() - 0.5) * (WATERFALL_WIDTH_M + 4.0);
    const startZ = 2.0 + (mistRng() - 0.5) * 4.5;

    const angle = mistRng() * Math.PI * 2;
    const dirX = Math.cos(angle);
    // Bias mist outward across open lagoon (+Z slightly stronger than -Z behind towers)
    const dirZ = Math.sin(angle) * 0.72 + 0.36;
    const dirLen = Math.hypot(dirX, dirZ) || 1;
    const outwardSpeed = 2.2 + mistRng() * 3.8;
    const baseSize = 11.0 + mistRng() * 13.0;

    mistSeedArr[i * 4 + 0] = startOffset;
    mistSeedArr[i * 4 + 1] = life;
    mistSeedArr[i * 4 + 2] = startX;
    mistSeedArr[i * 4 + 3] = startZ;

    mistMotionArr[i * 4 + 0] = dirX / dirLen;
    mistMotionArr[i * 4 + 1] = dirZ / dirLen;
    mistMotionArr[i * 4 + 2] = outwardSpeed;
    mistMotionArr[i * 4 + 3] = baseSize;
  }

  mistGeo.setAttribute('aMistSeed', new THREE.InstancedBufferAttribute(mistSeedArr, 4));
  mistGeo.setAttribute('aMistMotion', new THREE.InstancedBufferAttribute(mistMotionArr, 4));
  mistGeo.instanceCount = WATERFALL_MIST_SPRITE_COUNT;
  mistGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 6.0, 4.0), 68.0);
  disposableGeos.push(mistGeo);

  const mistTex = createSoftMistTexture(128);
  disposableTexs.push(mistTex);

  const mistMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0.0 },
      uGroundY: { value: pos.y },
      uMistOpacity: { value: WATERFALL_MIST_OPACITY },
      uGroundFadeM: { value: WATERFALL_MIST_GROUND_FADE_M },
      uMistMap: { value: mistTex },
      uSunColor: { value: new THREE.Color(0xffd2a1) },
      uAmbientColor: { value: new THREE.Color(0x9bc4f0) },
      uFogColor: { value: new THREE.Color(0xb4cbe4) },
      uFogDensity: { value: 0.0011 },
    },
    vertexShader: WATERFALL_MIST_VERTEX_SHADER,
    fragmentShader: WATERFALL_MIST_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: THREE.NormalBlending,
    side: THREE.DoubleSide,
  });
  mistMat.userData.excludeFromGtao = true;
  disposableMats.push(mistMat);

  const mistMesh = new THREE.Mesh(mistGeo, mistMat);
  mistMesh.name = 'waterfall_base_mist';
  mistMesh.frustumCulled = true;
  mistMesh.renderOrder = 5;
  mistMesh.userData.excludeFromGtao = true;
  mistMesh.layers.set(LAGOON_REFLECTION_EXCLUDED_LAYER);
  group.add(mistMesh);

  return {
    group,
    dropsMesh,
    mistMesh,
    glassMaterial,
    setWindowEnvMap: (envMap: THREE.Texture | null) => {
      glassMaterial.envMap = envMap;
      glassMaterial.needsUpdate = true;
    },
    setPhoneMode: (phone: boolean) => {
      const next = Boolean(phone);
      if (next === isPhone) return;
      isPhone = next;
      dropGeo.instanceCount = resolveWaterfallDropCount(isPhone);
      dropMat.uniforms.uDropWidthScale.value = isPhone ? 1.55 : 1.0;
    },
    update: (elapsedSeconds, lighting) => {
      dropMat.uniforms.uTime.value = elapsedSeconds;
      mistMat.uniforms.uTime.value = elapsedSeconds;
      mistMat.uniforms.uGroundY.value = group.position.y;
      if (lighting) {
        if (lighting.sunColorHex !== undefined) {
          dropMat.uniforms.uSunColor.value.setHex(lighting.sunColorHex);
          mistMat.uniforms.uSunColor.value.setHex(lighting.sunColorHex);
        }
        if (lighting.ambientColorHex !== undefined) {
          dropMat.uniforms.uAmbientColor.value.setHex(lighting.ambientColorHex);
          mistMat.uniforms.uAmbientColor.value.setHex(lighting.ambientColorHex);
        }
        if (lighting.fogColorHex !== undefined) {
          dropMat.uniforms.uFogColor.value.setHex(lighting.fogColorHex);
          mistMat.uniforms.uFogColor.value.setHex(lighting.fogColorHex);
        }
        if (lighting.fogDensity !== undefined) {
          dropMat.uniforms.uFogDensity.value = lighting.fogDensity;
          mistMat.uniforms.uFogDensity.value = lighting.fogDensity;
        }
      }
    },
    getStats: () => ({
      heightM,
      dropCount: dropGeo.instanceCount,
      mistCount: mistGeo.instanceCount,
      drawCallsForParticles: 2, // 1 instanced draw call for drops + 1 instanced draw call for mist
      isPhone,
      gravityMps2: ballistics.gravityMps2,
      terminalSpeedMps: ballistics.terminalSpeedMps,
      totalFallDurationS: Number(ballistics.totalFallDurationS.toFixed(3)),
      mistOpacity: WATERFALL_MIST_OPACITY,
      depthWrite: false,
      blending: 'normal',
      position: {
        x: group.position.x,
        y: group.position.y,
        z: group.position.z,
      },
      windowGlass: windowSystem
        ? {
            totalPanels: windowSystem.totalPanels,
            litCurtainLampPanels: windowSystem.litCurtainLampPanels,
            maxAppliedTiltDeg: windowSystem.maxAppliedTiltDeg,
            roughness: glassMaterial.roughness,
            metalness: glassMaterial.metalness,
            colorHex: `#${glassMaterial.color.getHexString()}`,
            envMapIntensity: glassMaterial.envMapIntensity,
            hasEnvMap: Boolean(glassMaterial.envMap),
          }
        : undefined,
    }),
    dispose: () => {
      windowSystem?.dispose();
      for (const g of disposableGeos) g.dispose();
      for (const m of disposableMats) m.dispose();
      for (const t of disposableTexs) t.dispose();
    },
  };
}
