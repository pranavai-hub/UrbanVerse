import * as THREE from 'three';
import {
  BoundingBox2D,
  CameraPerspective,
  Vector3Tuple,
  VehicleCategory,
} from '../../types/game';
import { groundHeightAt } from '../physics/collision';

export const STAGE1_CAMERA_FOV = 50;
export const MIN_CAMERA_ZOOM_M = 2.0;
export const MAX_CAMERA_ZOOM_M = 30.0;
export const DEFAULT_CHARACTER_ZOOM_M = 6.0;
export const DEFAULT_VEHICLE_ZOOM_M = 9.0;
export const MIN_CAMERA_PITCH_RAD = 0.0;
export const MAX_CAMERA_PITCH_RAD = 1.3;
export const CAMERA_FOLLOW_LAMBDA = 7.0;

export function clampCameraZoomDist(distM: number): number {
  return Math.max(MIN_CAMERA_ZOOM_M, Math.min(MAX_CAMERA_ZOOM_M, distM));
}

export function clampCameraPitchRad(pitchRad: number): number {
  return Math.max(MIN_CAMERA_PITCH_RAD, Math.min(MAX_CAMERA_PITCH_RAD, pitchRad));
}

export interface CameraRigPose {
  position: Vector3Tuple;
  lookAt: Vector3Tuple;
  fov: number;
  activeModule:
    | 'CharacterCameraController'
    | 'VehicleCameraController'
    | 'InteriorCameraController'
    | 'CinematicCameraController';
  wallPulledIn: boolean;
}

export interface VehicleCameraConfig {
  chaseDist: number;
  chaseHeight: number;
  farDist: number;
  farHeight: number;
  hoodForward: number;
  hoodHeight: number;
  cockpitForward?: number;
  cockpitHeight?: number;
  cockpitLateral?: number;
  baseFov: number;
  maxFovKick: number;
}

