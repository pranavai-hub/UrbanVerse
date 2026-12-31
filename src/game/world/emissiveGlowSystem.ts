import * as THREE from 'three';

export interface BrakeLightInputs {
  isBraking: boolean;
  isReversing: boolean;
  isStoppedOrSlow: boolean;
  isParkedRunning: boolean;
  nightFactor?: number;
}

export interface BrakeLightState {
  intensity01: number;
  emissiveIntensity: number;
  flareOpacity: number;
  roadPoolOpacity: number;
  roadTintOpacity: number;
  pointLightIntensity: number;
}

export interface BrakeLightGlowAssembly {
  group: THREE.Group;
  flareMesh: THREE.Mesh;
  flareMat: THREE.MeshBasicMaterial;
  roadPoolMesh: THREE.Mesh;
  roadPoolMat: THREE.MeshBasicMaterial;
  roadTintMesh: THREE.Mesh;
  roadTintMat: THREE.MeshBasicMaterial;
  setIntensity: (intensity01: number) => void;
  applyState: (state: BrakeLightState) => void;
  dispose: () => void;
}

export interface ShopGlowAssembly {
  group: THREE.Group;
  haloMesh: THREE.Mesh;
  haloMat: THREE.MeshBasicMaterial;
  spillMesh: THREE.Mesh;
  spillMat: THREE.MeshBasicMaterial;
  setIntensity: (intensity01: number) => void;
  dispose: () => void;
}

function hexToRgb(hex: number): [number, number, number] {
  return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
}

function clampByte(v: number): number {
  return v <= 0 ? 0 : v >= 255 ? 255 : Math.round(v);
}

/**
 * Pure RGBA radial glow generator (peaking at center, falling smoothly to 0 at circle edge).
 */
export function buildRadialGlowRgba(
  size: number,
  innerHex: number,
  outerHex: number,
  falloffPower = 2.35
): Uint8Array {
  const safeSize = Math.max(8, Math.floor(size));
  const data = new Uint8Array(safeSize * safeSize * 4);
  const [ir, ig, ib] = hexToRgb(innerHex);
  const [or, og, ob] = hexToRgb(outerHex);
  const half = (safeSize - 1) * 0.5;

  for (let y = 0; y < safeSize; y++) {
    const ny = (y - half) / half;
    for (let x = 0; x < safeSize; x++) {
      const nx = (x - half) / half;
      const r = Math.hypot(nx, ny);
      const idx = (y * safeSize + x) * 4;
      if (r >= 1) {
        data[idx] = or;
        data[idx + 1] = og;
        data[idx + 2] = ob;
        data[idx + 3] = 0;
        continue;
      }
      const coreMix = Math.pow(Math.max(0, 1 - r), 3.1);
      const alpha = Math.pow(Math.max(0, 1 - r), falloffPower);
      data[idx] = clampByte(or + (ir - or) * coreMix);
      data[idx + 1] = clampByte(og + (ig - og) * coreMix);
      data[idx + 2] = clampByte(ob + (ib - ob) * coreMix);
      data[idx + 3] = clampByte(alpha * 255);
    }
  }
  return data;
}

/**
 * Pure RGBA wide horizontal brake light bar flare with twin lamp hotspots and soft red bloom.
 */
export function buildBrakeBarFlareRgba(width = 128, height = 64): Uint8Array {
  const w = Math.max(16, Math.floor(width));
  const h = Math.max(8, Math.floor(height));
  const data = new Uint8Array(w * h * 4);

  for (let y = 0; y < h; y++) {
    const ny = (y / (h - 1)) * 2 - 1;
    for (let x = 0; x < w; x++) {
      const nx = (x / (w - 1)) * 2 - 1;
      const idx = (y * w + x) * 4;

      // Soft pill core across horizontal bar + twin outer hotspots
      const barX = Math.max(0, Math.abs(nx) - 0.62) / 0.38;
      const barDist = Math.hypot(barX, ny / 0.92);
      const barGlow = barDist >= 1 ? 0 : Math.pow(1 - barDist, 2.2);

      const leftHot = Math.hypot((nx + 0.52) / 0.42, ny / 0.65);
      const rightHot = Math.hypot((nx - 0.52) / 0.42, ny / 0.65);
      const hotGlow =
        (leftHot >= 1 ? 0 : Math.pow(1 - leftHot, 2.6)) +
        (rightHot >= 1 ? 0 : Math.pow(1 - rightHot, 2.6));

      const edgeMask =
        Math.max(0, 1 - Math.pow(Math.abs(nx), 4.0)) *
        Math.max(0, 1 - Math.pow(Math.abs(ny), 2.8));

      const total = Math.min(1, (barGlow * 0.85 + hotGlow * 0.55) * edgeMask);
      const core = Math.pow(total, 2.4);

      data[idx] = clampByte(255);
      data[idx + 1] = clampByte(18 + core * 95);
      data[idx + 2] = clampByte(22 + core * 70);
      data[idx + 3] = clampByte(total * 255);
    }
  }
  return data;
}

