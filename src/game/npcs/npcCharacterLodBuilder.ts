import * as THREE from 'three';
import {
  ArticulatedCharacterRig,
  animateCharacterRig,
  createHumanRigFromSpec,
} from '../characters/characterModels';
import {
  CompactNpcIdentityRecord,
  NpcCharacterLodTier,
  buildAppearanceFromIdentity,
  resolveNpcCharacterLodTier,
} from './npcCharacterDesignLibrary';
import { getClothesNormalMap } from '../world/surfaceNormalMaps';

// ============================================================================
// PHASE 36 — REUSABLE 4-TIER LOD ARTICULATED NPC CHARACTER VISUAL BUILDER
// Near (<40m): Full 45-bone SkinnedMesh human rig (fingers, toes, morph faces)
// Medium (40-110m): Simplified multi-part articulated human mesh (shared geos)
// Far (110-240m): Minimal low-detail silhouette mesh
// Very Far (>240m): Zero 3D rendering (statistical compact identity only)
// ============================================================================

const sharedMediumGeos = (() => {
  const head = new THREE.SphereGeometry(0.115, 10, 8);
  const hair = new THREE.SphereGeometry(0.122, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.58);
  const torso = new THREE.BoxGeometry(0.38, 0.54, 0.21);
  const pelvis = new THREE.BoxGeometry(0.34, 0.16, 0.2);
  const arm = new THREE.CylinderGeometry(0.048, 0.042, 0.54, 6);
  const leg = new THREE.CylinderGeometry(0.068, 0.052, 0.78, 6);
  const shoe = new THREE.BoxGeometry(0.11, 0.08, 0.22);
  const farBody = new THREE.CylinderGeometry(0.18, 0.16, 1.48, 6);
  const farHead = new THREE.SphereGeometry(0.12, 6, 5);
  return { head, hair, torso, pelvis, arm, leg, shoe, farBody, farHead };
})();

export interface NpcLodCharacterVisual {
  readonly identity: CompactNpcIdentityRecord;
  readonly root: THREE.Group;
  currentTier: NpcCharacterLodTier;
  updateLodAndAnimate: (params: {
    distanceMeters: number;
    dtSec: number;
    speedMps: number;
    isTalking?: boolean;
    isSitting?: boolean;
  }) => NpcCharacterLodTier;
  dispose: () => void;
}

