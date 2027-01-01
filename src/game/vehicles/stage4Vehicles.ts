import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { VEHICLE_PBR_ROUGHNESS } from '../world/pbrMaterialSystem';
import {
  computeBrakeLightState,
  createBrakeLightGlowAssembly,
} from '../world/emissiveGlowSystem';
import {
  MIRROR_CLEARCOAT_ROUGHNESS,
  applyMirrorClearcoatFresnel,
} from './clearcoatFresnelPaint';

/**
 * STAGE 4 — VEHICLES, CAR CONCEPT LOADER & TRAFFIC SIGNALS
 *
 * External Asset Credit & Licence:
 *   "Car Concept" by Eric Chadwick
 *   CC BY 4.0 Licence — Khronos glTF-Sample-Assets
 *   Source: https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept
 *
 * Placement guide when providing the GLB:
 *   Place the file at: public/assets/models/vehicles/car_concept.glb
 *   When absent, this module seamlessly provides rounded bevelled PBR vehicles
 *   with glossy metallic paint, dark reflective glass, spoked spinning/steering
 *   wheels, mirrors, lights, number plates, and posed riders.
 */

export const CAR_CONCEPT_GLB_URL = '/assets/models/vehicles/car_concept.glb';

export const STAGE4_CAR_PAINT_COLORS = {
  red: 0xb91c1c,
  blue: 0x1d4ed8,
  white: 0xf1f5f9,
  black: 0x141820,
  silver: 0xcbd5e1,
  yellow: 0xeab308,
  green: 0x15803d,
} as const;

export const STAGE4_SIGNAL_CYCLE_SEC = 10;
export const STAGE4_AMBER_DURATION_SEC = 2;

export interface WheelRigEntry {
  steerPivot: THREE.Group;
  spinPivot: THREE.Group;
  radius: number;
  isFront: boolean;
}

/**
 * Pure 10-second traffic light phase solver with exact 2-second amber phases:
 *   0..3 s: NS Green  / EW Red
 *   3..5 s: NS Amber  / EW Red   (2 s amber)
 *   5..8 s: NS Red    / EW Green
 *   8..10s: NS Red    / EW Amber (2 s amber)
 */
export function computeStage4SignalPhase(timerSec: number): {
  ns: 'green' | 'amber' | 'red';
  ew: 'green' | 'amber' | 'red';
  wrappedTimer: number;
} {
  const t = ((timerSec % STAGE4_SIGNAL_CYCLE_SEC) + STAGE4_SIGNAL_CYCLE_SEC) % STAGE4_SIGNAL_CYCLE_SEC;
  if (t < 3) return { ns: 'green', ew: 'red', wrappedTimer: t };
  if (t < 5) return { ns: 'amber', ew: 'red', wrappedTimer: t };
  if (t < 8) return { ns: 'red', ew: 'green', wrappedTimer: t };
  return { ns: 'red', ew: 'amber', wrappedTimer: t };
}

/**
 * Spins all wheels proportional to rolling distance and steers front wheel hubs smoothly.
 */
export function updateVehicleWheelsAndSteer(
  vehicleGroup: THREE.Group,
  speedMps: number,
  steerAngleRad: number,
  dt: number
): void {
  const wheelRig = vehicleGroup.userData.stage4Wheels as WheelRigEntry[] | undefined;
  if (!wheelRig || wheelRig.length === 0) return;
  const clampedSteer = Math.max(-0.48, Math.min(0.48, steerAngleRad));
  for (const w of wheelRig) {
    if (w.radius > 0.05) {
      w.spinPivot.rotation.x += (speedMps / w.radius) * dt;
    }
    if (w.isFront) {
      w.steerPivot.rotation.y = clampedSteer;
    }
  }
}

let _carConceptTemplateCache: Promise<THREE.Group | null> | null = null;
let _missingCarWarned = false;
const CAR_CONCEPT_PAINT_REGEX = /(paint|body|chassis|car_color)/i;

function warnMissingCarConceptFile(reason: string): void {
  if (_missingCarWarned) return;
  _missingCarWarned = true;
  console.warn(
    `[UrbanVerse] Missing car GLB "${CAR_CONCEPT_GLB_URL}" (${reason}). ` +
      `Add this file at public/assets/models/vehicles/car_concept.glb. Using procedural car fallback.`
  );
}

function loadCarConceptTemplateOnce(): Promise<THREE.Group | null> {
  if (_carConceptTemplateCache) return _carConceptTemplateCache;

  _carConceptTemplateCache = (async (): Promise<THREE.Group | null> => {
    if (typeof window === 'undefined' || typeof fetch === 'undefined') return null;
    try {
      const resp = await fetch(CAR_CONCEPT_GLB_URL, { method: 'HEAD' });
      const contentType = resp.headers.get('content-type') || '';
      if (!resp.ok || /text\/html/i.test(contentType)) {
        warnMissingCarConceptFile(
          !resp.ok ? `HTTP ${resp.status}` : 'received HTML fallback instead of GLB binary'
        );
        return null;
      }

      const loader = new GLTFLoader();
      const gltf = await loader.loadAsync(CAR_CONCEPT_GLB_URL);
      const root = gltf.scene;
      root.updateMatrixWorld(true);

      // Normalize once to standard ~4.4 m car length with tyres resting cleanly on y = 0
      const box = new THREE.Box3().setFromObject(root);
      const size = new THREE.Vector3();
      box.getSize(size);
      const longestHorizontal = Math.max(size.x, size.z);
      if (longestHorizontal > 0.5) {
        const s = 4.4 / longestHorizontal;
        root.scale.multiplyScalar(s);
        root.position.y -= box.min.y * s;
        // Align longest axis with local +Z forward convention if model is oriented along X
        if (size.x > size.z * 1.2) {
          root.rotation.y = Math.PI / 2;
        }
      }

      root.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        obj.castShadow = true;
        obj.receiveShadow = true;
      });
      return root;
    } catch (err) {
      warnMissingCarConceptFile(err instanceof Error ? err.message : String(err));
      return null;
    }
  })();

  return _carConceptTemplateCache;
}

/**
 * Loads Khronos "Car Concept" by Eric Chadwick (CC BY 4.0) ONCE, caches it,
 * and returns a cloned THREE.Group with per-instance recolored paint materials.
 * Logs a clear console warning once and returns null gracefully if absent.
 */
export async function tryLoadCarConceptGlb(
  paintColorHex?: number
): Promise<THREE.Group | null> {
  const template = await loadCarConceptTemplateOnce();
  if (!template) return null;

  const clone = template.clone(true);
  if (paintColorHex !== undefined) {
    clone.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      if (Array.isArray(obj.material)) {
        obj.material = obj.material.map((m) => {
          if (
            m instanceof THREE.MeshStandardMaterial &&
            CAR_CONCEPT_PAINT_REGEX.test(m.name || obj.name)
          ) {
            const copy = m.clone();
            copy.color.setHex(paintColorHex);
            copy.roughness = VEHICLE_PBR_ROUGHNESS.carPaint;
            copy.metalness = 0.72;
            copy.needsUpdate = true;
            return copy;
          }
          return m;
        });
      } else if (
        obj.material instanceof THREE.MeshStandardMaterial &&
        CAR_CONCEPT_PAINT_REGEX.test(obj.material.name || obj.name)
      ) {
        const copy = obj.material.clone();
        copy.color.setHex(paintColorHex);
        copy.roughness = VEHICLE_PBR_ROUGHNESS.carPaint;
        copy.metalness = 0.72;
        copy.needsUpdate = true;
        obj.material = copy;
      }
    });
  }
  return clone;
}

/**
 * Attaches a cloned car_concept.glb onto a procedural vehicleGroup, hiding the fallback
 * shell children once loaded while keeping position, rotation, and contact shadow/glows.
 */
