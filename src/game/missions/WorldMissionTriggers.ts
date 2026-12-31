import * as THREE from 'three';
import { BoundingBox2D, WorldMissionTrigger } from '../../types/game';
import { INITIAL_MISSIONS } from './missionDefinitions';
import { VICE_BAY_BUILDINGS } from '../world/cities/worldData';

export const WORLD_MISSION_TRIGGERS: WorldMissionTrigger[] = INITIAL_MISSIONS.map(
  (m, idx) => ({
    id: `trigger_${m.id}`,
    missionId: m.id,
    title: m.title,
    category: m.category,
    promptText: `Start Mission ${m.number}: "${m.title}"`,
    x: m.triggerLocation.x,
    y: m.triggerLocation.y,
    z: m.triggerLocation.z,
    radius: 3.6,
    accentColor: idx === 0 ? 0xf59e0b : idx === 1 ? 0x10b981 : 0xec4899,
  })
);

/**
 * Checks if the player's current position is inside any World-Space Mission Trigger Zone.
 */
export function findActiveMissionTriggerZone(
  playerX: number,
  playerZ: number,
  currentActiveMissionId: string
): WorldMissionTrigger | null {
  for (const trigger of WORLD_MISSION_TRIGGERS) {
    const dist = Math.hypot(playerX - trigger.x, playerZ - trigger.z);
    if (dist <= trigger.radius && trigger.missionId !== currentActiveMissionId) {
      return trigger;
    }
  }
  return null;
}

/**
 * Checks if the player is standing at the entrance of a building and returns its lock status or access status.
 */
export function inspectNearbyBuildingAccess(
  playerX: number,
  playerZ: number,
  unlockedBuildingIds: string[]
): {
  building: BoundingBox2D;
  isUnlocked: boolean;
  message: string;
} | null {
  for (const b of VICE_BAY_BUILDINGS) {
    if (!b.interiorDoor) continue;
    const dist = Math.hypot(playerX - b.interiorDoor.x, playerZ - b.interiorDoor.z);
    if (dist <= b.interiorDoor.radius + 1.2) {
      const isUnlocked =
        unlockedBuildingIds.length > 0
          ? unlockedBuildingIds.includes(b.id)
          : Boolean(b.initiallyUnlocked);
      if (isUnlocked) {
        return {
          building: b,
          isUnlocked: true,
          message: b.enterable
            ? `${b.name} — Unlocked & Accessible (Walk through doorway)`
            : `${b.name} (${b.purpose}) — Security Access Granted`,
        };
      } else {
        return {
          building: b,
          isUnlocked: false,
          message:
            b.lockReason ||
            `Locked: Complete required story mission to unlock ${b.name}.`,
        };
      }
    }
  }
  return null;
}

/**
 * Creates 3D glowing mission trigger pads in the Vice Bay scene so players can see and walk into mission start zones.
 */
export class WorldMissionTriggerRenderer {
  private pads: THREE.Group[] = [];

  constructor(scene: THREE.Scene) {
    for (const trig of WORLD_MISSION_TRIGGERS) {
      const group = new THREE.Group();
      group.position.set(trig.x, 0.05, trig.z);

      const outerRingGeo = new THREE.RingGeometry(1.4, 1.72, 24);
      outerRingGeo.rotateX(-Math.PI / 2);
      const outerRingMat = new THREE.MeshBasicMaterial({
        color: trig.accentColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
      });
      const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);

      const pillarGeo = new THREE.CylinderGeometry(1.32, 1.32, 1.65, 20, 1, true);
      const pillarMat = new THREE.MeshBasicMaterial({
        color: trig.accentColor,
        transparent: true,
        opacity: 0.09,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const pillar = new THREE.Mesh(pillarGeo, pillarMat);
      pillar.position.y = 0.85;

      group.add(outerRing, pillar);
      scene.add(group);
      this.pads.push(group);
    }
  }

  public update(elapsed: number) {
    for (let i = 0; i < this.pads.length; i++) {
      this.pads[i].rotation.y = elapsed * 0.9 + i;
    }
  }

  public dispose(scene: THREE.Scene) {
    for (const pad of this.pads) {
      scene.remove(pad);
      pad.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        if (m.material) {
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material.dispose();
        }
      });
    }
    this.pads.length = 0;
  }
}
