import * as THREE from 'three';
import { GraphicsPreset } from '../../types/game';

export interface QualityProfile {
  preset: GraphicsPreset;
  pixelRatioCap: number;
  shadowsEnabled: boolean;
  shadowMapSize: number;
  postProcessingEnabled: boolean;
  chunkStreamRadius: number;
  maxRainParticles: number;
  cameraFar: number;
  terrainSegmentsL0: number;
  terrainSegmentsL1: number;
}

export function clampSensitivity(value: unknown, fallback = 1.0, min = 0.5, max = 1.8): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value * 100) / 100));
}

export function isValidGraphicsPreset(value: unknown): value is GraphicsPreset {
  return value === 'Low' || value === 'Medium' || value === 'High' || value === 'Ultra';
}

export function resolveQualityProfile(
  preset: GraphicsPreset,
  isSoftwareGl: boolean,
  isMobileDevice: boolean
): QualityProfile {
  if (isSoftwareGl) {
    return {
      preset,
      pixelRatioCap: 1.0,
      shadowsEnabled: false,
      shadowMapSize: 512,
      postProcessingEnabled: false,
      chunkStreamRadius: 2,
      maxRainParticles: preset === 'Low' ? 90 : 140,
      cameraFar: preset === 'Low' ? 1600 : 2200,
      terrainSegmentsL0: 20,
      terrainSegmentsL1: 9,
    };
  }

  switch (preset) {
    case 'Low':
      return {
        preset,
        pixelRatioCap: 1.0,
        shadowsEnabled: false,
        shadowMapSize: 512,
        postProcessingEnabled: false,
        chunkStreamRadius: 2,
        maxRainParticles: 90,
        cameraFar: 1650,
        terrainSegmentsL0: 18,
        terrainSegmentsL1: 8,
      };
    case 'Medium':
      return {
        preset,
        pixelRatioCap: isMobileDevice ? 1.15 : 1.25,
        shadowsEnabled: !isMobileDevice,
        shadowMapSize: 1024,
        postProcessingEnabled: false,
        chunkStreamRadius: 2,
        maxRainParticles: 130,
        cameraFar: 2000,
        terrainSegmentsL0: 20,
        terrainSegmentsL1: 9,
      };
    case 'Ultra':
      return {
        preset,
        pixelRatioCap: isMobileDevice ? 1.5 : 2.0,
        shadowsEnabled: true,
        shadowMapSize: 2048,
        postProcessingEnabled: true,
        chunkStreamRadius: 4,
        maxRainParticles: 280,
        cameraFar: 3200,
        terrainSegmentsL0: 26,
        terrainSegmentsL1: 12,
      };
    case 'High':
    default:
      return {
        preset: 'High',
        pixelRatioCap: isMobileDevice ? 1.25 : 1.5,
        shadowsEnabled: true,
        shadowMapSize: 1024,
        postProcessingEnabled: !isMobileDevice,
        chunkStreamRadius: 3,
        maxRainParticles: 200,
        cameraFar: 2600,
        terrainSegmentsL0: 24,
        terrainSegmentsL1: 11,
      };
  }
}

export function recommendGraphicsPresetFromFps(
  averageFps: number,
  current: GraphicsPreset
): GraphicsPreset {
  if (!Number.isFinite(averageFps) || averageFps <= 0) return current;
  if (averageFps < 24) {
    if (current === 'Ultra') return 'High';
    if (current === 'High') return 'Medium';
    return 'Low';
  }
  return current;
}

const TEXTURE_KEYS = [
  'map',
  'alphaMap',
  'aoMap',
  'bumpMap',
  'displacementMap',
  'emissiveMap',
  'envMap',
  'lightMap',
  'metalnessMap',
  'normalMap',
  'roughnessMap',
] as const;

export function disposeMaterialSafe(material: THREE.Material | null | undefined) {
  if (!material) return;
  const matRecord = material as unknown as Record<string, unknown>;
  for (const key of TEXTURE_KEYS) {
    const tex = matRecord[key];
    if (tex && typeof (tex as THREE.Texture).dispose === 'function') {
      (tex as THREE.Texture).dispose();
    }
  }
  material.dispose();
}

export function disposeObject3DTree(root: THREE.Object3D | null | undefined) {
  if (!root) return;
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry && typeof mesh.geometry.dispose === 'function') {
      geometries.add(mesh.geometry);
    }
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        for (const m of mesh.material) {
          if (m) materials.add(m);
        }
      } else {
        materials.add(mesh.material);
      }
    }
  });

  for (const geo of geometries) {
    geo.dispose();
  }
  for (const mat of materials) {
    disposeMaterialSafe(mat);
  }
}