export async function attachCarConceptGlbToVehicle(
  vehicleGroup: THREE.Group,
  paintColorHex?: number,
  isDisposed?: () => boolean
): Promise<boolean> {
  const glb = await tryLoadCarConceptGlb(paintColorHex);
  if (!glb || isDisposed?.()) return false;
  if (vehicleGroup.userData.carConceptGlbRoot) return true;

  for (const child of vehicleGroup.children) {
    if (child.userData?.keepWithGlbCar) continue;
    child.visible = false;
  }
  glb.name = 'glb_car_concept';
  vehicleGroup.add(glb);
  vehicleGroup.userData.carConceptGlbRoot = glb;
  return true;
}

export function resetCarConceptCacheForTest(): void {
  _carConceptTemplateCache = null;
  _missingCarWarned = false;
}

const _plateCache = new Map<string, THREE.CanvasTexture | null>();
function getPlateTexture(text: string, bg = '#f8fafc'): THREE.CanvasTexture | null {
  const key = `${text}|${bg}`;
  if (_plateCache.has(key)) return _plateCache.get(key)!;
  if (typeof document === 'undefined') {
    _plateCache.set(key, null);
    return null;
  }
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 40;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, c.width - 4, c.height - 4);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, c.width / 2, c.height / 2 + 1);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _plateCache.set(key, tex);
  return tex;
}

function makePlateMesh(text: string, width = 0.44, height = 0.13, bg = '#f8fafc'): THREE.Mesh {
  const tex = getPlateTexture(text, bg);
  const mat = new THREE.MeshStandardMaterial({
    color: tex ? 0xffffff : 0xf1f5f9,
    map: tex,
    roughness: 0.42,
    metalness: 0.15,
  });
  return new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.02), mat);
}

/**
 * Builds a round rubber tyre with sidewall profile, metallic alloy rim, hub cap, and radial spokes.
 */
export function createSpokedWheelAssembly(
  radius: number,
  width: number,
  tireMat: THREE.Material,
  rimMat: THREE.Material,
  spokeCount = 5,
  isFront = false
): WheelRigEntry {
  const steerPivot = new THREE.Group();
  const spinPivot = new THREE.Group();
  steerPivot.add(spinPivot);

  const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 16);
  tireGeo.rotateZ(Math.PI / 2);
  const tire = new THREE.Mesh(tireGeo, tireMat);
  tire.castShadow = true;
  spinPivot.add(tire);

  const rimRadius = radius * 0.64;
  const barrelGeo = new THREE.CylinderGeometry(rimRadius, rimRadius, width + 0.012, 14, 1, true);
  barrelGeo.rotateZ(Math.PI / 2);
  const barrel = new THREE.Mesh(barrelGeo, rimMat);
  spinPivot.add(barrel);

  const lipGeo = new THREE.TorusGeometry(rimRadius, radius * 0.055, 6, 16);
  lipGeo.rotateY(Math.PI / 2);
  const lipOut = new THREE.Mesh(lipGeo, rimMat);
  lipOut.position.x = width * 0.46;
  const lipIn = lipOut.clone();
  lipIn.position.x = -width * 0.46;
  spinPivot.add(lipOut, lipIn);

  // Distinct radial spokes visible on both wheel faces
  const spokeThick = Math.max(0.016, radius * 0.075);
  const spokeGeo = new THREE.BoxGeometry(width * 0.96, rimRadius * 1.9, spokeThick);
  for (let i = 0; i < spokeCount; i++) {
    const spoke = new THREE.Mesh(spokeGeo, rimMat);
    spoke.rotation.x = (i * Math.PI) / spokeCount;
    spinPivot.add(spoke);
  }

  const hubGeo = new THREE.CylinderGeometry(radius * 0.16, radius * 0.16, width + 0.032, 10);
  hubGeo.rotateZ(Math.PI / 2);
  spinPivot.add(new THREE.Mesh(hubGeo, rimMat));

  return { steerPivot, spinPivot, radius, isFront };
}

function makeMirror(bodyMat: THREE.Material, glassMat: THREE.Material, side: 1 | -1, x: number, y: number, z: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.035, 0.04), bodyMat);
  stalk.position.x = side * 0.05;
  const housing = new THREE.Mesh(new RoundedBoxGeometry(0.15, 0.095, 0.11, 2, 0.025), bodyMat);
  housing.position.x = side * 0.12;
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.07), glassMat);
  glass.position.set(side * 0.12, 0, -0.058);
  glass.rotation.y = Math.PI;
  g.add(stalk, housing, glass);
  return g;
}

function makeRiderGroup(
  shirtHex: number,
  pantsHex: number,
  helmetHex: number,
  skinHex: number,
  leanForwardRad: number,
  seatY: number,
  seatZ: number
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(0, seatY, seatZ);

  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.82 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsHex, roughness: 0.85 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.7 });
  const helmetMat = new THREE.MeshStandardMaterial({ color: helmetHex, roughness: 0.24, metalness: 0.45 });
  const visorMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.9 });

  const hips = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.14, 0.22, 2, 0.04), pantsMat);
  hips.position.set(0, 0.06, 0);
  g.add(hips);

  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.1, 0);
  torsoPivot.rotation.x = leanForwardRad;
  g.add(torsoPivot);

  const torso = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.48, 0.2, 2, 0.05), shirtMat);
  torso.position.y = 0.26;
  torso.castShadow = true;
  torsoPivot.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 10), skinMat);
  head.position.set(0, 0.62, 0.02);
  torsoPivot.add(head);

  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.132, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.64),
    helmetMat
  );
  helmet.position.set(0, 0.635, 0.01);
  torsoPivot.add(helmet);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.075, 0.06), visorMat);
  visor.position.set(0, 0.615, 0.11);
  torsoPivot.add(visor);

  // Arms reaching forward to handlebars
  for (const side of [-1, 1] as const) {
    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.036, 0.34, 8), shirtMat);
    upperArm.position.set(side * 0.185, 0.37, 0.12);
    upperArm.rotation.x = -0.85 - leanForwardRad * 0.3;
    torsoPivot.add(upperArm);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.38, 8), pantsMat);
    thigh.position.set(side * 0.11, -0.02, 0.16);
    thigh.rotation.x = 1.32;
    g.add(thigh);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.038, 0.36, 8), pantsMat);
    shin.position.set(side * 0.11, -0.22, 0.3);
    shin.rotation.x = 0.25;
    g.add(shin);
  }
  return g;
}

const _shutterCache = new Map<string, THREE.CanvasTexture | null>();
function getCargoDoorTexture(kind: 'shutter' | 'double_door'): THREE.CanvasTexture | null {
  if (_shutterCache.has(kind)) return _shutterCache.get(kind)!;
  if (typeof document === 'undefined') {
    _shutterCache.set(kind, null);
    return null;
  }
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  if (kind === 'shutter') {
    ctx.fillStyle = '#dce2ea';
    ctx.fillRect(0, 0, 256, 256);
    // Steel frame border
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, 242, 242);
    // Roll-up horizontal slats with shadow lip
    for (let y = 24; y < 238; y += 16) {
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(16, y, 224, 3);
      ctx.fillStyle = '#eef2f6';
      ctx.fillRect(16, y + 3, 224, 11);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(16, y + 14, 224, 2);
    }
    // Bottom steel latch bar + handle
    ctx.fillStyle = '#475569';
    ctx.fillRect(20, 220, 216, 12);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(104, 214, 48, 20);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(24, 26, 24, 10);
    ctx.fillRect(208, 26, 24, 10);
  } else {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 246, 246);
    // Center seam
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(126, 8, 4, 240);
    // Rear dark windows
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(28, 30, 82, 74);
    ctx.fillRect(146, 30, 82, 74);
    // Vertical locking bars & latches
    ctx.fillStyle = '#64748b';
    ctx.fillRect(110, 120, 8, 118);
    ctx.fillRect(138, 120, 8, 118);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(104, 158, 16, 28);
    // Subtle chevron trim stripe
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(12, 198, 108, 16);
    ctx.fillRect(136, 198, 108, 16);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _shutterCache.set(kind, tex);
  return tex;
}