export const VEHICLE_CAMERA_CONFIGS: Record<VehicleCategory, VehicleCameraConfig> = {
  Sedan: {
    chaseDist: 7.6,
    chaseHeight: 2.85,
    farDist: 11.0,
    farHeight: 4.25,
    hoodForward: 0.44,
    hoodHeight: 1.46,
    cockpitForward: -0.05,
    cockpitHeight: 1.18,
    cockpitLateral: 0.42,
    baseFov: 62,
    maxFovKick: 11,
  },
  SUV: {
    chaseDist: 8.4,
    chaseHeight: 3.3,
    farDist: 12.2,
    farHeight: 4.8,
    hoodForward: 0.55,
    hoodHeight: 1.78,
    cockpitForward: -0.04,
    cockpitHeight: 1.38,
    cockpitLateral: 0.42,
    baseFov: 61,
    maxFovKick: 10,
  },
  'Sports Car': {
    chaseDist: 7.2,
    chaseHeight: 2.65,
    farDist: 10.6,
    farHeight: 4.1,
    hoodForward: 0.42,
    hoodHeight: 1.32,
    cockpitForward: -0.06,
    cockpitHeight: 1.08,
    cockpitLateral: 0.42,
    baseFov: 62,
    maxFovKick: 13,
  },
  Supercar: {
    chaseDist: 7.1,
    chaseHeight: 2.55,
    farDist: 10.5,
    farHeight: 4.0,
    hoodForward: 0.45,
    hoodHeight: 1.24,
    cockpitForward: -0.05,
    cockpitHeight: 1.04,
    cockpitLateral: 0.4,
    baseFov: 64,
    maxFovKick: 15,
  },
  'Luxury Car': {
    chaseDist: 8.0,
    chaseHeight: 2.95,
    farDist: 11.6,
    farHeight: 4.4,
    hoodForward: 0.48,
    hoodHeight: 1.5,
    cockpitForward: -0.05,
    cockpitHeight: 1.22,
    cockpitLateral: 0.42,
    baseFov: 61,
    maxFovKick: 11,
  },
  'Muscle Car': {
    chaseDist: 7.5,
    chaseHeight: 2.75,
    farDist: 11.0,
    farHeight: 4.2,
    hoodForward: 0.46,
    hoodHeight: 1.4,
    cockpitForward: -0.06,
    cockpitHeight: 1.14,
    cockpitLateral: 0.42,
    baseFov: 63,
    maxFovKick: 13,
  },
  'Pickup Truck': {
    chaseDist: 8.8,
    chaseHeight: 3.45,
    farDist: 12.6,
    farHeight: 5.0,
    hoodForward: 0.58,
    hoodHeight: 1.85,
    cockpitForward: -0.02,
    cockpitHeight: 1.44,
    cockpitLateral: 0.44,
    baseFov: 61,
    maxFovKick: 10,
  },
  Van: {
    chaseDist: 8.6,
    chaseHeight: 3.5,
    farDist: 12.4,
    farHeight: 5.1,
    hoodForward: 0.72,
    hoodHeight: 1.88,
    cockpitForward: 0.15,
    cockpitHeight: 1.5,
    cockpitLateral: 0.42,
    baseFov: 60,
    maxFovKick: 9,
  },
  'Delivery Truck': {
    chaseDist: 10.2,
    chaseHeight: 4.1,
    farDist: 14.2,
    farHeight: 5.6,
    hoodForward: 0.95,
    hoodHeight: 2.15,
    cockpitForward: 0.25,
    cockpitHeight: 1.68,
    cockpitLateral: 0.45,
    baseFov: 60,
    maxFovKick: 9,
  },
  'Heavy Truck': {
    chaseDist: 11.4,
    chaseHeight: 4.5,
    farDist: 15.6,
    farHeight: 6.1,
    hoodForward: 1.15,
    hoodHeight: 2.35,
    cockpitForward: 0.3,
    cockpitHeight: 1.82,
    cockpitLateral: 0.46,
    baseFov: 60,
    maxFovKick: 8,
  },
  Bus: {
    chaseDist: 12.5,
    chaseHeight: 4.8,
    farDist: 16.5,
    farHeight: 6.4,
    hoodForward: 1.8,
    hoodHeight: 2.45,
    cockpitForward: 1.4,
    cockpitHeight: 1.92,
    cockpitLateral: 0.5,
    baseFov: 60,
    maxFovKick: 8,
  },
  Taxi: {
    chaseDist: 7.6,
    chaseHeight: 2.85,
    farDist: 11.0,
    farHeight: 4.25,
    hoodForward: 0.44,
    hoodHeight: 1.46,
    cockpitForward: -0.05,
    cockpitHeight: 1.18,
    cockpitLateral: 0.42,
    baseFov: 62,
    maxFovKick: 11,
  },
  Motorcycle: {
    chaseDist: 5.4,
    chaseHeight: 2.15,
    farDist: 8.2,
    farHeight: 3.2,
    hoodForward: 0.25,
    hoodHeight: 1.28,
    cockpitForward: 0.1,
    cockpitHeight: 1.22,
    cockpitLateral: 0,
    baseFov: 65,
    maxFovKick: 16,
  },
  'Emergency Vehicle': {
    chaseDist: 7.6,
    chaseHeight: 2.9,
    farDist: 11.2,
    farHeight: 4.3,
    hoodForward: 0.46,
    hoodHeight: 1.5,
    cockpitForward: -0.04,
    cockpitHeight: 1.2,
    cockpitLateral: 0.42,
    baseFov: 62,
    maxFovKick: 13,
  },
  'Off-Road Vehicle': {
    chaseDist: 8.4,
    chaseHeight: 3.35,
    farDist: 12.2,
    farHeight: 4.85,
    hoodForward: 0.54,
    hoodHeight: 1.82,
    cockpitForward: -0.03,
    cockpitHeight: 1.4,
    cockpitLateral: 0.42,
    baseFov: 62,
    maxFovKick: 11,
  },
  Boat: {
    chaseDist: 9.2,
    chaseHeight: 3.4,
    farDist: 13.5,
    farHeight: 5.0,
    hoodForward: 0.8,
    hoodHeight: 1.65,
    cockpitForward: -0.1,
    cockpitHeight: 1.35,
    cockpitLateral: 0.42,
    baseFov: 63,
    maxFovKick: 12,
  },
  'Executive Hyper-GT': {
    chaseDist: 7.5,
    chaseHeight: 2.7,
    farDist: 11.0,
    farHeight: 4.2,
    hoodForward: 0.45,
    hoodHeight: 1.35,
    cockpitForward: -0.05,
    cockpitHeight: 1.1,
    cockpitLateral: 0.42,
    baseFov: 63,
    maxFovKick: 14,
  },
  'Tactical SUV': {
    chaseDist: 8.4,
    chaseHeight: 3.3,
    farDist: 12.2,
    farHeight: 4.8,
    hoodForward: 0.55,
    hoodHeight: 1.78,
    cockpitForward: -0.04,
    cockpitHeight: 1.38,
    cockpitLateral: 0.42,
    baseFov: 61,
    maxFovKick: 10,
  },
  'City Cruiser': {
    chaseDist: 7.4,
    chaseHeight: 2.8,
    farDist: 10.8,
    farHeight: 4.2,
    hoodForward: 0.4,
    hoodHeight: 1.42,
    cockpitForward: -0.05,
    cockpitHeight: 1.16,
    cockpitLateral: 0.42,
    baseFov: 62,
    maxFovKick: 11,
  },
  Truck: {
    chaseDist: 10.8,
    chaseHeight: 4.3,
    farDist: 14.8,
    farHeight: 5.8,
    hoodForward: 1.1,
    hoodHeight: 2.25,
    cockpitForward: 0.25,
    cockpitHeight: 1.75,
    cockpitLateral: 0.45,
    baseFov: 60,
    maxFovKick: 9,
  },
};