export function createLodNpcCharacter(identity: CompactNpcIdentityRecord): NpcLodCharacterVisual {
  const root = new THREE.Group();
  root.name = `phase36_npc_${identity.id}`;

  let nearRig: ArticulatedCharacterRig | null = null;
  let mediumGroup: THREE.Group | null = null;
  let mediumLimbs: { leftArm: THREE.Mesh; rightArm: THREE.Mesh; leftLeg: THREE.Mesh; rightLeg: THREE.Mesh } | null = null;
  let farGroup: THREE.Group | null = null;
  const ownedMaterials: THREE.Material[] = [];

  const appearance = buildAppearanceFromIdentity(identity);
  const scaleY = appearance.proportions.heightScale;

  const ensureMedium = () => {
    if (mediumGroup) return;
    const g = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: identity.skinToneHex, roughness: 0.72 });
    const hairMat = new THREE.MeshStandardMaterial({ color: identity.hairColorHex, roughness: 0.8 });
    const clothesNormalMap = getClothesNormalMap(4);
    const upperMat = new THREE.MeshStandardMaterial({
      color: identity.upperColorHex,
      normalMap: clothesNormalMap,
      normalScale: new THREE.Vector2(0.7, 0.7),
      roughness: 0.84,
    });
    const lowerMat = new THREE.MeshStandardMaterial({
      color: identity.lowerColorHex,
      normalMap: clothesNormalMap,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughness: 0.86,
    });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.6 });
    ownedMaterials.push(skinMat, hairMat, upperMat, lowerMat, shoeMat);

    const head = new THREE.Mesh(sharedMediumGeos.head, skinMat);
    head.position.y = 1.62 * scaleY;
    const hair = new THREE.Mesh(sharedMediumGeos.hair, hairMat);
    hair.position.y = 1.64 * scaleY;

    const torso = new THREE.Mesh(sharedMediumGeos.torso, upperMat);
    torso.position.y = 1.19 * scaleY;
    const pelvis = new THREE.Mesh(sharedMediumGeos.pelvis, lowerMat);
    pelvis.position.y = 0.87 * scaleY;

    const leftArm = new THREE.Mesh(sharedMediumGeos.arm, upperMat);
    leftArm.position.set(-0.24, 1.15 * scaleY, 0);
    const rightArm = new THREE.Mesh(sharedMediumGeos.arm, upperMat);
    rightArm.position.set(0.24, 1.15 * scaleY, 0);

    const leftLeg = new THREE.Mesh(sharedMediumGeos.leg, lowerMat);
    leftLeg.position.set(-0.1, 0.44 * scaleY, 0);
    const rightLeg = new THREE.Mesh(sharedMediumGeos.leg, lowerMat);
    rightLeg.position.set(0.1, 0.44 * scaleY, 0);

    const leftShoe = new THREE.Mesh(sharedMediumGeos.shoe, shoeMat);
    leftShoe.position.set(-0.1, 0.04, 0.04);
    const rightShoe = new THREE.Mesh(sharedMediumGeos.shoe, shoeMat);
    rightShoe.position.set(0.1, 0.04, 0.04);

    g.add(head, hair, torso, pelvis, leftArm, rightArm, leftLeg, rightLeg, leftShoe, rightShoe);
    mediumGroup = g;
    mediumLimbs = { leftArm, rightArm, leftLeg, rightLeg };
    root.add(g);
  };

  const ensureFar = () => {
    if (farGroup) return;
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshLambertMaterial({ color: identity.upperColorHex });
    const headMat = new THREE.MeshLambertMaterial({ color: identity.skinToneHex });
    ownedMaterials.push(bodyMat, headMat);
    const body = new THREE.Mesh(sharedMediumGeos.farBody, bodyMat);
    body.position.y = 0.74 * scaleY;
    const head = new THREE.Mesh(sharedMediumGeos.farHead, headMat);
    head.position.y = 1.6 * scaleY;
    g.add(body, head);
    farGroup = g;
    root.add(g);
  };

  const ensureNear = () => {
    if (nearRig) return;
    nearRig = createHumanRigFromSpec(appearance, 0x38bdf8, false);
    root.add(nearRig.root);
  };

  let walkPhase = (identity.numericId % 17) * 0.4;
  let currentTier: NpcCharacterLodTier = 'very_far';

  const instance: NpcLodCharacterVisual = {
    identity,
    root,
    currentTier,
    updateLodAndAnimate({ distanceMeters, dtSec, speedMps, isTalking = false, isSitting = false }) {
      const nextTier = resolveNpcCharacterLodTier(distanceMeters);
      currentTier = nextTier;
      instance.currentTier = nextTier;

      if (nextTier === 'very_far') {
        root.visible = false;
        return nextTier;
      }

      root.visible = true;
      if (nextTier === 'near') {
        ensureNear();
        if (nearRig) {
          nearRig.root.visible = true;
          walkPhase += dtSec;
          animateCharacterRig(nearRig, speedMps, true, walkPhase, dtSec, false, isSitting, {
            isTalking,
          });
        }
        if (mediumGroup) mediumGroup.visible = false;
        if (farGroup) farGroup.visible = false;
      } else if (nextTier === 'medium') {
        ensureMedium();
        if (mediumGroup) {
          mediumGroup.visible = true;
          if (mediumLimbs) {
            walkPhase += dtSec * Math.max(0, speedMps) * 3.8;
            const swing = speedMps > 0.15 ? Math.sin(walkPhase) * 0.42 : 0;
            mediumLimbs.leftLeg.rotation.x = swing;
            mediumLimbs.rightLeg.rotation.x = -swing;
            mediumLimbs.leftArm.rotation.x = -swing * 0.8;
            mediumLimbs.rightArm.rotation.x = swing * 0.8;
          }
        }
        if (nearRig) nearRig.root.visible = false;
        if (farGroup) farGroup.visible = false;
      } else {
        ensureFar();
        if (farGroup) farGroup.visible = true;
        if (nearRig) nearRig.root.visible = false;
        if (mediumGroup) mediumGroup.visible = false;
      }
      return nextTier;
    },
    dispose() {
      if (nearRig) {
        nearRig.dispose();
        nearRig = null;
      }
      for (const m of ownedMaterials) m.dispose();
      ownedMaterials.length = 0;
      root.parent?.remove(root);
      root.clear();
      mediumGroup = null;
      mediumLimbs = null;
      farGroup = null;
    },
  };

  return instance;
}