/**
 * Rounded metallic PBR sedan, SUV, taxi, emergency cruiser, or van with sloped windshields,
 * wheel arch trim, dark reflective glass, mirrors, plates & spoked spinning/steering wheels.
 */
export function createRoundedStage4CarMesh(
  colorHex: number,
  variant: 'sedan' | 'suv' | 'taxi' | 'emergency' | 'van' = 'sedan'
): THREE.Group {
  const group = new THREE.Group();
  const bodyMat = applyMirrorClearcoatFresnel(
    new THREE.MeshPhysicalMaterial({
      color: colorHex,
      roughness: VEHICLE_PBR_ROUGHNESS.carPaint,
      metalness: 0.76,
      clearcoat: 1.0,
      clearcoatRoughness: MIRROR_CLEARCOAT_ROUGHNESS,
    }),
    { clearcoat: 1.0, clearcoatRoughness: MIRROR_CLEARCOAT_ROUGHNESS, fresnelSheenStrength: 1.1 }
  );
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.56,
    metalness: 0.25,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b1220,
    roughness: 0.08,
    metalness: 0.88,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x16181d,
    roughness: VEHICLE_PBR_ROUGHNESS.tires,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xd1d5db,
    roughness: VEHICLE_PBR_ROUGHNESS.chrome,
    metalness: 0.88,
  });
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfef08a,
    emissiveIntensity: 0.95,
    toneMapped: false,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xff222d,
    emissive: 0xff1622,
    emissiveIntensity: 1.6,
    roughness: 0.18,
    toneMapped: false,
  });

  const lowerH = variant === 'suv' || variant === 'van' ? 0.58 : 0.48;
  const lower = new THREE.Mesh(new RoundedBoxGeometry(1.9, lowerH, 4.2, 3, 0.13), bodyMat);
  lower.position.y = 0.48;
  lower.castShadow = true;
  lower.receiveShadow = true;
  group.add(lower);

  // Subtle sculpted hood wedge tapering down toward nose
  const hood = new THREE.Mesh(new RoundedBoxGeometry(1.76, 0.12, 1.32, 2, 0.05), bodyMat);
  hood.position.set(0, 0.72, 1.24);
  hood.rotation.x = 0.11;
  group.add(hood);

  // Rounded front & rear bumpers + side skirts
  const bumperGeo = new RoundedBoxGeometry(1.94, 0.2, 0.3, 2, 0.07);
  const fBumper = new THREE.Mesh(bumperGeo, trimMat);
  fBumper.position.set(0, 0.33, 2.02);
  const rBumper = new THREE.Mesh(bumperGeo, trimMat);
  rBumper.position.set(0, 0.33, -2.02);
  const skirtGeo = new RoundedBoxGeometry(1.94, 0.08, 2.15, 2, 0.02);
  const skirts = new THREE.Mesh(skirtGeo, trimMat);
  skirts.position.set(0, 0.27, 0);
  group.add(fBumper, rBumper, skirts);

  // Dark wheel-arch eyebrows framing each wheel well
  const archGeo = new THREE.TorusGeometry(0.39, 0.045, 6, 14, Math.PI);
  archGeo.rotateY(Math.PI / 2);
  for (const [ax, az] of [
    [0.91, 1.28],
    [-0.91, 1.28],
    [0.91, -1.28],
    [-0.91, -1.28],
  ]) {
    const arch = new THREE.Mesh(archGeo, trimMat);
    arch.position.set(ax, 0.33, az);
    group.add(arch);
  }

  // Sculpted cabin with narrower rounded greenhouse, sloped front/rear glass & curved roof
  const isBoxy = variant === 'van' || variant === 'suv';
  const cabLen = isBoxy ? 2.55 : 1.72;
  const cabH = variant === 'van' ? 0.62 : 0.46;
  const cabZ = variant === 'van' ? -0.35 : -0.18;

  const glassBand = new THREE.Mesh(new RoundedBoxGeometry(1.56, cabH * 0.9, cabLen, 3, 0.11), glassMat);
  glassBand.position.set(0, 0.89, cabZ);
  glassBand.castShadow = true;
  group.add(glassBand);

  // Sloped front windshield blending hood to roof
  const fWind = new THREE.Mesh(new RoundedBoxGeometry(1.48, 0.5, 0.08, 2, 0.025), glassMat);
  fWind.position.set(0, 0.88, cabZ + cabLen * 0.5 + 0.14);
  fWind.rotation.x = isBoxy ? -0.38 : -0.78;
  group.add(fWind);

  // Sloped rear window blending roof to trunk deck
  const rWind = new THREE.Mesh(new RoundedBoxGeometry(1.46, 0.48, 0.08, 2, 0.025), glassMat);
  rWind.position.set(0, 0.88, cabZ - cabLen * 0.5 - 0.13);
  rWind.rotation.x = isBoxy ? 0.18 : 0.72;
  group.add(rWind);

  const roofCap = new THREE.Mesh(new RoundedBoxGeometry(1.48, 0.12, cabLen * 0.92, 2, 0.05), bodyMat);
  roofCap.position.set(0, 0.89 + cabH * 0.47, cabZ - 0.02);
  group.add(roofCap);

  // Body-colored B-pillar trim splitting front & rear side windows
  for (const sx of [-0.77, 0.77]) {
    const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.05, cabH * 0.86, 0.12), trimMat);
    bPillar.position.set(sx, 0.89, cabZ - 0.02);
    group.add(bPillar);
  }

  // Chrome front grille
  const grille = new THREE.Mesh(new RoundedBoxGeometry(0.92, 0.18, 0.08, 2, 0.03), rimMat);
  grille.position.set(0, 0.46, 2.1);
  group.add(grille);

  // Side mirrors with stems & reflective glass
  group.add(makeMirror(bodyMat, glassMat, 1, 0.94, 0.78, 0.56));
  group.add(makeMirror(bodyMat, glassMat, -1, -0.94, 0.78, 0.56));

  // Headlights & glowing brake light bar
  for (const hx of [-0.66, 0.66]) {
    const hl = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.12, 0.09, 2, 0.03), headMat);
    hl.position.set(hx, 0.52, 2.09);
    const tl = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.12, 0.09, 2, 0.03), tailMat);
    tl.position.set(hx, 0.54, -2.09);
    group.add(hl, tl);
  }
  const tailStrip = new THREE.Mesh(new RoundedBoxGeometry(1.1, 0.06, 0.06, 2, 0.02), tailMat);
  tailStrip.position.set(0, 0.54, -2.09);
  group.add(tailStrip);

  // Front & rear number plates
  const plateCode =
    variant === 'taxi'
      ? 'VB 01 TX 402'
      : variant === 'emergency'
        ? 'VB 99 PD 11'
        : `VB ${((colorHex & 0xff) % 89) + 10} ${(colorHex >> 4) & 0x99}`;
  const fPlate = makePlateMesh(plateCode, 0.46, 0.13, variant === 'taxi' ? '#fde047' : '#f8fafc');
  fPlate.position.set(0, 0.34, 2.18);
  const rPlate = makePlateMesh(plateCode, 0.46, 0.13, variant === 'taxi' ? '#fde047' : '#f8fafc');
  rPlate.position.set(0, 0.34, -2.18);
  group.add(fPlate, rPlate);

  if (variant === 'taxi') {
    const sign = new THREE.Mesh(new RoundedBoxGeometry(0.58, 0.17, 0.24, 2, 0.04), headMat);
    sign.position.set(0, 1.24, -0.08);
    group.add(sign);
  } else if (variant === 'emergency') {
    const redBar = new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.13, 0.2, 2, 0.04), tailMat);
    redBar.position.set(0.28, 1.2, -0.08);
    const blueMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.4,
      toneMapped: false,
    });
    const blueBar = new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.13, 0.2, 2, 0.04), blueMat);
    blueBar.position.set(-0.28, 1.2, -0.08);
    group.add(redBar, blueBar);
  }

  const civBrakeGlow = createBrakeLightGlowAssembly({
    barWidth: 2.15,
    flareY: 0.54,
    flareZ: -2.18,
    poolWidth: 3.3,
    poolLength: 4.1,
    poolStartZ: -1.86,
  });
  civBrakeGlow.applyState(
    computeBrakeLightState({
      isBraking: false,
      isReversing: false,
      isStoppedOrSlow: false,
      isParkedRunning: false,
    })
  );
  group.add(civBrakeGlow.group);
  group.userData.tailMat = tailMat;
  group.userData.brakeGlow = civBrakeGlow;

  // 4 spoked wheels with front steering hubs
  const wheelEntries: WheelRigEntry[] = [];
  const wheelCoords: [number, number, number, boolean][] = [
    [0.92, 0.33, 1.28, true],
    [-0.92, 0.33, 1.28, true],
    [0.92, 0.33, -1.28, false],
    [-0.92, 0.33, -1.28, false],
  ];
  for (const [wx, wy, wz, isFront] of wheelCoords) {
    const entry = createSpokedWheelAssembly(0.33, 0.23, tireMat, rimMat, 5, isFront);
    entry.steerPivot.position.set(wx, wy, wz);
    group.add(entry.steerPivot);
    wheelEntries.push(entry);
  }
  group.userData.stage4Wheels = wheelEntries;
  return group;
}