/**
 * CameraCollisionController — Prevents camera from clipping inside solid building walls
 * by marching along the ray from target anchor to desired camera position.
 */
export class CameraCollisionController {
  public resolveCameraWallOcclusion(
    target: Vector3Tuple,
    desiredPos: Vector3Tuple,
    buildings: BoundingBox2D[],
    insideBuildingName: string | null
  ): { position: Vector3Tuple; pulledIn: boolean } {
    if (insideBuildingName) {
      return { position: desiredPos, pulledIn: false };
    }

    const steps = 10;
    const dx = desiredPos.x - target.x;
    const dy = desiredPos.y - target.y;
    const dz = desiredPos.z - target.z;
    const margin = 0.65;

    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const px = target.x + dx * t;
      let py = target.y + dy * t;
      const pz = target.z + dz * t;
      const groundY = groundHeightAt(px, pz);

      // Prevent camera ray from punching under terrain slopes and hills
      if (py < groundY + 0.45) {
        const safeT = Math.max(0.28, (i - 1) / steps);
        const safeX = target.x + dx * safeT;
        const safeZ = target.z + dz * safeT;
        const safeGroundY = groundHeightAt(safeX, safeZ);
        return {
          position: {
            x: safeX,
            y: Math.max(target.y + 0.4, safeGroundY + 0.55),
            z: safeZ,
          },
          pulledIn: true,
        };
      }

      for (const b of buildings) {
        if (
          px > b.minX - margin &&
          px < b.maxX + margin &&
          pz > b.minZ - margin &&
          pz < b.maxZ + margin &&
          py < b.height + margin
        ) {
          const safeT = Math.max(0.28, (i - 1) / steps);
          const safeX = target.x + dx * safeT;
          const safeZ = target.z + dz * safeT;
          const safeGroundY = groundHeightAt(safeX, safeZ);
          return {
            position: {
              x: safeX,
              y: Math.max(target.y + 0.4, safeGroundY + 0.55, target.y + dy * safeT),
              z: safeZ,
            },
            pulledIn: true,
          };
        }
      }
    }

    // Ensure final desired position is also safely above terrain floor
    const finalGroundY = groundHeightAt(desiredPos.x, desiredPos.z);
    if (desiredPos.y < finalGroundY + 0.55) {
      return {
        position: {
          x: desiredPos.x,
          y: finalGroundY + 0.55,
          z: desiredPos.z,
        },
        pulledIn: true,
      };
    }

