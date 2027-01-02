import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';

export type PenthousePresetId = 'lounge' | 'ceiling_bounce' | 'window' | 'dining';

export interface PenthouseCameraPreset {
  id: PenthousePresetId;
  label: string;
  description: string;
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
}

export const PENTHOUSE_ROOM_DIMS = {
  width: 10.0, // X: -5..+5
  depth: 8.0, // Z: -4..+4
  height: 3.6, // Y: 0..3.6
  terraceDepth: 2.2, // Z: -6.2..-4.0
} as const;

export const PENTHOUSE_CAMERA_PRESETS: readonly PenthouseCameraPreset[] = [
  {
    id: 'lounge',
    label: 'Living Lounge',
    description: 'Sunlit terracotta rug, boucle sofa, ceiling bounce & sunset horizon',
    position: [2.15, 1.52, 1.92],
    target: [-1.45, 1.15, -0.82],
    fov: 52,
  },
  {
    id: 'ceiling_bounce',
    label: 'Ceiling Bounce',
    description: 'Close-up on the matte plaster ceiling picking up warm floor colour',
    position: [-2.45, 1.08, 1.92],
    target: [0.4, 2.68, -1.25],
    fov: 54,
  },
  {
    id: 'window',
    label: 'Sunset Window',
    description: 'Floor-to-ceiling brass glazing framing the golden HDRI terrace',
    position: [2.5, 1.48, 2.55],
    target: [-1.1, 1.1, -3.9],
    fov: 48,
  },
  {
    id: 'dining',
    label: 'Dining Pendant',
    description: 'Walnut dining set lit by the linear brass pendant area light',
    position: [-1.55, 1.52, 3.1],
    target: [2.55, 1.25, 0.55],
    fov: 48,
  },
] as const;

export interface PenthouseAreaLightMeta {
  id: 'dining_pendant' | 'ceiling_cove' | 'floor_lamp';
  label: string;
  position: [number, number, number];
  lookAt: [number, number, number];
  width: number;
  height: number;
  colorHex: string;
  intensity: number;
}

export interface PenthouseSunMeta {
  position: [number, number, number];
  target: [number, number, number];
  colorHex: string;
  intensity: number;
  elevationDeg: number;
}

export interface PenthouseSceneRig {
  scene: THREE.Scene;
  sunLight: THREE.DirectionalLight;
  areaLights: THREE.RectAreaLight[];
  sunMeta: PenthouseSunMeta;
  areaLightMeta: PenthouseAreaLightMeta[];
  hdriTexture: THREE.DataTexture;
  usingProceduralHdri: boolean;
  ceilingMesh: THREE.Mesh;
  floorMesh: THREE.Mesh;
  rugMesh: THREE.Mesh;
  dispose: () => void;
}

/**
 * Generates a linear HDR equirectangular sunset sky texture for offline/fallback
 * use when the 4K Poly Haven HDRI isn't loaded yet. Peak sun luminance is gently
 * clamped so path tracing converges without firefly dots.
 */
