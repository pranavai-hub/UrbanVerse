import * as THREE from 'three';

export interface RoadReflectionConfig {
  roadPlaneY: number;
  desktopWidth: number;
  desktopHeight: number;
  mobileWidth: number;
  mobileHeight: number;
  clipBias: number;
  defaultDampness: number;
  defaultPuddleCoverage: number;
}

export const ROAD_REFLECTION_DEFAULTS: RoadReflectionConfig = {
  roadPlaneY: 0.028,
  desktopWidth: 768,
  desktopHeight: 480,
  mobileWidth: 384,
  mobileHeight: 240,
  clipBias: 0.004,
  defaultDampness: 0.66,
  defaultPuddleCoverage: 0.62,
};

export interface ReflectedCameraPose {
  position: [number, number, number];
  target: [number, number, number];
  up: [number, number, number];
}

/**
 * Pure mirror reflection of a camera pose across horizontal road plane y = planeY.
 */
export function computeReflectedCameraState(
  camPos: [number, number, number],
  camTarget: [number, number, number],
  camUp: [number, number, number],
  planeY = ROAD_REFLECTION_DEFAULTS.roadPlaneY
): ReflectedCameraPose {
  const ry = (y: number) => 2 * planeY - y;
  return {
    position: [camPos[0], ry(camPos[1]), camPos[2]],
    target: [camTarget[0], ry(camTarget[1]), camTarget[2]],
    up: [camUp[0], -camUp[1], camUp[2]],
  };
}

/**
 * Deterministic 2D hash matching the GLSL puddle mask helper.
 */