/**
 * Rounded PBR City Transit Bus with wraparound dark glass, rear window/louver grille,
 * bumpers, mirrors, route board, lights & 6 spoked wheels.
 */
export function createStage4BusMesh(): THREE.Group {
  const bus = new THREE.Group();
  const bodyMat = applyMirrorClearcoatFresnel(new THREE.MeshPhysicalMaterial({ color: 0xf1f5f9, roughness: VEHICLE_PBR_ROUGHNESS.carPaint, metalness: 0.28, clearcoat: 0.85, clearcoatRoughness: 0.04 }), { clearcoat: 0.85, clearcoatRoughness: 0.04, fresnelSheenStrength: 0.9 });
  const liveryMat = applyMirrorClearcoatFresnel(new THREE.MeshPhysicalMaterial({ color: 0x0284c7, roughness: VEHICLE_PBR_ROUGHNESS.carPaint, metalness: 0.45, clearcoat: 0.9, clearcoatRoughness: 0.035 }), { clearcoat: 0.9, clearcoatRoughness: 0.035, fresnelSheenStrength: 0.95 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.62, metalness: 0.25 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x0b1220, roughness: 0.08, metalness: 0.88, clearcoat: 1.0 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: VEHICLE_PBR_ROUGHNESS.tires });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: VEHICLE_PBR_ROUGHNESS.chrome, metalness: 0.88 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfef08a, emissiveIntensity: 0.9, toneMapped: false });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xff222d, emissive: 0xff1622, emissiveIntensity: 1.35, toneMapped: false });
  const routeMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.85, toneMapped: false });

  const body = new THREE.Mesh(new RoundedBoxGeometry(2.58, 2.52, 9.25, 3, 0.22), bodyMat);
  body.position.y = 1.68;
  body.castShadow = true;
  bus.add(body);

  const stripe = new THREE.Mesh(new RoundedBoxGeometry(2.62, 0.68, 9.28, 2, 0.08), liveryMat);
  stripe.position.y = 1.02;
  bus.add(stripe);

  const sideGlass = new THREE.Mesh(new RoundedBoxGeometry(2.63, 0.96, 8.0, 2, 0.06), glassMat);
  sideGlass.position.y = 2.08;
  bus.add(sideGlass);

  // Front windshield + rear dark glass window & engine louvers
  const windshield = new THREE.Mesh(new RoundedBoxGeometry(2.38, 1.18, 0.14, 2, 0.05), glassMat);
  windshield.position.set(0, 2.04, 4.62);
  const rearWin = new THREE.Mesh(new RoundedBoxGeometry(2.22, 0.86, 0.12, 2, 0.04), glassMat);
  rearWin.position.set(0, 2.1, -4.62);
  const rearGrille = new THREE.Mesh(new RoundedBoxGeometry(1.75, 0.42, 0.08, 2, 0.02), trimMat);
  rearGrille.position.set(0, 0.92, -4.63);
  const fBumper = new THREE.Mesh(new RoundedBoxGeometry(2.62, 0.24, 0.2, 2, 0.05), trimMat);
  fBumper.position.set(0, 0.52, 4.62);
  const rBumper = new THREE.Mesh(new RoundedBoxGeometry(2.62, 0.24, 0.2, 2, 0.05), trimMat);
  rBumper.position.set(0, 0.52, -4.62);
  bus.add(windshield, rearWin, rearGrille, fBumper, rBumper);

  const routeBoard = new THREE.Mesh(new RoundedBoxGeometry(1.78, 0.28, 0.14, 2, 0.03), routeMat);
  routeBoard.position.set(0, 2.75, 4.63);
  bus.add(routeBoard);

  const hvac = new THREE.Mesh(new RoundedBoxGeometry(1.52, 0.28, 3.8, 2, 0.1), liveryMat);
  hvac.position.set(0, 3.04, -0.3);
  bus.add(hvac);

  bus.add(makeMirror(liveryMat, glassMat, 1, 1.32, 1.88, 4.55));
  bus.add(makeMirror(liveryMat, glassMat, -1, -1.32, 1.88, 4.55));

  for (const hx of [-0.94, 0.94]) {
    const hl = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.2, 0.1, 2, 0.04), headMat);
    hl.position.set(hx, 0.82, 4.63);
    const tl = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.44, 0.1, 2, 0.04), tailMat);
    tl.position.set(hx, 1.06, -4.63);
    bus.add(hl, tl);
  }
  const highBrake = new THREE.Mesh(new RoundedBoxGeometry(0.86, 0.09, 0.08, 2, 0.02), tailMat);
  highBrake.position.set(0, 2.72, -4.63);
  bus.add(highBrake);

  const fPlate = makePlateMesh('VB 101 BUS', 0.56, 0.15, '#fde047');
  fPlate.position.set(0, 0.56, 4.72);
  const rPlate = makePlateMesh('VB 101 BUS', 0.56, 0.15, '#fde047');
  rPlate.position.set(0, 0.56, -4.72);
  bus.add(fPlate, rPlate);

  const wheels: WheelRigEntry[] = [];
  for (const wx of [-1.24, 1.24]) {
    for (const [wz, isFront] of [
      [-3.1, false],
      [0.0, false],
      [3.0, true],
    ] as [number, boolean][]) {
      const entry = createSpokedWheelAssembly(0.48, 0.34, tireMat, rimMat, 6, isFront);
      entry.steerPivot.position.set(wx, 0.48, wz);
      bus.add(entry.steerPivot);
      wheels.push(entry);
    }
  }
  bus.userData.stage4Wheels = wheels;
  bus.userData.tailMat = tailMat;
  return bus;
}

/**
 * Rounded Delivery Van with sloped nose, dark windshield, rear double doors, step bumper,
 * mirrors, lights, plates & spoked wheels.
 */