    return { position: desiredPos, pulledIn: false };
  }
}

/**
 * CharacterCameraController — Adapts third-person camera framing to walking, running,
 * sprinting, jumping, swimming, and NPC conversations.
 */
export class CharacterCameraController {
  public computePose(params: {
    actorPos: Vector3Tuple;
    camYaw: number;
    camPitch: number;
    moveSpeed: number;
    isSprinting: boolean;
    grounded: boolean;
    isSwimming: boolean;
    camZoomDist?: number;
  }): { position: Vector3Tuple; lookAt: Vector3Tuple; fov: number } {
    const { actorPos, camYaw, camPitch, moveSpeed, isSprinting, grounded, isSwimming, camZoomDist } = params;
    const sprintDistBoost = isSprinting && moveSpeed > 6 ? 0.55 : 0;
    const jumpHeightOffset = !grounded ? 0.45 : 0;
    const swimHeightOffset = isSwimming ? 0.35 : 0;

    const baseDist =
      typeof camZoomDist === 'number' && Number.isFinite(camZoomDist)
        ? clampCameraZoomDist(camZoomDist)
        : DEFAULT_CHARACTER_ZOOM_M;
    const camDist = clampCameraZoomDist(baseDist + sprintDistBoost);
    const safePitch = clampCameraPitchRad(camPitch);
    const pitchElev = Math.sin(safePitch) * camDist;
    const lookY = actorPos.y + (isSwimming ? 0.95 : 1.35);

    const lookAt: Vector3Tuple = {
      x: actorPos.x,
      y: lookY,
      z: actorPos.z,
    };

    const horizDist = Math.max(0.65, Math.cos(safePitch) * camDist);
    const rawX = actorPos.x + Math.sin(camYaw) * horizDist;
    const rawZ = actorPos.z + Math.cos(camYaw) * horizDist;
    const terrainGroundY = groundHeightAt(rawX, rawZ);

    const position: Vector3Tuple = {
      x: rawX,
      y: Math.max(
        lookY + pitchElev + jumpHeightOffset + swimHeightOffset,
        actorPos.y + 0.55,
        terrainGroundY + 0.45
      ),
      z: rawZ,
    };

    const fov = isSprinting && moveSpeed > 6 ? 53 : !grounded ? 51 : STAGE1_CAMERA_FOV;
    return { position, lookAt, fov };
  }
}

/**
 * InteriorCameraController — Pulls third-person camera into a tighter over-the-shoulder
 * rig inside accessible building interiors so ceilings and interior walls never obstruct Phoenix Carter.
 */
export class InteriorCameraController {
  public computePose(params: {
    actorPos: Vector3Tuple;
    camYaw: number;
    camPitch: number;
    camZoomDist?: number;
  }): { position: Vector3Tuple; lookAt: Vector3Tuple; fov: number } {
    const { actorPos, camYaw, camPitch, camZoomDist } = params;
    const requested = typeof camZoomDist === 'number' && Number.isFinite(camZoomDist) ? camZoomDist : 3.25;
    const camDist = Math.max(MIN_CAMERA_ZOOM_M, Math.min(4.2, requested));
    const camHeight = 1.85 + Math.sin(camPitch) * 0.9;

    const rawX = actorPos.x + Math.sin(camYaw) * camDist;
    const rawZ = actorPos.z + Math.cos(camYaw) * camDist;
    const terrainGroundY = groundHeightAt(rawX, rawZ);

    return {
      position: {
        x: rawX,
        y: Math.max(actorPos.y + 0.85, terrainGroundY + 0.5, Math.min(actorPos.y + 3.4, actorPos.y + camHeight)),
        z: rawZ,
      },
      lookAt: {
        x: actorPos.x,
        y: actorPos.y + 1.38,
        z: actorPos.z,
      },
      fov: STAGE1_CAMERA_FOV,
    };
  }
}