/**
 * Pure RGBA elongated red asphalt light-bounce pool cast rearward behind braking lamps.
 * Row v=0 sits closest to the rear bumper; v=1 fades softly further back along the lane.
 */
export function buildRoadReddenPoolRgba(size = 128): Uint8Array {
  const s = Math.max(16, Math.floor(size));
  const data = new Uint8Array(s * s * 4);

  for (let y = 0; y < s; y++) {
    // v = 0 at bumper edge, 1 at far tail end of red wash
    const v = y / (s - 1);
    const vFade = v < 0.08 ? v / 0.08 : Math.pow(Math.max(0, 1 - (v - 0.08) / 0.92), 1.85);
    // Beam fans gently outward as it travels behind the car
    const halfSpread = 0.55 + v * 0.42;

    for (let x = 0; x < s; x++) {
      const u = (x / (s - 1)) * 2 - 1;
      const idx = (y * s + x) * 4;

      const lateralDist = Math.abs(u) / halfSpread;
      const latFade = lateralDist >= 1 ? 0 : Math.pow(1 - lateralDist, 1.9);

      // Twin left/right brake cluster lobes near bumper merging into a single crimson pool
      const lobeOffset = 0.34 + v * 0.14;
      const lobeLeft = Math.hypot((u + lobeOffset) / (0.34 + v * 0.22), (v - 0.18) / 0.58);
      const lobeRight = Math.hypot((u - lobeOffset) / (0.34 + v * 0.22), (v - 0.18) / 0.58);
      const lobes =
        (lobeLeft >= 1 ? 0 : Math.pow(1 - lobeLeft, 2.0)) * 0.5 +
        (lobeRight >= 1 ? 0 : Math.pow(1 - lobeRight, 2.0)) * 0.5;

      const alpha = Math.min(1, vFade * latFade * (0.72 + lobes * 0.58));
      const hotCore = Math.pow(alpha, 2.2);

      // Pure saturated crimson-red dominance (R >> G, R >> B) so the road reads unmistakably red
      data[idx] = clampByte(255);
      data[idx + 1] = clampByte(12 + hotCore * 38);
      data[idx + 2] = clampByte(18 + hotCore * 28);
      data[idx + 3] = clampByte(alpha * 255);
    }
  }
  return data;
}

/**
 * Pure RGBA storefront doorway light-spill fan for sidewalks (v=0 at threshold, v=1 toward curb).
 */
export function buildShopSpillPoolRgba(size = 96, colorHex = 0xffcf88): Uint8Array {
  const s = Math.max(16, Math.floor(size));
  const data = new Uint8Array(s * s * 4);
  const [cr, cg, cb] = hexToRgb(colorHex);

  for (let y = 0; y < s; y++) {
    const v = y / (s - 1);
    const vFade = v < 0.06 ? v / 0.06 : Math.pow(Math.max(0, 1 - (v - 0.06) / 0.94), 1.9);
    const halfSpread = 0.72 + v * 0.28;
    for (let x = 0; x < s; x++) {
      const u = (x / (s - 1)) * 2 - 1;
      const idx = (y * s + x) * 4;
      const lat = Math.abs(u) / halfSpread;
      const latFade = lat >= 1 ? 0 : Math.pow(1 - lat, 1.75);
      const alpha = Math.min(1, vFade * latFade);
      data[idx] = cr;
      data[idx + 1] = cg;
      data[idx + 2] = cb;
      data[idx + 3] = clampByte(alpha * 255);
    }
  }
  return data;
}

/**
 * Pure calibration helper computing emissive, flare, and road-reddening values for vehicles.
 */