export function createProceduralGoldenHdrEquirect(
  width = 256,
  height = 128
): THREE.DataTexture {
  const data = new Float32Array(width * height * 4);
  // Low golden-hour sun aligned with the -Z panoramic window (+ slight -X angle)
  const sunDir = new THREE.Vector3(-0.36, 0.28, -0.89).normalize();

  for (let y = 0; y < height; y++) {
    // Three.js DataTexture rows: y=0 bottom (-Y), y=height-1 top (+Y)
    const v = (y + 0.5) / height;
    const phi = (1.0 - v) * Math.PI; // 0 = zenith, PI = nadir
    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);

    for (let x = 0; x < width; x++) {
      const u = (x + 0.5) / width;
      const theta = (u - 0.5) * Math.PI * 2.0; // align center with -Z
      const dx = -sinPhi * Math.sin(theta);
      const dy = cosPhi;
      const dz = -sinPhi * Math.cos(theta);

      let r = 0;
      let g = 0;
      let b = 0;

      if (dy >= 0) {
        const t = Math.pow(Math.max(0, Math.min(1, dy)), 0.42);
        // Rich golden-apricot sunset horizon transitioning to deep coastal twilight blue zenith
        r = THREE.MathUtils.lerp(2.25, 0.14, t);
        g = THREE.MathUtils.lerp(1.12, 0.34, t);
        b = THREE.MathUtils.lerp(0.48, 0.92, t);

        const dotSun = Math.max(0, dx * sunDir.x + dy * sunDir.y + dz * sunDir.z);
        // Soft atmospheric Mie glow around sun
        const glow = Math.pow(dotSun, 10.0) * 1.45 + Math.pow(dotSun, 72.0) * 2.6;
        // Modest sun disc peak (prevents bright firefly speckles in Monte Carlo path tracing)
        const disc = dotSun > 0.996 ? 6.0 : 0.0;
        r += (glow + disc) * 1.05;
        g += (glow + disc) * 0.74;
        b += (glow + disc) * 0.42;

        // Delicate high warm cirrus band near horizon
        const band = Math.exp(-Math.pow((dy - 0.13) / 0.08, 2));
        const wisps = 0.5 + 0.5 * Math.sin(theta * 5.0 + dy * 18.0);
        r += band * wisps * 0.24;
        g += band * wisps * 0.11;
        b += band * wisps * 0.04;
      } else {
        // Coastal ocean reflection below horizon (warm sunset sheen fading into deep Vice Bay blue)
        const t = Math.pow(Math.max(0, Math.min(1, -dy)), 0.55);
        r = THREE.MathUtils.lerp(0.42, 0.07, t);
        g = THREE.MathUtils.lerp(0.32, 0.16, t);
        b = THREE.MathUtils.lerp(0.38, 0.30, t);
      }

      const idx = (y * width + x) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = 1.0;
    }
  }

  const tex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.FloatType);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.LinearSRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createOakFloorTextures(): { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext('2d')!;

  const plankCount = 8;
  const plankH = size / plankCount;
  // Deterministic PRNG for clean repeatable textures
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < plankCount; i++) {
    const y = i * plankH;
    const toneShift = (rand() - 0.5) * 26;
    const r = Math.min(255, Math.max(0, Math.round(196 + toneShift)));
    const g = Math.min(255, Math.max(0, Math.round(126 + toneShift * 0.72)));
    const b = Math.min(255, Math.max(0, Math.round(64 + toneShift * 0.45)));
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(0, y, size, plankH);

    const baseRough = Math.round(88 + rand() * 34); // ~0.34 - 0.48
    rctx.fillStyle = `rgb(${baseRough},${baseRough},${baseRough})`;
    rctx.fillRect(0, y, size, plankH);

    // Subtle wood grain lines
    for (let s = 0; s < 28; s++) {
      const sy = y + rand() * plankH;
      const alpha = 0.04 + rand() * 0.08;
      ctx.strokeStyle = rand() > 0.4 ? `rgba(110,56,20,${alpha})` : `rgba(235,176,108,${alpha})`;
      ctx.lineWidth = 1 + rand() * 1.6;
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.bezierCurveTo(
        size * 0.33,
        sy + (rand() - 0.5) * 4,
        size * 0.66,
        sy + (rand() - 0.5) * 4,
        size,
        sy
      );
      ctx.stroke();

      rctx.strokeStyle = `rgba(140,140,140,${alpha * 1.4})`;
      rctx.lineWidth = 1.2;
      rctx.beginPath();
      rctx.moveTo(0, sy);
      rctx.lineTo(size, sy);
      rctx.stroke();
    }

    // Plank seam
    ctx.fillStyle = 'rgba(72,36,14,0.65)';
    ctx.fillRect(0, y, size, 2);
    rctx.fillStyle = 'rgb(215,215,215)';
    rctx.fillRect(0, y, size, 2);

    // Staggered cross-joint
    const jointX = Math.floor(((i * 197 + 90) % (size - 80)) + 40);
    ctx.fillRect(jointX, y, 2, plankH);
    rctx.fillRect(jointX, y, 2, plankH);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3.2, 2.6);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3.2, 2.6);
  roughnessMap.colorSpace = THREE.NoColorSpace;

  return { map, roughnessMap };
}

function createTerracottaRugTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Rich burnt terracotta base chosen so sunlit 6-bounce GI visibly warms the pale ceiling
  ctx.fillStyle = '#c94f2d';
  ctx.fillRect(0, 0, size, size);

  // Subtle woven weft/warp threads
  for (let i = 0; i < size; i += 4) {
    ctx.fillStyle = i % 8 === 0 ? 'rgba(255,190,145,0.06)' : 'rgba(92,24,10,0.08)';
    ctx.fillRect(0, i, size, 2);
    ctx.fillRect(i, 0, 1, size);
  }

  // Minimalist architectural cream border & diamond motif
  ctx.strokeStyle = 'rgba(244,229,208,0.68)';
  ctx.lineWidth = 10;
  ctx.strokeRect(26, 26, size - 52, size - 52);

  ctx.strokeStyle = 'rgba(232,164,116,0.42)';
  ctx.lineWidth = 4;
  ctx.strokeRect(48, 48, size - 96, size - 96);

  ctx.strokeStyle = 'rgba(244,229,208,0.28)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(size * 0.5, 96);
  ctx.lineTo(size - 96, size * 0.5);
  ctx.lineTo(size * 0.5, size - 96);
  ctx.lineTo(96, size * 0.5);
  ctx.closePath();
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createCoastalArtTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 360;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, '#1d5370');
  grad.addColorStop(0.45, '#e28852');
  grad.addColorStop(0.62, '#f4c588');
  grad.addColorStop(0.63, '#2b6a82');
  grad.addColorStop(1.0, '#12384c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Soft setting sun circle
  ctx.fillStyle = '#fff0cb';
  ctx.beginPath();
  ctx.arc(w * 0.52, h * 0.48, 34, 0, Math.PI * 2);
  ctx.fill();

  // Golden water shimmer lines
  ctx.fillStyle = 'rgba(255,222,168,0.45)';
  for (let i = 0; i < 14; i++) {
    const rw = 84 - i * 4.5;
    ctx.fillRect(w * 0.52 - rw * 0.5, h * 0.65 + i * 8, rw, 2.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTravertineTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ddd2c0';
  ctx.fillRect(0, 0, size, size);

  let seed = 881;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 180; i++) {
    const y = rand() * size;
    ctx.fillStyle = rand() > 0.45 ? 'rgba(182,165,140,0.16)' : 'rgba(246,240,230,0.22)';
    ctx.fillRect(0, y, size, 1 + rand() * 3.5);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function isDocumentAvailable(): boolean {
  return typeof document !== 'undefined' && typeof document.createElement === 'function';
}

export interface BuildPenthouseSceneOptions {
  /** Optional loaded equirectangular HDRI DataTexture (e.g. Poly Haven 4K golden-hour). */
  existingHdri?: THREE.DataTexture | null;
}

export function buildPenthouseScene(options: BuildPenthouseSceneOptions = {}): PenthouseSceneRig {
  const hasDom = isDocumentAvailable();
  if (hasDom) {
    RectAreaLightUniformsLib.init();
  }

  const scene = new THREE.Scene();
  scene.name = 'vice_bay_penthouse_studio';

  const ownedTextures: THREE.Texture[] = [];
  const ownedGeometries: THREE.BufferGeometry[] = [];
  const ownedMaterials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    ownedGeometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    ownedMaterials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    ownedTextures.push(t);
    return t;
  };

  // --- HDRI ENVIRONMENT (shared equirectangular for both raster & WebGLPathTracer) ---
  const usingProceduralHdri = !options.existingHdri;
  const hdriTexture = options.existingHdri ?? trackTex(createProceduralGoldenHdrEquirect(256, 128));
  if (hdriTexture.mapping !== THREE.EquirectangularReflectionMapping) {
    hdriTexture.mapping = THREE.EquirectangularReflectionMapping;
  }
  scene.environment = hdriTexture;
  scene.background = hdriTexture;
  scene.environmentIntensity = usingProceduralHdri ? 0.95 : 0.78;

  // --- MATERIALS ---
  const oakTex = hasDom ? createOakFloorTextures() : null;
  if (oakTex) {
    trackTex(oakTex.map);
    trackTex(oakTex.roughnessMap);
  }
  const rugTex = hasDom ? trackTex(createTerracottaRugTexture()) : null;
  const artTex = hasDom ? trackTex(createCoastalArtTexture()) : null;
  const travTex = hasDom ? trackTex(createTravertineTexture()) : null;

  const floorMat = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'penthouse_amber_oak_floor',
      color: oakTex ? 0xffffff : 0xc87f3d,
      map: oakTex?.map ?? null,
      roughnessMap: oakTex?.roughnessMap ?? null,
      roughness: oakTex ? 1.0 : 0.38,
      metalness: 0.02,
    })
  );

  const rugMat = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'penthouse_terracotta_rug',
      color: rugTex ? 0xffffff : 0xc94f2d,
      map: rugTex ?? null,
      roughness: 0.95,
      metalness: 0.0,
    })
  );

  // Neutral matte pale plaster ceiling so warm floor/rug indirect bounce reads unmistakably
  const ceilingMat = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'penthouse_matte_ceiling',
      color: 0xf4f3ef,
      roughness: 0.92,
      metalness: 0.0,
    })
  );

  const wallPlasterMat = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'penthouse_warm_plaster_wall',
      color: 0xeae5dc,
      roughness: 0.88,
      metalness: 0.0,
    })
  );

  const travertineMat = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'penthouse_travertine',
      color: travTex ? 0xffffff : 0xdccfb9,
      map: travTex ?? null,
      roughness: 0.72,
      metalness: 0.0,
    })
  );

  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'penthouse_brushed_brass',
      color: 0xc9a05c,
      roughness: 0.28,
      metalness: 0.92,
    })
  );

  const walnutMat = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'penthouse_walnut_wood',
      color: 0x563925,
      roughness: 0.44,
      metalness: 0.03,
    })
  );

  const darkBronzeMat = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'penthouse_dark_bronze',
      color: 0x26211d,
      roughness: 0.36,
      metalness: 0.78,
    })
  );

  const boucleMat = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'penthouse_cream_boucle',
      color: 0xefe9df,
      roughness: 0.95,
      metalness: 0.0,
    })
  );

  const cognacCushionMat = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'penthouse_cognac_cushion',
      color: 0xb84c2b,
      roughness: 0.78,
      metalness: 0.0,
    })
  );

  const ochreCushionMat = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'penthouse_ochre_cushion',
      color: 0xd48e4c,
      roughness: 0.85,
      metalness: 0.0,
    })
  );

  const terracottaClayMat = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'penthouse_terracotta_clay',
      color: 0xb85936,
      roughness: 0.86,
      metalness: 0.0,
    })
  );

  const leafMat = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'penthouse_palm_foliage',
      color: 0x3b6637,
      roughness: 0.56,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );

  const ceramicWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'penthouse_ceramic_white',
      color: 0xf1ece3,
      roughness: 0.28,
      metalness: 0.04,
    })
  );

  const linenChairMat = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'penthouse_linen_chair',
      color: 0xd9cfc0,
      roughness: 0.92,
      metalness: 0.0,
    })
  );

  // Single-face delicate architectural glazing (avoids double-face stochastic noise in path tracing)
  const windowGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      name: 'penthouse_window_glass',
      color: 0xcbe2ec,
      roughness: 0.04,
      metalness: 0.08,
      transparent: true,
      opacity: 0.06,
      depthWrite: false,
      envMapIntensity: 0.85,
      side: THREE.FrontSide,
    })
  );

  // Modest emissive diffusers so zero firefly speckles settle in the image
  const diffuserMat = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'penthouse_lamp_diffuser',
      color: 0xfff3de,
      emissive: 0xffd7a0,
      emissiveIntensity: 1.65,
      roughness: 0.65,
      metalness: 0.0,
    })
  );

  const lampShadeMat = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'penthouse_linen_lampshade',
      color: 0xf5ebd9,
      emissive: 0xffcf94,
      emissiveIntensity: 0.95,
      roughness: 0.88,
      metalness: 0.0,
    })
  );

  const addBox = (
    name: string,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    castShadow = true,
    receiveShadow = true
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    scene.add(mesh);
    return mesh;
  };

  const { width: W, depth: D, height: H, terraceDepth } = PENTHOUSE_ROOM_DIMS;
  const halfW = W * 0.5;
  const halfD = D * 0.5;

  // --- ARCHITECTURE ---
  // Amber oak floor (solid slab, top face at Y = 0)
  const floorMesh = addBox('floor_amber_oak', W + 0.4, 0.16, D + 0.4, 0, -0.08, 0, floorMat, false, true);

  // Exterior travertine balcony terrace extending past -Z window
  addBox(
    'terrace_slab',
    W + 0.4,
    0.16,
    terraceDepth,
    0,
    -0.09,
    -halfD - terraceDepth * 0.5,
    travertineMat,
    true,
    true
  );
  // Terrace low glass balustrade + brass handrail (single plane facing inside)
  const railZ = -halfD - terraceDepth + 0.08;
  const railGlass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W, 1.02)), windowGlassMat);
  railGlass.name = 'terrace_balustrade_glass';
  railGlass.position.set(0, 0.5, railZ);
  scene.add(railGlass);
  addBox('terrace_handrail', W + 0.12, 0.05, 0.07, 0, 1.03, railZ, brassMat, true, true);
  for (let i = -2; i <= 2; i++) {
    addBox(`terrace_post_${i}`, 0.04, 1.02, 0.04, i * 2.4, 0.5, railZ, brassMat, true, true);
  }

  // Main recessed ceiling tray (bottom face at Y = 3.6)
  const ceilingMesh = addBox('ceiling_matte_tray', W + 0.4, 0.18, D + 0.4, 0, H + 0.09, 0, ceilingMat, true, true);

  // Perimeter dropped cove soffit beams (creates architectural depth + indirect bounce pocket)
  const soffitH = 0.24;
  const soffitY = H - soffitH * 0.5;
  addBox('soffit_back', W, soffitH, 0.72, 0, soffitY, halfD - 0.36, ceilingMat, true, true);
  addBox('soffit_left', 0.65, soffitH, D - 1.44, -halfW + 0.325, soffitY, 0, ceilingMat, true, true);
  addBox('soffit_right', 0.65, soffitH, D - 1.44, halfW - 0.325, soffitY, 0, ceilingMat, true, true);
  addBox('soffit_front_header', W, 0.2, 0.56, 0, H - 0.1, -halfD + 0.28, ceilingMat, true, true);

  // Walls
  addBox('wall_back_plaster', W + 0.4, H, 0.2, 0, H * 0.5, halfD + 0.1, wallPlasterMat, true, true);
  addBox('wall_left_plaster', 0.2, H, D + 0.4, -halfW - 0.1, H * 0.5, 0, wallPlasterMat, true, true);
  // Right wall: solid rear half + floor-to-ceiling corner window bay toward -Z
  addBox('wall_right_solid', 0.2, H, 4.4, halfW + 0.1, H * 0.5, 1.8, wallPlasterMat, true, true);
  // Feature travertine stone accent panel on back wall
  addBox('wall_back_travertine_panel', 4.4, H - 0.28, 0.07, -0.5, (H - 0.28) * 0.5, halfD - 0.035, travertineMat, true, true);
  // Subtle recessed baseboards
  addBox('baseboard_back', W, 0.09, 0.03, 0, 0.045, halfD - 0.015, walnutMat, false, true);
  addBox('baseboard_left', 0.03, 0.09, D, -halfW + 0.015, 0.045, 0, walnutMat, false, true);
  addBox('baseboard_right', 0.03, 0.09, 4.4, halfW - 0.015, 0.045, 1.8, walnutMat, false, true);

  // Panoramic -Z window brass mullions & delicate glazing
  const mullionXs = [-4.94, -2.5, 0.0, 2.5, 4.94];
  for (let i = 0; i < mullionXs.length; i++) {
    addBox(`window_mullion_${i}`, 0.065, H - 0.2, 0.09, mullionXs[i], (H - 0.2) * 0.5, -halfD + 0.04, brassMat, true, true);
  }
  addBox('window_sill_bottom', W, 0.06, 0.14, 0, 0.03, -halfD + 0.06, brassMat, true, true);
  addBox('window_rail_top', W, 0.08, 0.14, 0, H - 0.22, -halfD + 0.06, brassMat, true, true);
  const frontGlass = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(W - 0.16, H - 0.34)),
    windowGlassMat
  );
  frontGlass.name = 'window_glass_front';
  frontGlass.position.set(0, (H - 0.34) * 0.5 + 0.06, -halfD + 0.04);
  scene.add(frontGlass);

  // Right corner window mullions (-Z..-0.4 at X=+5.0)
  addBox('window_right_mullion_mid', 0.09, H - 0.2, 0.065, halfW - 0.04, (H - 0.2) * 0.5, -2.2, brassMat, true, true);
  addBox('window_right_mullion_rear', 0.09, H - 0.2, 0.065, halfW - 0.04, (H - 0.2) * 0.5, -0.43, brassMat, true, true);
  addBox('window_right_sill', 0.14, 0.06, 3.6, halfW - 0.06, 0.03, -2.2, brassMat, true, true);
  addBox('window_right_rail_top', 0.14, 0.08, 3.6, halfW - 0.06, H - 0.22, -2.2, brassMat, true, true);
  const rightGlass = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(3.55, H - 0.34)),
    windowGlassMat
  );
  rightGlass.name = 'window_right_glass';
  rightGlass.rotation.y = -Math.PI * 0.5;
  rightGlass.position.set(halfW - 0.04, (H - 0.34) * 0.5 + 0.06, -2.2);
  scene.add(rightGlass);

  // --- STATEMENT TERRACOTTA WOVEN RUG (hero warm floor bounce surface) ---
  const rugMesh = addBox('rug_terracotta', 5.6, 0.022, 4.1, -0.45, 0.011, -0.65, rugMat, false, true);

  // --- FURNITURE: L-SHAPED BOUCLE SOFA ---
  // Main base (facing -Z toward the panoramic sunset view)
  addBox('sofa_base_main', 3.4, 0.28, 0.96, -0.8, 0.14, 1.35, walnutMat);
  addBox('sofa_seat_main', 3.32, 0.18, 0.88, -0.8, 0.36, 1.35, boucleMat);
  addBox('sofa_back_main', 3.38, 0.52, 0.22, -0.8, 0.62, 1.74, boucleMat);
  addBox('sofa_arm_left', 0.22, 0.44, 0.96, -2.4, 0.42, 1.35, boucleMat);
  // Chaise return on right side
  addBox('sofa_base_chaise', 1.0, 0.28, 1.55, 0.42, 0.14, 0.32, walnutMat);
  addBox('sofa_seat_chaise', 0.96, 0.18, 1.5, 0.42, 0.36, 0.32, boucleMat);
  addBox('sofa_arm_right', 0.2, 0.42, 1.2, 0.82, 0.4, 0.82, boucleMat);
  // Throw cushions
  const cushion1 = addBox('cushion_cognac_1', 0.48, 0.42, 0.14, -1.95, 0.62, 1.52, cognacCushionMat);
  cushion1.rotation.set(-0.22, 0.18, 0);
  const cushion2 = addBox('cushion_ochre_1', 0.44, 0.38, 0.13, -1.48, 0.6, 1.54, ochreCushionMat);
  cushion2.rotation.set(-0.24, -0.1, 0);
  const cushion3 = addBox('cushion_cognac_2', 0.46, 0.4, 0.14, 0.22, 0.62, 1.52, cognacCushionMat);
  cushion3.rotation.set(-0.22, -0.25, 0);

  // --- TRAVERTINE COFFEE TABLE + DECOR ---
  addBox('coffee_table_top', 1.75, 0.08, 0.92, -0.85, 0.38, -0.25, travertineMat);
  addBox('coffee_table_leg_l', 0.1, 0.34, 0.72, -1.52, 0.17, -0.25, darkBronzeMat);
  addBox('coffee_table_leg_r', 0.1, 0.34, 0.72, -0.18, 0.17, -0.25, darkBronzeMat);
  // Ceramic vase + brass bowl on coffee table
  const vase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.075, 0.11, 0.28, 24)), ceramicWhiteMat);
  vase.name = 'coffee_table_vase';
  vase.position.set(-1.12, 0.56, -0.32);
  vase.castShadow = true;
  vase.receiveShadow = true;
  scene.add(vase);

  const bowl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.08, 0.07, 24)), brassMat);
  bowl.name = 'coffee_table_brass_bowl';
  bowl.position.set(-0.56, 0.455, -0.18);
  bowl.castShadow = true;
  bowl.receiveShadow = true;
  scene.add(bowl);

  // Stacked design books
  addBox('coffee_book_bottom', 0.34, 0.036, 0.25, -0.85, 0.438, -0.45, terracottaClayMat);
  addBox('coffee_book_top', 0.28, 0.032, 0.21, -0.84, 0.472, -0.45, ceramicWhiteMat);

  // --- ACCENT LOUNGE ARMCHAIR (angled toward sofa across rug) ---
  const chairGroup = new THREE.Group();
  chairGroup.position.set(1.62, 0, -1.45);
  chairGroup.rotation.y = -2.35;
  const chairSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.74, 0.16, 0.72)), linenChairMat);
  chairSeat.position.set(0, 0.38, 0);
  chairSeat.castShadow = true;
  chairSeat.receiveShadow = true;
  chairGroup.add(chairSeat);
  const chairBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.74, 0.46, 0.14)), linenChairMat);
  chairBack.position.set(0, 0.64, -0.29);
  chairBack.rotation.x = -0.14;
  chairBack.castShadow = true;
  chairBack.receiveShadow = true;
  chairGroup.add(chairBack);
  for (const lx of [-0.3, 0.3]) {
    for (const lz of [-0.28, 0.28]) {
      const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.016, 0.34, 10)), walnutMat);
      leg.position.set(lx, 0.17, lz);
      leg.castShadow = true;
      chairGroup.add(leg);
    }
  }
  scene.add(chairGroup);

  // --- WALNUT CREDENZA + FRAMED COASTAL ART (LEFT WALL) ---
  addBox('credenza_body', 0.48, 0.56, 2.55, -4.64, 0.46, 0.35, walnutMat);
  addBox('credenza_leg_1', 0.04, 0.18, 0.04, -4.48, 0.09, -0.78, brassMat);
  addBox('credenza_leg_2', 0.04, 0.18, 0.04, -4.8, 0.09, -0.78, brassMat);
  addBox('credenza_leg_3', 0.04, 0.18, 0.04, -4.48, 0.09, 1.48, brassMat);
  addBox('credenza_leg_4', 0.04, 0.18, 0.04, -4.8, 0.09, 1.48, brassMat);

  const artMat = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'penthouse_coastal_artwork',
      color: artTex ? 0xffffff : 0xd9844e,
      map: artTex ?? null,
      roughness: 0.62,
      metalness: 0.0,
    })
  );
  addBox('art_frame_left', 0.05, 1.24, 1.72, -4.95, 1.76, 0.35, brassMat);
  addBox('art_canvas_left', 0.02, 1.14, 1.62, -4.92, 1.76, 0.35, artMat, false, true);

  // Terracotta planter & sculptural indoor palm near panoramic window
  const pot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.2, 0.56, 20)), terracottaClayMat);
  pot.name = 'planter_terracotta';
  pot.position.set(-3.75, 0.28, -2.55);
  pot.castShadow = true;
  pot.receiveShadow = true;
  scene.add(pot);
  const frondGeo = trackGeo(new THREE.ConeGeometry(0.14, 1.15, 5));
  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * Math.PI * 2;
    const frond = new THREE.Mesh(frondGeo, leafMat);
    frond.position.set(
      -3.75 + Math.cos(angle) * 0.26,
      1.1 + (i % 2) * 0.16,
      -2.55 + Math.sin(angle) * 0.26
    );
    frond.rotation.z = -Math.cos(angle) * 0.62;
    frond.rotation.x = Math.sin(angle) * 0.62;
    frond.castShadow = true;
    frond.receiveShadow = true;
    scene.add(frond);
  }

  // --- DINING TABLE + 4 CHAIRS ---
  addBox('dining_table_top', 2.0, 0.07, 1.08, 2.75, 0.74, 1.55, walnutMat);
  for (const dx of [-0.82, 0.82]) {
    for (const dz of [-0.38, 0.38]) {
      addBox(`dining_leg_${dx}_${dz}`, 0.065, 0.71, 0.065, 2.75 + dx, 0.355, 1.55 + dz, darkBronzeMat);
    }
  }
  const diningChairCoords: Array<[number, number, number]> = [
    [2.28, 0.82, 0],
    [3.22, 0.82, 0],
    [2.28, 2.28, Math.PI],
    [3.22, 2.28, Math.PI],
  ];
  diningChairCoords.forEach(([cx, cz, ry], idx) => {
    const cg = new THREE.Group();
    cg.name = `dining_chair_${idx}`;
    cg.position.set(cx, 0, cz);
    cg.rotation.y = ry;
    const seat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.06, 0.44)), linenChairMat);
    seat.position.set(0, 0.45, 0);
    seat.castShadow = true;
    seat.receiveShadow = true;
    cg.add(seat);
    const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.4, 0.05)), walnutMat);
    back.position.set(0, 0.68, -0.2);
    back.castShadow = true;
    back.receiveShadow = true;
    cg.add(back);
    for (const lx of [-0.19, 0.19]) {
      for (const lz of [-0.18, 0.18]) {
        const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.016, 0.012, 0.43, 8)), darkBronzeMat);
        leg.position.set(lx, 0.215, lz);
        leg.castShadow = true;
        cg.add(leg);
      }
    }
    scene.add(cg);
  });

  // --- PHYSICAL LAMP HOUSINGS (area lights placed cleanly outside occluding meshes) ---
  // 1. Dining linear brass pendant
  addBox('pendant_stem_left', 0.015, 1.3, 0.015, 2.15, 2.95, 1.55, brassMat, false, false);
  addBox('pendant_stem_right', 0.015, 1.3, 0.015, 3.35, 2.95, 1.55, brassMat, false, false);
  addBox('pendant_housing', 1.65, 0.08, 0.26, 2.75, 2.28, 1.55, brassMat, true, true);
  addBox('pendant_diffuser', 1.54, 0.02, 0.18, 2.75, 2.23, 1.55, diffuserMat, false, false);

  // 2. Floor reading lamp beside sofa
  const lampBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.24, 0.04, 24)), darkBronzeMat);
  lampBase.position.set(-3.45, 0.02, 1.35);
  lampBase.castShadow = true;
  lampBase.receiveShadow = true;
  scene.add(lampBase);
  const lampPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.022, 1.68, 12)), brassMat);
  lampPole.position.set(-3.45, 0.86, 1.35);
  lampPole.castShadow = true;
  scene.add(lampPole);
  const lampShade = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.22, 0.28, 0.34, 24, 1, true)),
    lampShadeMat
  );
  lampShade.position.set(-3.45, 1.76, 1.35);
  lampShade.castShadow = false;
  scene.add(lampShade);

  // 3. Ceiling cove diffuser strip tucked on back soffit inner lip
  addBox('cove_strip_diffuser', 4.6, 0.03, 0.06, -0.4, 3.36, 3.24, diffuserMat, false, false);

  // --- 3-SOURCE LIGHTING RIG: SUN + HDRI + REAL AREA LIGHTS ---
  const sunMeta: PenthouseSunMeta = {
    position: [-5.8, 4.4, -12.6],
    target: [0.25, 0.15, -0.45],
    colorHex: '#ffd79e',
    intensity: 4.8,
    elevationDeg: 18.2,
  };
  const sunLight = new THREE.DirectionalLight(sunMeta.colorHex, sunMeta.intensity);
  sunLight.name = 'penthouse_sun_key';
  sunLight.position.set(...sunMeta.position);
  sunLight.target.position.set(...sunMeta.target);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 1.0;
  sunLight.shadow.camera.far = 28.0;
  sunLight.shadow.camera.left = -8.5;
  sunLight.shadow.camera.right = 8.5;
  sunLight.shadow.camera.top = 7.0;
  sunLight.shadow.camera.bottom = -5.5;
  sunLight.shadow.bias = -0.0003;
  sunLight.shadow.normalBias = 0.02;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const areaLightMeta: PenthouseAreaLightMeta[] = [
    {
      id: 'dining_pendant',
      label: 'Dining Brass Pendant',
      position: [2.75, 2.19, 1.55],
      lookAt: [2.75, 0.0, 1.55],
      width: 1.52,
      height: 0.22,
      colorHex: '#ffdfb5',
      intensity: 10.5,
    },
    {
      id: 'ceiling_cove',
      label: 'Back Cove Linear Strip',
      position: [-0.4, 3.31, 3.16],
      lookAt: [-0.4, 3.58, 0.2],
      width: 4.4,
      height: 0.16,
      colorHex: '#ffe7c7',
      intensity: 4.2,
    },
    {
      id: 'floor_lamp',
      label: 'Reading Floor Lamp',
      position: [-3.45, 1.55, 1.35],
      lookAt: [-3.45, 0.0, 1.35],
      width: 0.44,
      height: 0.44,
      colorHex: '#ffd7a3',
      intensity: 9.0,
    },
  ];

  const areaLights: THREE.RectAreaLight[] = areaLightMeta.map((meta) => {
    const light = new THREE.RectAreaLight(meta.colorHex, meta.intensity, meta.width, meta.height);
    light.name = `penthouse_area_${meta.id}`;
    light.position.set(...meta.position);
    light.lookAt(...meta.lookAt);
    scene.add(light);
    return light;
  });

  // Gentle hemisphere fill strictly low so raster preview isn't pitch black inside shadows;
  // zero effect on WebGLPathTracer (which computes real 6-bounce GI from sun + HDRI + area lights!)
  // NOTE: We intentionally do NOT add a HemisphereLight to `scene` so the path tracer stays
  // strictly physically lit by sun + HDRI + real area lights only.

  return {
    scene,
    sunLight,
    areaLights,
    sunMeta,
    areaLightMeta,
    hdriTexture,
    usingProceduralHdri,
    ceilingMesh,
    floorMesh,
    rugMesh,
    dispose: () => {
      ownedGeometries.forEach((g) => g.dispose());
      ownedMaterials.forEach((m) => m.dispose());
      ownedTextures.forEach((t) => t.dispose());
      sunLight.dispose();
    },
  };
}