/**
 * VehicleCameraController — Configures distinct camera distance, elevation, and speed-based
 * FOV for Sports Cars, Sedans, SUVs, Motorcycles, Buses, Trucks, and Emergency Vehicles.
 */
export class VehicleCameraController {
  public computePose(params: {
    carPos: Vector3Tuple;
    carHeading: number;
    carSpeed: number;
    camYaw: number;
    camPitch: number;
    perspective: CameraPerspective;
    category: VehicleCategory;
    camZoomDist?: number;
  }): { position: Vector3Tuple; lookAt: Vector3Tuple; fov: number } {
    const { carPos, carHeading, carSpeed, camYaw, camPitch, perspective, category, camZoomDist } = params;
    const cfg = VEHICLE_CAMERA_CONFIGS[category] || VEHICLE_CAMERA_CONFIGS['Sports Car'];

    const speedRatio = Math.min(1, Math.abs(carSpeed) / 28);
    const fov = STAGE1_CAMERA_FOV + speedRatio * Math.min(7, cfg.maxFovKick * 0.55);
    const sinH = Math.sin(carHeading);
    const cosH = Math.cos(carHeading);

    if (perspective === 'cockpit') {
      const fwd = cfg.cockpitForward ?? -0.05;
      const lat = cfg.cockpitLateral ?? 0.42;
      const hgt = cfg.cockpitHeight ?? 1.12;
      const cockpitX = carPos.x + sinH * fwd + cosH * lat;
      const cockpitZ = carPos.z + cosH * fwd - sinH * lat;
      return {
        position: {
          x: cockpitX,
          y: carPos.y + hgt,
          z: cockpitZ,
        },
        lookAt: {
          x: cockpitX + sinH * 18,
          y: carPos.y + hgt - 0.12,
          z: cockpitZ + cosH * 18,
        },
        fov: Math.min(76, fov + 4),
      };
    }

    if (perspective === 'hood') {
      const hoodX = carPos.x + sinH * cfg.hoodForward;
      const hoodZ = carPos.z + cosH * cfg.hoodForward;
      const hoodGroundY = groundHeightAt(hoodX, hoodZ);
      return {
        position: {
          x: hoodX,
          y: Math.max(carPos.y + cfg.hoodHeight, hoodGroundY + 0.4),
          z: hoodZ,
        },
        lookAt: {
          x: carPos.x + sinH * 20,
          y: carPos.y + cfg.hoodHeight - 0.15,
          z: carPos.z + cosH * 20,
        },
        fov,
      };
    }

    const baseDist = perspective === 'far' ? cfg.farDist : DEFAULT_VEHICLE_ZOOM_M;
    const dist =
      typeof camZoomDist === 'number' && Number.isFinite(camZoomDist)
        ? clampCameraZoomDist(camZoomDist)
        : clampCameraZoomDist(baseDist);
    const safePitch = clampCameraPitchRad(camPitch);
    const lookY = carPos.y + 1.2;
    const horizDist = Math.max(0.85, Math.cos(safePitch) * dist);
    const rawX = carPos.x + Math.sin(camYaw) * horizDist;
    const rawZ = carPos.z + Math.cos(camYaw) * horizDist;
    const terrainGroundY = groundHeightAt(rawX, rawZ);

    return {
      position: {
        x: rawX,
        y: Math.max(
          lookY + Math.max(0.45, Math.sin(safePitch) * dist),
          carPos.y + 0.7,
          terrainGroundY + 0.5
        ),
        z: rawZ,
      },
      lookAt: {
        x: carPos.x,
        y: lookY,
        z: carPos.z,
      },
      fov,
    };
  }
}

/**
 * CinematicCameraController — Drives smooth aerial spline flyovers for startup/title screens
 * and cinematic handover framing.
 */