export function computeBrakeLightState(inputs: BrakeLightInputs): BrakeLightState {
  const nightBoost = 1 + Math.max(0, Math.min(1, inputs.nightFactor ?? 0)) * 0.35;
  if (inputs.isBraking) {
    return {
      intensity01: 1.0,
      emissiveIntensity: 3.8 * nightBoost,
      flareOpacity: 0.96,
      roadPoolOpacity: 0.88,
      roadTintOpacity: 0.36,
      pointLightIntensity: 34 * nightBoost,
    };
  }
  if (inputs.isStoppedOrSlow) {
    return {
      intensity01: 0.94,
      emissiveIntensity: 3.4 * nightBoost,
      flareOpacity: 0.9,
      roadPoolOpacity: 0.82,
      roadTintOpacity: 0.32,
      pointLightIntensity: 28 * nightBoost,
    };
  }
  if (inputs.isReversing) {
    return {
      intensity01: 0.84,
      emissiveIntensity: 3.0 * nightBoost,
      flareOpacity: 0.8,
      roadPoolOpacity: 0.7,
      roadTintOpacity: 0.28,
      pointLightIntensity: 22 * nightBoost,
    };
  }
  if (inputs.isParkedRunning) {
    return {
      intensity01: 0.64,
      emissiveIntensity: 1.95 * nightBoost,
      flareOpacity: 0.66,
      roadPoolOpacity: 0.56,
      roadTintOpacity: 0.22,
      pointLightIntensity: 16 * nightBoost,
    };
  }
  return {
    intensity01: 0.42,
    emissiveIntensity: 1.35 * nightBoost,
    flareOpacity: 0.46,
    roadPoolOpacity: 0.38,
    roadTintOpacity: 0.14,
    pointLightIntensity: 9 * nightBoost,
  };
}

/**
 * Pure calibration helper for traffic signal lens emissive & additive glow halo.
 */
export function computeTrafficSignalGlowState(
  lensPhase: 'red' | 'amber' | 'green',
  activePhase: 'red' | 'amber' | 'green'
): { lensEmissive: number; haloOpacity: number; haloVisible: boolean } {
  const isActive = lensPhase === activePhase;
  if (!isActive) {
    return { lensEmissive: 0.08, haloOpacity: 0, haloVisible: false };
  }
  return {
    lensEmissive: lensPhase === 'green' ? 3.1 : 3.4,
    haloOpacity: lensPhase === 'green' ? 0.86 : 0.94,
    haloVisible: true,
  };
}

/**
 * Daytime-visible boosted shop signage emissive intensity (leaves Phase 48 globalLighting targets untouched).
 */
export function computeShopEmissiveIntensity(nightTargetEmissive: number): number {
  return Math.min(2.6, Math.max(1.38, nightTargetEmissive * 2.45));
}