export function createStage4DeliveryVanMesh(): THREE.Group {
  const van = new THREE.Group();
  const bodyMat = applyMirrorClearcoatFresnel(new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, roughness: VEHICLE_PBR_ROUGHNESS.carPaint, metalness: 0.36, clearcoat: 0.9, clearcoatRoughness: 0.035 }), { clearcoat: 0.9, clearcoatRoughness: 0.035, fresnelSheenStrength: 0.95 });
  const stripeMat = new THREE.MeshPhysicalMaterial({ color: 0x0ea5e9, roughness: VEHICLE_PBR_ROUGHNESS.carPaint, metalness: 0.45 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65, metalness: 0.25 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x0b1220, roughness: 0.08, metalness: 0.88, clearcoat: 1.0 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: VEHICLE_PBR_ROUGHNESS.tires });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: VEHICLE_PBR_ROUGHNESS.chrome, metalness: 0.88 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfef08a, emissiveIntensity: 0.88, toneMapped: false });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xff222d, emissive: 0xff1622, emissiveIntensity: 1.35, toneMapped: false });

  const cargo = new THREE.Mesh(new RoundedBoxGeometry(2.16, 2.08, 4.95, 3, 0.16), bodyMat);
  cargo.position.set(0, 1.38, -0.2);
  cargo.castShadow = true;
  const nose = new THREE.Mesh(new RoundedBoxGeometry(2.06, 1.08, 1.3, 3, 0.16), bodyMat);
  nose.position.set(0, 0.9, 2.42);
  const windshield = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.82, 0.14, 2, 0.04), glassMat);
  windshield.position.set(0, 1.66, 2.26);
  windshield.rotation.x = -0.24;
  const cabSideWin = new THREE.Mesh(new RoundedBoxGeometry(2.2, 0.64, 1.1, 2, 0.03), glassMat);
  cabSideWin.position.set(0, 1.62, 1.55);
  const stripe = new THREE.Mesh(new RoundedBoxGeometry(2.2, 0.34, 4.72, 2, 0.04), stripeMat);
  stripe.position.set(0, 1.24, -0.2);

  // Rear double-door 3D panel with texture + step bumper + high-mount brake light
  const doorTex = getCargoDoorTexture('double_door');
  const doorMat = new THREE.MeshStandardMaterial({
    color: doorTex ? 0xffffff : 0xcbd5e1,
    map: doorTex,
    roughness: 0.48,
    metalness: 0.22,
  });
  const rearDoors = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.74, 0.06), doorMat);
  rearDoors.position.set(0, 1.44, -2.7);
  const rBumper = new THREE.Mesh(new RoundedBoxGeometry(2.14, 0.2, 0.24, 2, 0.04), trimMat);
  rBumper.position.set(0, 0.46, -2.72);
  const highBrake = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.09, 0.08, 2, 0.02), tailMat);
  highBrake.position.set(0, 2.34, -2.71);

  van.add(cargo, nose, windshield, cabSideWin, stripe, rearDoors, rBumper, highBrake);
  van.add(makeMirror(bodyMat, glassMat, 1, 1.06, 1.38, 2.15));
  van.add(makeMirror(bodyMat, glassMat, -1, -1.06, 1.38, 2.15));

  for (const hx of [-0.74, 0.74]) {
    const hl = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.16, 0.08, 2, 0.03), headMat);
    hl.position.set(hx, 0.78, 3.06);
    const tl = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.5, 0.09, 2, 0.03), tailMat);
    tl.position.set(hx * 1.18, 0.98, -2.71);
    van.add(hl, tl);
  }
  const fPlate = makePlateMesh('VB 404 VAN', 0.48, 0.14, '#fde047');
  fPlate.position.set(0, 0.52, 3.08);
  const rPlate = makePlateMesh('VB 404 VAN', 0.48, 0.14, '#fde047');
  rPlate.position.set(0, 0.48, -2.85);
  van.add(fPlate, rPlate);

  const wheels: WheelRigEntry[] = [];
  for (const wx of [-1.02, 1.02]) {
    for (const [wz, isFront] of [
      [-1.6, false],
      [1.65, true],
    ] as [number, boolean][]) {
      const entry = createSpokedWheelAssembly(0.4, 0.28, tireMat, rimMat, 5, isFront);
      entry.steerPivot.position.set(wx, 0.4, wz);
      van.add(entry.steerPivot);
      wheels.push(entry);
    }
  }
  van.userData.stage4Wheels = wheels;
  van.userData.tailMat = tailMat;
  return van;
}

/**
 * Rounded Heavy Truck with bevelled cab, ribbed cargo box, roll-up rear shutter door,
 * underride step bumper, mud flaps, high-mount brake lamps, mirrors & 6 spoked wheels.
 */
export function createStage4TruckMesh(): THREE.Group {
  const truck = new THREE.Group();
  const cabMat = applyMirrorClearcoatFresnel(new THREE.MeshPhysicalMaterial({ color: 0x15803d, roughness: VEHICLE_PBR_ROUGHNESS.carPaint, metalness: 0.5, clearcoat: 0.9, clearcoatRoughness: 0.035 }), { clearcoat: 0.9, clearcoatRoughness: 0.035, fresnelSheenStrength: 0.95 });
  const boxMat = new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, roughness: 0.54, metalness: 0.18 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72, metalness: 0.3 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.45, metalness: 0.65 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x0b1220, roughness: 0.08, metalness: 0.88, clearcoat: 1.0 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: VEHICLE_PBR_ROUGHNESS.tires });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: VEHICLE_PBR_ROUGHNESS.chrome, metalness: 0.88 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfef08a, emissiveIntensity: 0.9, toneMapped: false });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xff222d, emissive: 0xff1622, emissiveIntensity: 1.45, toneMapped: false });
  const beaconMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.85 });

  const cab = new THREE.Mesh(new RoundedBoxGeometry(2.38, 2.18, 2.12, 3, 0.16), cabMat);
  cab.position.set(0, 1.48, 2.2);
  cab.castShadow = true;
  const hopper = new THREE.Mesh(new RoundedBoxGeometry(2.48, 2.38, 4.68, 3, 0.12), boxMat);
  hopper.position.set(0, 1.68, -1.25);
  hopper.castShadow = true;
  const windshield = new THREE.Mesh(new RoundedBoxGeometry(2.14, 0.88, 0.14, 2, 0.04), glassMat);
  windshield.position.set(0, 1.84, 3.26);
  const cabSideWin = new THREE.Mesh(new RoundedBoxGeometry(2.42, 0.72, 1.25, 2, 0.03), glassMat);
  cabSideWin.position.set(0, 1.82, 2.3);
  const beacon = new THREE.Mesh(new RoundedBoxGeometry(1.26, 0.18, 0.28, 2, 0.06), beaconMat);
  beacon.position.set(0, 2.66, 2.15);

  // Side steel trim rails on cargo box so sides have crisp depth
  for (const sx of [-1.25, 1.25]) {
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.1, 4.46), steelMat);
    railTop.position.set(sx, 2.74, -1.25);
    const railBot = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 4.46), steelMat);
    railBot.position.set(sx, 0.62, -1.25);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 4.2), cabMat);
    stripe.position.set(sx, 1.55, -1.25);
    truck.add(railTop, railBot, stripe);
  }

  // Rear roll-up shutter door (3D box panel clearly proud of cargo box), frame, bumper, mud flaps & high-mount lamps
  const shutterTex = getCargoDoorTexture('shutter');
  const shutterMat = new THREE.MeshStandardMaterial({
    color: shutterTex ? 0xffffff : 0xcbd5e1,
    map: shutterTex,
    roughness: 0.52,
    metalness: 0.35,
  });
  const rearShutter = new THREE.Mesh(new THREE.BoxGeometry(2.14, 2.02, 0.08), shutterMat);
  rearShutter.position.set(0, 1.68, -3.61);

  const rearFrame = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.12, 0.08), trimMat);
  rearFrame.position.set(0, 2.74, -3.61);

  const rearBumper = new THREE.Mesh(new RoundedBoxGeometry(2.44, 0.22, 0.24, 2, 0.04), trimMat);
  rearBumper.position.set(0, 0.56, -3.66);
  const underrideBar = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.12, 0.08), steelMat);
  underrideBar.position.set(0, 0.36, -3.68);
  const flapGeo = new THREE.BoxGeometry(0.46, 0.42, 0.04);
  const flapL = new THREE.Mesh(flapGeo, trimMat);
  flapL.position.set(-1.05, 0.32, -3.15);
  const flapR = new THREE.Mesh(flapGeo, trimMat);
  flapR.position.set(1.05, 0.32, -3.15);

  // Triple top red marker / high-mount brake bar
  for (const mx of [-0.36, 0, 0.36]) {
    const marker = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.1, 0.08, 2, 0.02), tailMat);
    marker.position.set(mx, 2.79, -3.66);
    truck.add(marker);
  }

  truck.add(cab, hopper, windshield, cabSideWin, beacon, rearShutter, rearFrame, rearBumper, underrideBar, flapL, flapR);
  truck.add(makeMirror(cabMat, glassMat, 1, 1.24, 1.68, 3.05));
  truck.add(makeMirror(cabMat, glassMat, -1, -1.24, 1.68, 3.05));

  for (const hx of [-0.86, 0.86]) {
    const hl = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.2, 0.08, 2, 0.03), headMat);
    hl.position.set(hx, 0.88, 3.27);
    const tl = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.2, 0.1, 2, 0.03), tailMat);
    tl.position.set(hx, 0.56, -3.76);
    truck.add(hl, tl);
  }
  const fPlate = makePlateMesh('VB 707 TRK', 0.54, 0.15, '#fde047');
  fPlate.position.set(0, 0.58, 3.28);
  const rPlate = makePlateMesh('VB 707 TRK', 0.54, 0.15, '#fde047');
  rPlate.position.set(0, 0.56, -3.79);
  truck.add(fPlate, rPlate);

  const truckBrakeGlow = createBrakeLightGlowAssembly({
    barWidth: 2.35,
    flareY: 0.56,
    flareZ: -3.78,
    poolWidth: 3.6,
    poolLength: 4.5,
    poolStartZ: -3.45,
  });
  truckBrakeGlow.applyState(
    computeBrakeLightState({
      isBraking: false,
      isReversing: false,
      isStoppedOrSlow: false,
      isParkedRunning: false,
    })
  );
  truck.add(truckBrakeGlow.group);

  const wheels: WheelRigEntry[] = [];
  for (const wx of [-1.18, 1.18]) {
    for (const [wz, isFront] of [
      [-2.4, false],
      [-0.6, false],
      [2.1, true],
    ] as [number, boolean][]) {
      const entry = createSpokedWheelAssembly(0.46, 0.34, tireMat, rimMat, 6, isFront);
      entry.steerPivot.position.set(wx, 0.46, wz);
      truck.add(entry.steerPivot);
      wheels.push(entry);
    }
  }
  truck.userData.stage4Wheels = wheels;
  truck.userData.tailMat = tailMat;
  truck.userData.brakeGlow = truckBrakeGlow;
  return truck;
}