export class CinematicCameraController {
  public computeTitleTourPose(elapsed: number): {
    position: Vector3Tuple;
    lookAt: Vector3Tuple;
    fov: number;
  } {
    const tourAngle = elapsed * 0.14;
    const tourRadius = 38;
    return {
      position: {
        x: Math.sin(tourAngle) * tourRadius,
        y: 14 + Math.sin(elapsed * 0.3) * 3,
        z: Math.cos(tourAngle) * tourRadius,
      },
      lookAt: { x: 0, y: 4, z: -8 },
      fov: 62,
    };
  }
}

export class NPCDialogueCameraController {
  public computePose(params: {
    actorPos: Vector3Tuple;
    npcPos: Vector3Tuple;
    insideBuildingName: string | null;
  }): { position: Vector3Tuple; lookAt: Vector3Tuple; fov: number } {
    const { actorPos, npcPos, insideBuildingName } = params;
    const dx = npcPos.x - actorPos.x;
    const dz = npcPos.z - actorPos.z;
    const dist = Math.max(0.5, Math.hypot(dx, dz));
    const dirX = dx / dist;
    const dirZ = dz / dist;
    // Perpendicular offset so both speaker & player are framed naturally
    const perpX = -dirZ;
    const perpZ = dirX;

    const midX = (actorPos.x + npcPos.x) * 0.5;
    const midY = Math.max(actorPos.y, npcPos.y) + 1.38;
    const midZ = (actorPos.z + npcPos.z) * 0.5;

    const sideDist = insideBuildingName ? 2.4 : 3.1;
    const backDist = insideBuildingName ? 1.15 : 1.55;
    const camX = midX + perpX * sideDist - dirX * backDist;
    const camZ = midZ + perpZ * sideDist - dirZ * backDist;
    const groundY = groundHeightAt(camX, camZ);

    return {
      position: {
        x: camX,
        y: Math.max(midY + 0.32, groundY + 0.75),
        z: camZ,
      },
      lookAt: { x: midX, y: midY, z: midZ },
      fov: 54,
    };
  }
}

/**
 * CameraTransitionManager & Modular CameraManager Coordinator
 */
export class CameraManager {
  public characterCamera = new CharacterCameraController();
  public vehicleCamera = new VehicleCameraController();
  public interiorCamera = new InteriorCameraController();
  public collisionController = new CameraCollisionController();
  public cinematicCamera = new CinematicCameraController();
  public npcDialogueCamera = new NPCDialogueCameraController();

  private currentLookAt = new THREE.Vector3(0, 1.5, 14);