function makeDataTexture(data: Uint8Array, width: number, height: number): THREE.DataTexture {
  const tex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

const radialTextureCache = new Map<string, THREE.DataTexture>();
let brakeFlareTexCache: THREE.DataTexture | null = null;
let roadPoolTexCache: THREE.DataTexture | null = null;
const shopSpillTexCache = new Map<number, THREE.DataTexture>();

export function getRadialGlowTexture(
  key: string,
  innerHex: number,
  outerHex = innerHex
): THREE.DataTexture {
  const existing = radialTextureCache.get(key);
  if (existing) return existing;
  const tex = makeDataTexture(buildRadialGlowRgba(64, innerHex, outerHex, 2.25), 64, 64);
  radialTextureCache.set(key, tex);
  return tex;
}

export function getBrakeBarFlareTexture(): THREE.DataTexture {
  if (!brakeFlareTexCache) {
    brakeFlareTexCache = makeDataTexture(buildBrakeBarFlareRgba(128, 64), 128, 64);
  }
  return brakeFlareTexCache;
}

export function getBrakeRoadPoolTexture(): THREE.DataTexture {
  if (!roadPoolTexCache) {
    roadPoolTexCache = makeDataTexture(buildRoadReddenPoolRgba(128), 128, 128);
  }
  return roadPoolTexCache;
}

export function getShopSpillPoolTexture(colorHex = 0xffcf88): THREE.DataTexture {
  const existing = shopSpillTexCache.get(colorHex);
  if (existing) return existing;
  const tex = makeDataTexture(buildShopSpillPoolRgba(96, colorHex), 96, 96);
  shopSpillTexCache.set(colorHex, tex);
  return tex;
}

export function disposeEmissiveGlowCache(): void {
  radialTextureCache.forEach((t) => t.dispose());
  radialTextureCache.clear();
  brakeFlareTexCache?.dispose();
  brakeFlareTexCache = null;
  roadPoolTexCache?.dispose();
  roadPoolTexCache = null;
  shopSpillTexCache.forEach((t) => t.dispose());
  shopSpillTexCache.clear();
}

/**
 * Builds an additive lens halo disc mounted slightly proud of a traffic signal lens face.
 */
export function createSignalGlowHaloMesh(
  colorKey: 'red' | 'amber' | 'green',
  haloSize = 0.72
): { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial } {
  const palette =
    colorKey === 'red'
      ? { inner: 0xffb4b4, outer: 0xff1e24 }
      : colorKey === 'amber'
        ? { inner: 0xffe9a8, outer: 0xff9b14 }
        : { inner: 0xb8ffcf, outer: 0x16e065 };

  const mat = new THREE.MeshBasicMaterial({
    map: getRadialGlowTexture(`signal_${colorKey}`, palette.inner, palette.outer),
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(haloSize, haloSize), mat);
  mesh.visible = false;
  mesh.renderOrder = 12;
  return { mesh, mat };
}

/**
 * Builds the complete brake-light optical glow + dual-layer red asphalt spill assembly in vehicle local space.
 * Local -Z faces rearward behind the vehicle bumper; grounded pool sits at y=0.055 above the road plane.
 */
export function createBrakeLightGlowAssembly(options: {
  barWidth?: number;
  flareY?: number;
  flareZ?: number;
  poolWidth?: number;
  poolLength?: number;
  poolStartZ?: number;
}): BrakeLightGlowAssembly {
  const barWidth = options.barWidth ?? 2.35;
  const flareY = options.flareY ?? 0.64;
  const flareZ = options.flareZ ?? -2.3;
  const poolWidth = options.poolWidth ?? 3.6;
  const poolLength = options.poolLength ?? 4.6;
  const poolStartZ = options.poolStartZ ?? -2.05;

  const group = new THREE.Group();
  group.name = 'brake_light_glow_assembly';

  const flareGeo = new THREE.PlaneGeometry(barWidth, 0.72);
  const flareMat = new THREE.MeshBasicMaterial({
    map: getBrakeBarFlareTexture(),
    color: 0xff2830,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
    toneMapped: false,
  });
  const flareMesh = new THREE.Mesh(flareGeo, flareMat);
  flareMesh.position.set(0, flareY, flareZ);
  flareMesh.renderOrder = 10;
  group.add(flareMesh);

  // Rotate pool plane so UV row v=0 (brightest bumper edge) sits at +Z near bumper and fades toward -Z
  const poolGeo = new THREE.PlaneGeometry(poolWidth, poolLength);
  poolGeo.rotateX(-Math.PI / 2);

  // Normal-blended crimson glaze so even sunlit morning asphalt visibly turns red behind the bumper
  const roadTintMat = new THREE.MeshBasicMaterial({
    map: getBrakeRoadPoolTexture(),
    color: 0xb91018,
    transparent: true,
    opacity: 0.2,
    blending: THREE.NormalBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    toneMapped: false,
  });
  const roadTintMesh = new THREE.Mesh(poolGeo, roadTintMat);
  roadTintMesh.position.set(0, 0.048, poolStartZ - poolLength * 0.5);
  roadTintMesh.renderOrder = 4;
  group.add(roadTintMesh);

  // Additive crimson-red light bounce layer for rich glowing road reflection & shadows
  const roadPoolMat = new THREE.MeshBasicMaterial({
    map: getBrakeRoadPoolTexture(),
    color: 0xff1f28,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    toneMapped: false,
  });
  const roadPoolMesh = new THREE.Mesh(poolGeo, roadPoolMat);
  roadPoolMesh.position.set(0, 0.056, poolStartZ - poolLength * 0.5);
  roadPoolMesh.renderOrder = 5;
  group.add(roadPoolMesh);

  const applyState = (state: BrakeLightState) => {
    const active = state.intensity01 > 0.02;
    flareMesh.visible = active;
    roadPoolMesh.visible = active;
    roadTintMesh.visible = active;
    flareMat.opacity = state.flareOpacity;
    roadPoolMat.opacity = state.roadPoolOpacity;
    roadTintMat.opacity = state.roadTintOpacity;
    const scaleBoost = 0.88 + state.intensity01 * 0.24;
    flareMesh.scale.set(scaleBoost, 0.82 + state.intensity01 * 0.34, 1);
    roadPoolMesh.scale.set(0.92 + state.intensity01 * 0.14, 1, 0.86 + state.intensity01 * 0.24);
    roadTintMesh.scale.copy(roadPoolMesh.scale);
  };

  const setIntensity = (raw01: number) => {
    const v = Math.max(0, Math.min(1, raw01));
    applyState({
      intensity01: v,
      emissiveIntensity: 0.4 + v * 3.4,
      flareOpacity: v * 0.94,
      roadPoolOpacity: v * 0.88,
      roadTintOpacity: v * 0.36,
      pointLightIntensity: v * 32,
    });
  };

  const dispose = () => {
    flareGeo.dispose();
    flareMat.dispose();
    poolGeo.dispose();
    roadPoolMat.dispose();
    roadTintMat.dispose();
  };

  return {
    group,
    flareMesh,
    flareMat,
    roadPoolMesh,
    roadPoolMat,
    roadTintMesh,
    roadTintMat,
    setIntensity,
    applyState,
    dispose,
  };
}

/**
 * Builds an additive storefront sign halo strip + warm sidewalk light-spill decal for Vice Bay shops.
 */
export function createShopGlowStripAndPool(options: {
  width: number;
  colorHex: number;
  outwardNormalX: number;
  outwardNormalZ: number;
  doorX: number;
  doorZ: number;
  signY?: number;
  spillDepth?: number;
}): ShopGlowAssembly {
  const { width, colorHex, outwardNormalX, outwardNormalZ, doorX, doorZ } = options;
  const signY = options.signY ?? 4.3;
  const spillDepth = options.spillDepth ?? 4.8;

  const group = new THREE.Group();
  group.name = 'shopfront_glow_assembly';

  const haloColor = new THREE.Color(colorHex).lerp(new THREE.Color(0xfff1d6), 0.35);
  const haloGeo = new THREE.PlaneGeometry(width + 1.8, 1.85);
  const haloMat = new THREE.MeshBasicMaterial({
    map: getRadialGlowTexture(`shop_${colorHex.toString(16)}`, haloColor.getHex(), colorHex),
    color: 0xffffff,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
    toneMapped: false,
  });
  const haloMesh = new THREE.Mesh(haloGeo, haloMat);
  const facingYaw = Math.atan2(outwardNormalX, outwardNormalZ);
  haloMesh.position.set(
    doorX + outwardNormalX * 0.62,
    signY,
    doorZ + outwardNormalZ * 0.62
  );
  haloMesh.rotation.y = facingYaw;
  haloMesh.renderOrder = 8;
  group.add(haloMesh);

  const spillGeo = new THREE.PlaneGeometry(width + 2.4, spillDepth);
  spillGeo.rotateX(-Math.PI / 2);
  const uv = spillGeo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setY(i, 1 - uv.getY(i));
  }
  uv.needsUpdate = true;

  const spillColor = new THREE.Color(colorHex).lerp(new THREE.Color(0xffdfa8), 0.58);
  const spillMat = new THREE.MeshBasicMaterial({
    map: getShopSpillPoolTexture(spillColor.getHex()),
    color: 0xffffff,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    toneMapped: false,
  });
  const spillMesh = new THREE.Mesh(spillGeo, spillMat);
  spillMesh.position.set(
    doorX + outwardNormalX * (spillDepth * 0.5),
    0.16,
    doorZ + outwardNormalZ * (spillDepth * 0.5)
  );
  spillMesh.rotation.y = facingYaw;
  spillMesh.renderOrder = 5;
  group.add(spillMesh);

  const setIntensity = (raw01: number) => {
    const v = Math.max(0, Math.min(1.5, raw01));
    haloMat.opacity = Math.min(0.95, 0.46 + v * 0.34);
    spillMat.opacity = Math.min(0.75, 0.28 + v * 0.28);
  };

  const dispose = () => {
    haloGeo.dispose();
    haloMat.dispose();
    spillGeo.dispose();
    spillMat.dispose();
  };

  return { group, haloMesh, haloMat, spillMesh, spillMat, setIntensity, dispose };
}