/**
 * Iconic green-and-yellow three-wheeled Auto-Rickshaw with rounded canopy, windshield,
 * mirrors, lights, number plates, steering front wheel, spoked tyres & seated driver.
 */
export function createStage4AutoRickshawMesh(plateText = 'VB 03 AU 219'): THREE.Group {
  const auto = new THREE.Group();
  const greenMat = applyMirrorClearcoatFresnel(new THREE.MeshPhysicalMaterial({ color: 0x15803d, roughness: VEHICLE_PBR_ROUGHNESS.carPaint, metalness: 0.44, clearcoat: 0.85, clearcoatRoughness: 0.04 }), { clearcoat: 0.85, clearcoatRoughness: 0.04, fresnelSheenStrength: 0.9 });
  const yellowMat = applyMirrorClearcoatFresnel(new THREE.MeshPhysicalMaterial({ color: 0xeab308, roughness: VEHICLE_PBR_ROUGHNESS.carPaint, metalness: 0.36, clearcoat: 0.8, clearcoatRoughness: 0.04 }), { clearcoat: 0.8, clearcoatRoughness: 0.04, fresnelSheenStrength: 0.85 });
  const canvasMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.88 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x94a3b8, roughness: 0.08, metalness: 0.25, transparent: true, opacity: 0.52 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: VEHICLE_PBR_ROUGHNESS.tires });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: VEHICLE_PBR_ROUGHNESS.chrome, metalness: 0.88 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfef08a, emissiveIntensity: 0.9, toneMapped: false });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xff222d, emissive: 0xff1622, emissiveIntensity: 1.4, toneMapped: false });

  // Lower body shell (green) & yellow beltline trim
  const rearShell = new THREE.Mesh(new RoundedBoxGeometry(1.32, 0.72, 1.85, 3, 0.14), greenMat);
  rearShell.position.set(0, 0.62, -0.22);
  rearShell.castShadow = true;
  const band = new THREE.Mesh(new RoundedBoxGeometry(1.34, 0.22, 1.82, 2, 0.06), yellowMat);
  band.position.set(0, 0.92, -0.22);

  // Curved front cowl & windshield
  const cowl = new THREE.Mesh(new RoundedBoxGeometry(0.96, 0.78, 0.66, 3, 0.16), greenMat);
  cowl.position.set(0, 0.66, 0.92);
  const windshield = new THREE.Mesh(new RoundedBoxGeometry(0.92, 0.56, 0.06, 2, 0.02), glassMat);
  windshield.position.set(0, 1.28, 0.88);
  windshield.rotation.x = -0.18;

  // Rounded arched canopy roof
  const canopy = new THREE.Mesh(new RoundedBoxGeometry(1.36, 0.26, 2.02, 3, 0.12), canvasMat);
  canopy.position.set(0, 1.62, -0.05);
  canopy.castShadow = true;

  // Support pillars
  for (const sx of [-0.58, 0.58]) {
    const fPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.72, 8), rimMat);
    fPillar.position.set(sx * 0.82, 1.26, 0.78);
    const rPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.72, 8), greenMat);
    rPillar.position.set(sx, 1.26, -0.96);
    auto.add(fPillar, rPillar);
  }

  // Twin round headlights, rear taillights & yellow commercial number plates
  for (const hx of [-0.32, 0.32]) {
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.08, 12), headMat);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(hx, 0.68, 1.26);
    const tl = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.1, 0.06, 2, 0.02), tailMat);
    tl.position.set(hx * 1.4, 0.68, -1.16);
    auto.add(hl, tl);
  }
  const fPlate = makePlateMesh(plateText, 0.38, 0.11, '#fde047');
  fPlate.position.set(0, 0.44, 1.27);
  const rPlate = makePlateMesh(plateText, 0.38, 0.11, '#fde047');
  rPlate.position.set(0, 0.44, -1.17);

  auto.add(rearShell, band, cowl, windshield, canopy, fPlate, rPlate);
  auto.add(makeMirror(canvasMat, glassMat, 1, 0.54, 1.15, 0.92));
  auto.add(makeMirror(canvasMat, glassMat, -1, -0.54, 1.15, 0.92));

  // Seated driver gripping handlebar
  auto.add(makeRiderGroup(0x0284c7, 0x334155, 0x1e293b, 0x9c6b49, 0.12, 0.72, 0.12));

  // 3 spoked wheels (front fork steers!)
  const wheels: WheelRigEntry[] = [];
  const frontWheel = createSpokedWheelAssembly(0.24, 0.14, tireMat, rimMat, 5, true);
  frontWheel.steerPivot.position.set(0, 0.24, 1.04);
  auto.add(frontWheel.steerPivot);
  wheels.push(frontWheel);

  for (const wx of [-0.58, 0.58]) {
    const rw = createSpokedWheelAssembly(0.25, 0.15, tireMat, rimMat, 5, false);
    rw.steerPivot.position.set(wx, 0.25, -0.78);
    auto.add(rw.steerPivot);
    wheels.push(rw);
  }
  auto.userData.stage4Wheels = wheels;
  auto.userData.tailMat = tailMat;
  return auto;
}

/**
 * Tubular city Bicycle with thin spoked spinning wheels, handlebars, saddle & seated pedaling rider.
 */