  public computeDesiredPose(params: {
    inVehicle: boolean;
    insideBuildingName: string | null;
    actorPos: Vector3Tuple;
    carPos: Vector3Tuple;
    carHeading: number;
    carSpeed: number;
    vehicleCategory: VehicleCategory;
    perspective: CameraPerspective;
    camYaw: number;
    camPitch: number;
    moveSpeed: number;
    isSprinting: boolean;
    grounded: boolean;
    isSwimming: boolean;
    buildings: BoundingBox2D[];
    conversationNpcPos?: Vector3Tuple | null;
    camZoomDist?: number;
    interiorRoomBounds?: {
      minX: number;
      maxX: number;
      minY: number;
      maxY: number;
      minZ: number;
      maxZ: number;
    } | null;
  }): CameraRigPose {
    let rawPose: { position: Vector3Tuple; lookAt: Vector3Tuple; fov: number };
    let activeModule: CameraRigPose['activeModule'];
    const effectiveInside = params.insideBuildingName || (params.interiorRoomBounds ? 'shop_interior' : null);

    if (!params.inVehicle && params.conversationNpcPos) {
      activeModule = 'CinematicCameraController';
      rawPose = this.npcDialogueCamera.computePose({
        actorPos: params.actorPos,
        npcPos: params.conversationNpcPos,
        insideBuildingName: effectiveInside,
      });
    } else if (params.inVehicle) {
      activeModule = 'VehicleCameraController';
      rawPose = this.vehicleCamera.computePose({
        carPos: params.carPos,
        carHeading: params.carHeading,
        carSpeed: params.carSpeed,
        camYaw: params.camYaw,
        camPitch: params.camPitch,
        perspective: params.perspective,
        category: params.vehicleCategory,
        camZoomDist: params.camZoomDist,
      });
    } else if (effectiveInside) {
      activeModule = 'InteriorCameraController';
      rawPose = this.interiorCamera.computePose({
        actorPos: params.actorPos,
        camYaw: params.camYaw,
        camPitch: params.camPitch,
        camZoomDist: params.camZoomDist,
      });
    } else {
      activeModule = 'CharacterCameraController';
      rawPose = this.characterCamera.computePose({
        actorPos: params.actorPos,
        camYaw: params.camYaw,
        camPitch: params.camPitch,
        moveSpeed: params.moveSpeed,
        isSprinting: params.isSprinting,
        grounded: params.grounded,
        isSwimming: params.isSwimming,
        camZoomDist: params.camZoomDist,
      });
    }

    const occlusion = this.collisionController.resolveCameraWallOcclusion(
      rawPose.lookAt,
      rawPose.position,
      params.buildings,
      effectiveInside
    );

    let finalPos = occlusion.position;
    let pulledIn = occlusion.pulledIn;
    if (params.interiorRoomBounds && !params.inVehicle) {
      const r = params.interiorRoomBounds;
      const wallM = 0.34;
      const ceilM = 0.32;
      const floorM = 0.45;
      const cx = Math.max(r.minX + wallM, Math.min(r.maxX - wallM, finalPos.x));
      const cy = Math.max(r.minY + floorM, Math.min(r.maxY - ceilM, finalPos.y));
      const cz = Math.max(r.minZ + wallM, Math.min(r.maxZ - wallM, finalPos.z));
      if (cx !== finalPos.x || cy !== finalPos.y || cz !== finalPos.z) {
        pulledIn = true;
      }
      finalPos = { x: cx, y: cy, z: cz };
    }

    return {
      position: finalPos,
      lookAt: rawPose.lookAt,
      fov: rawPose.fov,
      activeModule,
      wallPulledIn: pulledIn,
    };
  }

  public snapCamera(camera: THREE.PerspectiveCamera, pose: CameraRigPose) {
    camera.position.set(pose.position.x, pose.position.y, pose.position.z);
    this.currentLookAt.set(pose.lookAt.x, pose.lookAt.y, pose.lookAt.z);
    camera.lookAt(this.currentLookAt);
    if (Math.abs(camera.fov - pose.fov) > 0.15) {
      camera.fov = pose.fov;
      camera.updateProjectionMatrix();
    }
  }

  public applyDampedCamera(
    camera: THREE.PerspectiveCamera,
    pose: CameraRigPose,
    dt: number,
    dampingLambda = CAMERA_FOLLOW_LAMBDA
  ) {
    const dx = pose.position.x - camera.position.x;
    const dy = pose.position.y - camera.position.y;
    const dz = pose.position.z - camera.position.z;
    // Automatically snap cleanly on teleports / fast-travel jumps > 30m
    if (dx * dx + dy * dy + dz * dz > 900) {
      this.snapCamera(camera, pose);
      return;
    }

    const alpha = 1 - Math.exp(-dampingLambda * dt);
    camera.position.x += dx * alpha;
    camera.position.y += dy * alpha;
    camera.position.z += dz * alpha;

    // Guarantee camera can never dip below the ground during smoothing or low pitch orbits
    const floorY = groundHeightAt(camera.position.x, camera.position.z) + 0.45;
    if (camera.position.y < floorY) {
      camera.position.y = floorY;
    }

    this.currentLookAt.x += (pose.lookAt.x - this.currentLookAt.x) * alpha;
    this.currentLookAt.y += (pose.lookAt.y - this.currentLookAt.y) * alpha;
    this.currentLookAt.z += (pose.lookAt.z - this.currentLookAt.z) * alpha;

    camera.lookAt(this.currentLookAt);

    if (Math.abs(camera.fov - pose.fov) > 0.15) {
      camera.fov = THREE.MathUtils.damp(camera.fov, pose.fov, 6, dt);
      camera.updateProjectionMatrix();
    }
  }
}

export const globalCameraManager = new CameraManager();