function hash21(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(1e-6, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function valueNoise2D(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash21(ix, iy);
  const b = hash21(ix + 1, iy);
  const c = hash21(ix, iy + 1);
  const d = hash21(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm3(x: number, y: number): number {
  let v = 0;
  let amp = 0.5;
  let px = x;
  let py = y;
  for (let i = 0; i < 3; i++) {
    v += amp * valueNoise2D(px, py);
    px *= 2.03;
    py *= 2.07;
    amp *= 0.5;
  }
  return v;
}

const SHOWCASE_PUDDLES: ReadonlyArray<{ cx: number; cz: number; rx: number; rz: number }> = [
  { cx: -3.2, cz: 6.4, rx: 3.4, rz: 4.5 },
  { cx: 3.2, cz: 3.6, rx: 3.0, rz: 3.8 },
  { cx: -0.6, cz: -5.5, rx: 4.9, rz: 5.5 },
  { cx: -2.8, cz: -22.5, rx: 3.8, rz: 5.2 },
  { cx: 2.9, cz: -31.5, rx: 3.5, rz: 4.8 },
];

/**
 * Pure CPU mirror of the GLSL world-space puddle mask (0 = damp asphalt, 1 = deep mirror puddle).
 */
export function computePuddleMaskAtWorldXZ(
  x: number,
  z: number,
  coverage01 = ROAD_REFLECTION_DEFAULTS.defaultPuddleCoverage
): number {
  const cov = Math.max(0, Math.min(1, coverage01));
  const warp = (fbm3(x * 0.22 + 3.1, z * 0.18 - 1.7) - 0.5) * 0.55;
  let puddleField = fbm3(x * 0.14 + warp, z * 0.11 - warp) + (cov - 0.5) * 0.42;

  for (const p of SHOWCASE_PUDDLES) {
    const dx = (x - p.cx) / p.rx;
    const dz = (z - p.cz) / p.rz;
    const dist = Math.hypot(dx, dz) + warp * 0.36;
    const boost = Math.max(0, 1 - dist) * (0.95 + cov * 0.25);
    if (boost > puddleField) puddleField = boost;
  }

  return smoothstep(0.42, 0.72, puddleField);
}

/**
 * Computes optical blur radius (UV), reflection gain, effective roughness, and ripple strength
 * for a given puddle mask value (0 = damp asphalt, 1 = mirror puddle).
 */
export function computeReflectionBlurAndGain(
  puddleMask: number,
  dampness = ROAD_REFLECTION_DEFAULTS.defaultDampness
): {
  blurRadiusUv: number;
  reflectionGain: number;
  roughness: number;
  rippleStrength: number;
} {
  const p = Math.max(0, Math.min(1, puddleMask));
  const d = Math.max(0, Math.min(1, dampness));
  return {
    blurRadiusUv: (1 - p) * 0.0175 + 0.0004,
    reflectionGain: (0.28 + d * 0.24) * (1 - p) + (0.76 + d * 0.22) * p,
    roughness: 0.42 * (1 - p) + 0.025 * p,
    rippleStrength: 0.006 * (1 - p) + 0.0014 * p,
  };
}

export interface PlanarRoadReflectionSystem {
  group: THREE.Group;
  material: THREE.ShaderMaterial;
  renderTarget: THREE.WebGLRenderTarget;
  virtualCamera: THREE.PerspectiveCamera;
  render: (
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    opts: {
      elapsed: number;
      rainIntensity: number;
      nightFactor: number;
      fogColor?: THREE.Color;
      fogDensity?: number;
    }
  ) => void;
  getStats: () => {
    enabled: boolean;
    width: number;
    height: number;
    planeY: number;
    surfaceCount: number;
    puddleCoverage: number;
    dampness: number;
    lastRenderMs: number;
  };
  dispose: () => void;
}

const VERTEX_SHADER = /* glsl */ `
  uniform mat4 uTextureMatrix;
  varying vec4 vMirrorCoord;
  varying vec3 vWorldPos;

  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPosition.xyz;
    vMirrorCoord = uTextureMatrix * worldPosition;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D tReflection;
  uniform float uTime;
  uniform float uDampness;
  uniform float uPuddleCoverage;
  uniform float uRainIntensity;
  uniform float uNightFactor;
  uniform vec3 uFogColor;
  uniform float uFogDensity;

  varying vec4 vMirrorCoord;
  varying vec3 vWorldPos;

  float hash21(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm3(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 3; i++) {
      v += a * valueNoise(p);
      p = p * vec2(2.03, 2.07) + vec2(1.7, -2.3);
      a *= 0.5;
    }
    return v;
  }

  float ellipsePuddle(vec2 p, vec2 center, vec2 radii, float warp) {
    vec2 d = (p - center) / radii;
    float dist = length(d) + warp * 0.36;
    return max(0.0, 1.0 - dist);
  }

  vec3 sampleBlurredReflection(vec2 uv, float blurRadius, vec2 aspectStretch) {
    vec2 clamped = clamp(uv, vec2(0.004), vec2(0.996));
    if (blurRadius < 0.0014) {
      return texture2D(tReflection, clamped).rgb;
    }
    vec2 stepR = blurRadius * aspectStretch;
    // 13-tap anisotropic Gaussian (vertically stretched for grazing asphalt streaks)
    vec3 sum = texture2D(tReflection, clamped).rgb * 0.18;
    float wSum = 0.18;

    // Inner ring (4 taps)
    vec2 o1 = vec2(stepR.x * 0.55, 0.0);
    vec2 o2 = vec2(0.0, stepR.y * 0.55);
    sum += texture2D(tReflection, clamp(clamped + o1, vec2(0.004), vec2(0.996))).rgb * 0.10;
    sum += texture2D(tReflection, clamp(clamped - o1, vec2(0.004), vec2(0.996))).rgb * 0.10;
    sum += texture2D(tReflection, clamp(clamped + o2, vec2(0.004), vec2(0.996))).rgb * 0.11;
    sum += texture2D(tReflection, clamp(clamped - o2, vec2(0.004), vec2(0.996))).rgb * 0.11;
    wSum += 0.42;

    // Outer ring (8 taps)
    vec2 diag = stepR * 0.78;
    sum += texture2D(tReflection, clamp(clamped + vec2(stepR.x, 0.0), vec2(0.004), vec2(0.996))).rgb * 0.05;
    sum += texture2D(tReflection, clamp(clamped - vec2(stepR.x, 0.0), vec2(0.004), vec2(0.996))).rgb * 0.05;
    sum += texture2D(tReflection, clamp(clamped + vec2(0.0, stepR.y), vec2(0.004), vec2(0.996))).rgb * 0.06;
    sum += texture2D(tReflection, clamp(clamped - vec2(0.0, stepR.y), vec2(0.004), vec2(0.996))).rgb * 0.06;
    sum += texture2D(tReflection, clamp(clamped + diag, vec2(0.004), vec2(0.996))).rgb * 0.045;
    sum += texture2D(tReflection, clamp(clamped - diag, vec2(0.004), vec2(0.996))).rgb * 0.045;
    sum += texture2D(tReflection, clamp(clamped + vec2(diag.x, -diag.y), vec2(0.004), vec2(0.996))).rgb * 0.045;
    sum += texture2D(tReflection, clamp(clamped + vec2(-diag.x, diag.y), vec2(0.004), vec2(0.996))).rgb * 0.045;
    wSum += 0.40;

    return sum / wSum;
  }

  void main() {
    if (vMirrorCoord.w <= 0.001) discard;
    vec2 projUv = vMirrorCoord.xy / vMirrorCoord.w;
    if (projUv.x < 0.0 || projUv.x > 1.0 || projUv.y < 0.0 || projUv.y > 1.0) discard;

    vec2 wp = vWorldPos.xz;
    float warp = (fbm3(wp * 0.22 + vec2(3.1, -1.7)) - 0.5) * 0.55;
    float puddleNoise = fbm3(wp * 0.14 + vec2(warp, -warp)) + (uPuddleCoverage - 0.5) * 0.42;

    // Prominent natural puddles positioned along Ocean Drive lanes & main intersection
    float covScale = 0.95 + uPuddleCoverage * 0.25;
    float pField = puddleNoise;
    pField = max(pField, ellipsePuddle(wp, vec2(-3.2, 6.4), vec2(3.4, 4.5), warp) * covScale);
    pField = max(pField, ellipsePuddle(wp, vec2(3.2, 3.6), vec2(3.0, 3.8), warp) * covScale);
    pField = max(pField, ellipsePuddle(wp, vec2(-0.6, -5.5), vec2(4.9, 5.5), warp) * covScale);
    pField = max(pField, ellipsePuddle(wp, vec2(-2.8, -22.5), vec2(3.8, 5.2), warp) * covScale);
    pField = max(pField, ellipsePuddle(wp, vec2(2.9, -31.5), vec2(3.5, 4.8), warp) * covScale);
    // Additional organic road pools repeating cleanly down outer avenue blocks
    float tileZ = mod(wp.y + 18.0, 36.0) - 18.0;
    float tileSeed = hash21(vec2(floor((wp.y + 18.0) / 36.0), 7.3));
    float tileX = (tileSeed - 0.5) * 7.2;
    pField = max(pField, ellipsePuddle(vec2(wp.x, tileZ), vec2(tileX, 0.0), vec2(3.0, 4.6), warp) * (0.85 + uPuddleCoverage * 0.2));

    float puddle = smoothstep(0.42, 0.70, pField);
    float dampRim = smoothstep(0.24, 0.48, pField) * (1.0 - smoothstep(0.56, 0.74, pField));
    float dampPatch = clamp(uDampness * (0.68 + 0.32 * fbm3(wp * 0.09 + vec2(-4.2, 2.5))), 0.0, 1.0);

    // Grain ripple (sharp puddles stay glassy-calm with subtle wind breeze; damp asphalt scatters on aggregate)
    float grainA = fbm3(wp * 3.4);
    float grainB = fbm3(wp * 3.8 + vec2(9.1, -3.7));
    vec2 grainOffset = (vec2(grainA, grainB) - 0.5) * 0.013 * (1.0 - puddle);

    float breeze = sin(wp.x * 2.7 + uTime * 1.35) * cos(wp.y * 2.3 - uTime * 1.05);
    float rainRipple = sin(length(fract(wp * 0.85) - 0.5) * 32.0 - uTime * 7.5) * uRainIntensity * 0.0028;
    vec2 rippleUv = vec2(breeze * 0.0011 + rainRipple, breeze * 0.0008 - rainRipple) * puddle;

    // Sharp in puddles (radius ~0.0004), blurry vertical-streaked on damp asphalt (radius ~0.0175)
    float blurRadius = mix(0.0175, 0.0004, puddle);
    vec3 reflColor = sampleBlurredReflection(projUv + grainOffset + rippleUv, blurRadius, vec2(0.85, 1.85));

    // View-angle Schlick Fresnel so grazing road views mirror skyscrapers & signals vividly
    vec3 viewVec = cameraPosition - vWorldPos;
    float camDist = length(viewVec);
    vec3 viewDir = viewVec / max(camDist, 0.001);
    float ndotv = clamp(viewDir.y, 0.02, 1.0);
    float fresnelPuddle = mix(0.32, 0.94, pow(1.0 - ndotv, 2.8));
    float fresnelDamp = mix(0.11, 0.56, pow(1.0 - ndotv, 3.2));
    float reflStrength = mix(fresnelDamp * dampPatch, fresnelPuddle, puddle);

    // Subtle puddle darkness (water fills dark pores and deepens contrast under the mirror image)
    vec3 waterBodyDark = vec3(0.025, 0.032, 0.042);
    vec3 nightGlowBoost = mix(vec3(1.0), vec3(1.24, 1.22, 1.28), uNightFactor);
    vec3 finalRgb = mix(waterBodyDark, reflColor * nightGlowBoost, mix(0.68, 0.93, puddle));

    // Darken wet rim slightly around puddles for grounded physical depth
    float rimDarkAlpha = dampRim * 0.34 * uDampness;
    float reflAlpha = clamp(reflStrength, 0.0, 0.92);

    // Distance fade so distant highway blends cleanly into atmospheric haze
    float distFade = 1.0 - smoothstep(95.0, 178.0, camDist);
    float alpha = max(rimDarkAlpha, reflAlpha) * distFade;

    // Slight blend of dark rim tint where reflection is weak
    float mixToRefl = clamp(reflAlpha / max(0.001, max(rimDarkAlpha, reflAlpha)), 0.0, 1.0);
    finalRgb = mix(vec3(0.02, 0.022, 0.028), finalRgb, mixToRefl);

    // Gentle distance fog mix matching main scene
    float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * camDist * camDist);
    finalRgb = mix(finalRgb, uFogColor, clamp(fogFactor * 0.65, 0.0, 0.65));

    gl_FragColor = vec4(finalRgb, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createPlanarRoadReflectionSystem(
  scene: THREE.Scene,
  isMobileOrLowEnd = false
): PlanarRoadReflectionSystem {
  const width = isMobileOrLowEnd
    ? ROAD_REFLECTION_DEFAULTS.mobileWidth
    : ROAD_REFLECTION_DEFAULTS.desktopWidth;
  const height = isMobileOrLowEnd
    ? ROAD_REFLECTION_DEFAULTS.mobileHeight
    : ROAD_REFLECTION_DEFAULTS.desktopHeight;
  const planeY = ROAD_REFLECTION_DEFAULTS.roadPlaneY;

  const renderTarget = new THREE.WebGLRenderTarget(width, height, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat,
    type: THREE.HalfFloatType,
    depthBuffer: true,
    stencilBuffer: false,
  });
  renderTarget.texture.colorSpace = THREE.NoColorSpace;
  renderTarget.texture.generateMipmaps = false;

  const textureMatrix = new THREE.Matrix4();

  const material = new THREE.ShaderMaterial({
    name: 'planar_road_reflection_material',
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    uniforms: {
      tReflection: { value: renderTarget.texture },
      uTextureMatrix: { value: textureMatrix },
      uTime: { value: 0 },
      uDampness: { value: ROAD_REFLECTION_DEFAULTS.defaultDampness },
      uPuddleCoverage: { value: ROAD_REFLECTION_DEFAULTS.defaultPuddleCoverage },
      uRainIntensity: { value: 0 },
      uNightFactor: { value: 0 },
      uFogColor: { value: new THREE.Color(0xdcc3ad) },
      uFogDensity: { value: 0.0012 },
    },
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });

  const group = new THREE.Group();
  group.name = 'planar_road_reflection_overlay';

  const geometries: THREE.BufferGeometry[] = [];
  const addRoadSurface = (w: number, d: number, x: number, z: number, rotY = 0) => {
    const geo = new THREE.PlaneGeometry(w, d);
    geo.rotateX(-Math.PI / 2);
    if (rotY !== 0) geo.rotateY(rotY);
    geometries.push(geo);
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(x, planeY, z);
    mesh.renderOrder = 2;
    mesh.receiveShadow = false;
    mesh.castShadow = false;
    group.add(mesh);
  };

  // Main North-South Ocean Drive corridor
  addRoadSurface(15.6, 322, 0, 14);
  // Key East-West cross boulevards visible along Ocean Drive
  for (const cz of [-80, -40, 0, 40, 80]) {
    addRoadSurface(13.6, 148, -24, cz, Math.PI / 2);
  }
  // West Coastal Highway & Coastal Promenade Ave
  addRoadSurface(12.6, 288, -60, 30);
  addRoadSurface(6.0, 240, 40.5, 38);

  scene.add(group);

  // Reusable scratch math objects (zero GC allocations per frame)
  const virtualCamera = new THREE.PerspectiveCamera();
  const reflectorPos = new THREE.Vector3();
  const cameraWorldPos = new THREE.Vector3();
  const cameraFwd = new THREE.Vector3();
  const cameraUp = new THREE.Vector3();
  const reflectedPos = new THREE.Vector3();
  const reflectedTarget = new THREE.Vector3();
  const reflectedUp = new THREE.Vector3();
  const clipPlane = new THREE.Plane();
  const clipVec = new THREE.Vector4();
  const qVec = new THREE.Vector4();
  const worldNormal = new THREE.Vector3(0, 1, 0);

  let lastDampness = ROAD_REFLECTION_DEFAULTS.defaultDampness;
  let lastCoverage = ROAD_REFLECTION_DEFAULTS.defaultPuddleCoverage;
  let lastRenderMs = 0;

  const render: PlanarRoadReflectionSystem['render'] = (renderer, targetScene, camera, opts) => {
    const startMs = typeof performance !== 'undefined' ? performance.now() : 0;

    camera.updateMatrixWorld();
    cameraWorldPos.setFromMatrixPosition(camera.matrixWorld);

    // Skip reflection pass when camera is underneath road plane
    if (cameraWorldPos.y <= planeY + 0.08) {
      group.visible = false;
      return;
    }

    reflectorPos.set(cameraWorldPos.x, planeY, cameraWorldPos.z);

    // Reflect camera position, forward view ray, and up vector across horizontal plane y = planeY
    camera.getWorldDirection(cameraFwd);
    cameraUp.set(0, 1, 0).applyQuaternion(camera.quaternion);

    reflectedPos.set(cameraWorldPos.x, 2 * planeY - cameraWorldPos.y, cameraWorldPos.z);
    reflectedTarget.set(
      reflectedPos.x + cameraFwd.x,
      reflectedPos.y - cameraFwd.y,
      reflectedPos.z + cameraFwd.z
    );
    reflectedUp.set(cameraUp.x, -cameraUp.y, cameraUp.z);

    virtualCamera.fov = camera.fov;
    virtualCamera.aspect = camera.aspect;
    virtualCamera.near = camera.near;
    virtualCamera.far = camera.far;
    virtualCamera.position.copy(reflectedPos);
    virtualCamera.up.copy(reflectedUp);
    virtualCamera.lookAt(reflectedTarget);
    virtualCamera.updateMatrixWorld(true);
    virtualCamera.updateProjectionMatrix();

    // Build projective texture matrix mapping world road coords -> virtual camera UV [0..1]
    textureMatrix.set(
      0.5, 0.0, 0.0, 0.5,
      0.0, 0.5, 0.0, 0.5,
      0.0, 0.0, 0.5, 0.5,
      0.0, 0.0, 0.0, 1.0
    );
    textureMatrix.multiply(virtualCamera.projectionMatrix);
    textureMatrix.multiply(virtualCamera.matrixWorldInverse);

    // Apply Lengyel oblique near-plane clip so nothing below y = planeY occludes the reflection
    clipPlane.setFromNormalAndCoplanarPoint(worldNormal, reflectorPos);
    clipPlane.applyMatrix4(virtualCamera.matrixWorldInverse);
    clipVec.set(
      clipPlane.normal.x,
      clipPlane.normal.y,
      clipPlane.normal.z,
      clipPlane.constant
    );
    const proj = virtualCamera.projectionMatrix;
    qVec.x = (Math.sign(clipVec.x) + proj.elements[8]) / proj.elements[0];
    qVec.y = (Math.sign(clipVec.y) + proj.elements[9]) / proj.elements[5];
    qVec.z = -1.0;
    qVec.w = (1.0 + proj.elements[10]) / proj.elements[14];
    const dotVal = clipVec.dot(qVec);
    if (Math.abs(dotVal) > 1e-6) {
      clipVec.multiplyScalar(2.0 / dotVal);
      proj.elements[2] = clipVec.x;
      proj.elements[6] = clipVec.y;
      proj.elements[10] = clipVec.z + 1.0 - ROAD_REFLECTION_DEFAULTS.clipBias;
      proj.elements[14] = clipVec.w;
    }

    // Update dynamic rain/dampness uniforms
    const rain = Math.max(0, Math.min(1, opts.rainIntensity));
    lastDampness = Math.min(1, ROAD_REFLECTION_DEFAULTS.defaultDampness + rain * 0.34);
    lastCoverage = Math.min(0.95, ROAD_REFLECTION_DEFAULTS.defaultPuddleCoverage + rain * 0.28);
    material.uniforms.uTime.value = opts.elapsed;
    material.uniforms.uDampness.value = lastDampness;
    material.uniforms.uPuddleCoverage.value = lastCoverage;
    material.uniforms.uRainIntensity.value = rain;
    material.uniforms.uNightFactor.value = Math.max(0, Math.min(1, opts.nightFactor));
    if (opts.fogColor) material.uniforms.uFogColor.value.copy(opts.fogColor);
    if (typeof opts.fogDensity === 'number') material.uniforms.uFogDensity.value = opts.fogDensity;

    // Render mirrored scene once (without re-rendering shadow maps or reflecting the overlay itself)
    const prevTarget = renderer.getRenderTarget();
    const prevShadowAuto = renderer.shadowMap.autoUpdate;
    const prevXrEnabled = renderer.xr.enabled;
    const prevToneMapping = renderer.toneMapping;

    group.visible = false;
    renderer.shadowMap.autoUpdate = false;
    renderer.xr.enabled = false;
    renderer.toneMapping = THREE.NoToneMapping;

    try {
      renderer.setRenderTarget(renderTarget);
      renderer.state.buffers.depth.setMask(true);
      renderer.clear(true, true, false);
      renderer.render(targetScene, virtualCamera);
    } finally {
      renderer.setRenderTarget(prevTarget);
      renderer.shadowMap.autoUpdate = prevShadowAuto;
      renderer.xr.enabled = prevXrEnabled;
      renderer.toneMapping = prevToneMapping;
      group.visible = true;
    }

    if (typeof performance !== 'undefined') {
      lastRenderMs = performance.now() - startMs;
    }
  };

  const getStats = () => ({
    enabled: group.visible,
    width,
    height,
    planeY,
    surfaceCount: group.children.length,
    puddleCoverage: Number(lastCoverage.toFixed(3)),
    dampness: Number(lastDampness.toFixed(3)),
    lastRenderMs: Number(lastRenderMs.toFixed(2)),
  });

  const dispose = () => {
    scene.remove(group);
    for (const g of geometries) g.dispose();
    material.dispose();
    renderTarget.dispose();
  };

  return { group, material, renderTarget, virtualCamera, render, getStats, dispose };
}