export function createStage4BicycleWithRider(frameHex = 0x0ea5e9, shirtHex = 0xf59e0b): THREE.Group {
  const bike = new THREE.Group();
  const frameMat = new THREE.MeshPhysicalMaterial({ color: frameHex, roughness: VEHICLE_PBR_ROUGHNESS.carPaint, metalness: 0.62 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: VEHICLE_PBR_ROUGHNESS.tires });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: VEHICLE_PBR_ROUGHNESS.chrome, metalness: 0.9 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: VEHICLE_PBR_ROUGHNESS.leather });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xff222d, emissive: 0xff1622, emissiveIntensity: 0.9, toneMapped: false });

  // Diamond frame tubes
  const topTube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.72, 8), frameMat);
  topTube.rotation.x = Math.PI / 2;
  topTube.position.set(0, 0.74, 0.04);
  const downTube = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.8, 8), frameMat);
  downTube.rotation.x = 0.76;
  downTube.position.set(0, 0.56, 0.14);
  const seatTube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.56, 8), frameMat);
  seatTube.rotation.x = -0.22;
  seatTube.position.set(0, 0.62, -0.2);
  const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 8), frameMat);
  fork.rotation.x = -0.24;
  fork.position.set(0, 0.64, 0.48);

  const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.58, 8), rimMat);
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, 0.98, 0.42);
  const saddle = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.06, 0.28, 2, 0.02), seatMat);
  saddle.position.set(0, 0.9, -0.26);
  const rearLight = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.04), tailMat);
  rearLight.position.set(0, 0.85, -0.4);

  bike.add(topTube, downTube, seatTube, fork, handlebar, saddle, rearLight);

  // Rider leaning forward toward handlebars
  bike.add(makeRiderGroup(shirtHex, 0x1e293b, 0xf8fafc, 0xdba378, 0.42, 0.92, -0.22));

  // 2 thin spoked wheels (front forks steer!)
  const fWheel = createSpokedWheelAssembly(0.35, 0.055, tireMat, rimMat, 8, true);
  fWheel.steerPivot.position.set(0, 0.35, 0.58);
  const rWheel = createSpokedWheelAssembly(0.35, 0.055, tireMat, rimMat, 8, false);
  rWheel.steerPivot.position.set(0, 0.35, -0.58);
  bike.add(fWheel.steerPivot, rWheel.steerPivot);

  bike.userData.stage4Wheels = [fWheel, rWheel];
  bike.userData.tailMat = tailMat;
  return bike;
}

/**
 * Step-through city Scooter with rounded apron, mirrors, headlight, plate, spoked wheels & upright rider.
 */
export function createStage4ScooterWithRider(bodyHex = 0x2563eb, shirtHex = 0xe11d48): THREE.Group {
  const sc = new THREE.Group();
  const bodyMat = applyMirrorClearcoatFresnel(new THREE.MeshPhysicalMaterial({ color: bodyHex, roughness: VEHICLE_PBR_ROUGHNESS.carPaint, metalness: 0.68, clearcoat: 1.0, clearcoatRoughness: MIRROR_CLEARCOAT_ROUGHNESS }), { clearcoat: 1.0, clearcoatRoughness: MIRROR_CLEARCOAT_ROUGHNESS, fresnelSheenStrength: 1.05 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: VEHICLE_PBR_ROUGHNESS.tires });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: VEHICLE_PBR_ROUGHNESS.chrome, metalness: 0.88 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: VEHICLE_PBR_ROUGHNESS.leather });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfef08a, emissiveIntensity: 0.95, toneMapped: false });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xff222d, emissive: 0xff1622, emissiveIntensity: 1.35, toneMapped: false });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x0b1220, roughness: 0.08, metalness: 0.88 });

  const floorboard = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.14, 0.96, 2, 0.05), seatMat);
  floorboard.position.set(0, 0.3, 0.08);
  const apron = new THREE.Mesh(new RoundedBoxGeometry(0.48, 0.72, 0.32, 3, 0.12), bodyMat);
  apron.position.set(0, 0.64, 0.46);
  apron.rotation.x = -0.18;
  const rearCowling = new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.44, 0.86, 3, 0.14), bodyMat);
  rearCowling.position.set(0, 0.56, -0.4);
  rearCowling.castShadow = true;
  const seat = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.12, 0.68, 2, 0.05), seatMat);
  seat.position.set(0, 0.8, -0.36);

  const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.64, 8), rimMat);
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, 1.06, 0.36);
  const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.08, 12), headMat);
  hl.rotation.x = Math.PI / 2;
  hl.position.set(0, 0.98, 0.56);
  const tl = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.09, 0.06, 2, 0.02), tailMat);
  tl.position.set(0, 0.66, -0.84);
  const rPlate = makePlateMesh('VB 09 SC 88', 0.24, 0.1, '#f8fafc');
  rPlate.position.set(0, 0.46, -0.84);

  sc.add(floorboard, apron, rearCowling, seat, handlebar, hl, tl, rPlate);
  sc.add(makeMirror(seatMat, glassMat, 1, 0.26, 1.18, 0.36));
  sc.add(makeMirror(seatMat, glassMat, -1, -0.26, 1.18, 0.36));

  // Rider seated upright gripping handlebars
  sc.add(makeRiderGroup(shirtHex, 0x334155, 0x38bdf8, 0xa67352, 0.18, 0.82, -0.32));

  const fWheel = createSpokedWheelAssembly(0.24, 0.11, tireMat, rimMat, 5, true);
  fWheel.steerPivot.position.set(0, 0.24, 0.6);
  const rWheel = createSpokedWheelAssembly(0.24, 0.11, tireMat, rimMat, 5, false);
  rWheel.steerPivot.position.set(0, 0.24, -0.62);
  sc.add(fWheel.steerPivot, rWheel.steerPivot);

  sc.userData.stage4Wheels = [fWheel, rWheel];
  sc.userData.tailMat = tailMat;
  return sc;
}

/**
 * Rounded EMS Ambulance with red stripe livery, rear double doors with windows,
 * step bumper, roof emergency lightbar, mirrors, plates, brake lights & spoked wheels.
 */
export function createStage4AmbulanceMesh(): THREE.Group {
  const amb = new THREE.Group();
  const whiteMat = applyMirrorClearcoatFresnel(new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: VEHICLE_PBR_ROUGHNESS.carPaint, metalness: 0.32, clearcoat: 0.92, clearcoatRoughness: 0.03 }), { clearcoat: 0.92, clearcoatRoughness: 0.03, fresnelSheenStrength: 0.95 });
  const redStripeMat = applyMirrorClearcoatFresnel(new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: VEHICLE_PBR_ROUGHNESS.carPaint, metalness: 0.45, clearcoat: 0.92, clearcoatRoughness: 0.03 }), { clearcoat: 0.92, clearcoatRoughness: 0.03, fresnelSheenStrength: 0.95 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65, metalness: 0.25 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x0b1220, roughness: 0.08, metalness: 0.88, clearcoat: 1.0 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: VEHICLE_PBR_ROUGHNESS.tires });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: VEHICLE_PBR_ROUGHNESS.chrome, metalness: 0.88 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfef08a, emissiveIntensity: 0.95, toneMapped: false });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xff222d, emissive: 0xff1622, emissiveIntensity: 1.5, toneMapped: false });
  const blueBeaconMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.4, toneMapped: false });

  const moduleBox = new THREE.Mesh(new RoundedBoxGeometry(2.26, 2.02, 4.32, 3, 0.14), whiteMat);
  moduleBox.position.set(0, 1.44, -0.45);
  moduleBox.castShadow = true;
  const cab = new THREE.Mesh(new RoundedBoxGeometry(2.12, 1.38, 1.56, 3, 0.15), whiteMat);
  cab.position.set(0, 1.06, 2.25);
  const windshield = new THREE.Mesh(new RoundedBoxGeometry(1.92, 0.72, 0.12, 2, 0.03), glassMat);
  windshield.position.set(0, 1.46, 2.99);
  const cabSideWin = new THREE.Mesh(new RoundedBoxGeometry(2.16, 0.56, 1.05, 2, 0.03), glassMat);
  cabSideWin.position.set(0, 1.42, 2.15);
  const redBand = new THREE.Mesh(new RoundedBoxGeometry(2.3, 0.28, 4.24, 2, 0.04), redStripeMat);
  redBand.position.set(0, 1.24, -0.45);

  // Rear ambulance doors with dark windows, red cross stripe, steel bumper & lights
  const doorTex = getCargoDoorTexture('double_door');
  const doorMat = new THREE.MeshStandardMaterial({
    color: doorTex ? 0xffffff : 0xe2e8f0,
    map: doorTex,
    roughness: 0.44,
    metalness: 0.18,
  });
  const rearDoors = new THREE.Mesh(new THREE.BoxGeometry(1.88, 1.66, 0.07), doorMat);
  rearDoors.position.set(0, 1.44, -2.62);
  const rCrossH = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.13, 0.04), redStripeMat);
  rCrossH.position.set(0, 1.48, -2.66);
  const rCrossV = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.42, 0.04), redStripeMat);
  rCrossV.position.set(0, 1.48, -2.66);

  const rBumper = new THREE.Mesh(new RoundedBoxGeometry(2.26, 0.22, 0.24, 2, 0.04), trimMat);
  rBumper.position.set(0, 0.48, -2.64);
  const lightbarR = new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.18, 0.28, 2, 0.05), tailMat);
  lightbarR.position.set(0.36, 2.52, 1.42);
  const lightbarB = new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.18, 0.28, 2, 0.05), blueBeaconMat);
  lightbarB.position.set(-0.36, 2.52, 1.42);

  for (const mx of [-0.62, 0, 0.62]) {
    const m = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.11, 0.08, 2, 0.02), tailMat);
    m.position.set(mx, 2.38, -2.62);
    amb.add(m);
  }
  for (const hx of [-0.78, 0.78]) {
    const hl = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.16, 0.08, 2, 0.03), headMat);
    hl.position.set(hx, 0.78, 3.04);
    const tl = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.48, 0.09, 2, 0.03), tailMat);
    tl.position.set(hx * 1.18, 0.96, -2.63);
    amb.add(hl, tl);
  }
  const fPlate = makePlateMesh('VB 108 EMS', 0.48, 0.14, '#f8fafc');
  fPlate.position.set(0, 0.52, 3.05);
  const rPlate = makePlateMesh('VB 108 EMS', 0.48, 0.14, '#f8fafc');
  rPlate.position.set(0, 0.48, -2.77);

  amb.add(moduleBox, cab, windshield, cabSideWin, redBand, rearDoors, rCrossH, rCrossV, rBumper, lightbarR, lightbarB, fPlate, rPlate);
  amb.add(makeMirror(whiteMat, glassMat, 1, 1.08, 1.38, 2.25));
  amb.add(makeMirror(whiteMat, glassMat, -1, -1.08, 1.38, 2.25));

  const ambBrakeGlow = createBrakeLightGlowAssembly({
    barWidth: 2.15,
    flareY: 0.92,
    flareZ: -2.72,
    poolWidth: 3.4,
    poolLength: 4.1,
    poolStartZ: -2.4,
  });
  ambBrakeGlow.applyState(
    computeBrakeLightState({
      isBraking: false,
      isReversing: false,
      isStoppedOrSlow: false,
      isParkedRunning: false,
    })
  );
  amb.add(ambBrakeGlow.group);

  const wheels: WheelRigEntry[] = [];
  for (const wx of [-1.06, 1.06]) {
    for (const [wz, isFront] of [
      [-1.75, false],
      [2.15, true],
    ] as [number, boolean][]) {
      const entry = createSpokedWheelAssembly(0.42, 0.3, tireMat, rimMat, 5, isFront);
      entry.steerPivot.position.set(wx, 0.42, wz);
      amb.add(entry.steerPivot);
      wheels.push(entry);
    }
  }
  amb.userData.stage4Wheels = wheels;
  amb.userData.tailMat = tailMat;
  amb.userData.brakeGlow = ambBrakeGlow;
  return amb;
}

/**
 * Rounded Heavy Fire Engine with roll-up rear shutter bay, roof ladder rack,
 * emergency lightbars, mirrors, plates, lights & 6 spoked wheels.
 */
export function createStage4FireEngineMesh(): THREE.Group {
  const engine = new THREE.Group();
  const crimsonMat = applyMirrorClearcoatFresnel(new THREE.MeshPhysicalMaterial({ color: 0xb91c1c, roughness: VEHICLE_PBR_ROUGHNESS.carPaint, metalness: 0.52, clearcoat: 0.95, clearcoatRoughness: 0.028 }), { clearcoat: 0.95, clearcoatRoughness: 0.028, fresnelSheenStrength: 1.0 });
  const silverMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: VEHICLE_PBR_ROUGHNESS.chrome, metalness: 0.78 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65, metalness: 0.25 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x0b1220, roughness: 0.08, metalness: 0.88, clearcoat: 1.0 });
  const beaconMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xef4444, emissiveIntensity: 1.9, toneMapped: false });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfef08a, emissiveIntensity: 0.95, toneMapped: false });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xff222d, emissive: 0xff1622, emissiveIntensity: 1.5, toneMapped: false });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: VEHICLE_PBR_ROUGHNESS.tires });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: VEHICLE_PBR_ROUGHNESS.chrome, metalness: 0.88 });

  const body = new THREE.Mesh(new RoundedBoxGeometry(2.48, 2.15, 7.2, 3, 0.16), crimsonMat);
  body.position.set(0, 1.48, 0);
  body.castShadow = true;
  const stripe = new THREE.Mesh(new RoundedBoxGeometry(2.52, 0.22, 7.0, 2, 0.03), silverMat);
  stripe.position.set(0, 1.12, 0);
  const windshield = new THREE.Mesh(new RoundedBoxGeometry(2.25, 0.9, 0.14, 2, 0.04), glassMat);
  windshield.position.set(0, 1.92, 3.62);
  const ladderRack = new THREE.Mesh(new RoundedBoxGeometry(1.15, 0.32, 5.2, 2, 0.06), silverMat);
  ladderRack.position.set(0, 2.68, -0.6);
  const lightbar = new THREE.Mesh(new RoundedBoxGeometry(1.75, 0.2, 0.34, 2, 0.05), beaconMat);
  lightbar.position.set(0, 2.64, 3.15);

  const shutterTex = getCargoDoorTexture('shutter');
  const shutterMat = new THREE.MeshStandardMaterial({
    color: shutterTex ? 0xffffff : 0xcbd5e1,
    map: shutterTex,
    roughness: 0.45,
    metalness: 0.45,
  });
  const rearShutter = new THREE.Mesh(new THREE.BoxGeometry(1.88, 1.56, 0.08), shutterMat);
  rearShutter.position.set(0, 1.44, -3.61);
  const rBumper = new THREE.Mesh(new RoundedBoxGeometry(2.5, 0.22, 0.26, 2, 0.04), trimMat);
  rBumper.position.set(0, 0.52, -3.64);
  for (const hx of [-0.9, 0.9]) {
    const hl = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.2, 0.08, 2, 0.03), headMat);
    hl.position.set(hx, 0.88, 3.62);
    const tl = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.46, 0.09, 2, 0.03), tailMat);
    tl.position.set(hx, 0.96, -3.62);
    engine.add(hl, tl);
  }
  const fPlate = makePlateMesh('VB 101 FD', 0.54, 0.15, '#f8fafc');
  fPlate.position.set(0, 0.58, 3.63);
  const rPlate = makePlateMesh('VB 101 FD', 0.54, 0.15, '#f8fafc');
  rPlate.position.set(0, 0.52, -3.78);

  engine.add(body, stripe, windshield, ladderRack, lightbar, rearShutter, rBumper, fPlate, rPlate);
  engine.add(makeMirror(crimsonMat, glassMat, 1, 1.28, 1.75, 3.3));
  engine.add(makeMirror(crimsonMat, glassMat, -1, -1.28, 1.75, 3.3));

  const wheels: WheelRigEntry[] = [];
  for (const wx of [-1.22, 1.22]) {
    for (const [wz, isFront] of [
      [-2.4, false],
      [-0.3, false],
      [2.4, true],
    ] as [number, boolean][]) {
      const entry = createSpokedWheelAssembly(0.48, 0.34, tireMat, rimMat, 6, isFront);
      entry.steerPivot.position.set(wx, 0.48, wz);
      engine.add(entry.steerPivot);
      wheels.push(entry);
    }
  }
  engine.userData.stage4Wheels = wheels;
  engine.userData.tailMat = tailMat;
  return engine;
}

