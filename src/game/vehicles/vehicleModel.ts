import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
  VehicleCategory,
  VehicleDamageState,
  VehicleWheelStyle,
} from '../../types/game';
import { VEHICLE_WHEEL_OPTIONS } from './vehicleEcosystem';
import {
  PAINT_FINISH_OPTIONS,
  PaintFinishId,
  VisualDamageDescriptors,
} from './vehicleConditionAndCustomisation';
import {
  MIRROR_CLEARCOAT_ROUGHNESS,
  applyMirrorClearcoatFresnel,
} from './clearcoatFresnelPaint';
import {
  VehicleCategoryGroup,
  VehicleLodTier,
  VehicleSilhouetteArchetype,
  inferArchetypeFromPlayableSpec,
} from './vehicleAssetRegistry';
import {
  VehicleDashboardRig,
  VehicleDashboardTelemetry,
  buildVehicleInteriorRig,
} from './vehicleInteriors';
import {
  VehicleModularAttachments,
  applyArchetypeAttachments,
  buildDetailedWheelAssembly,
  buildVehicleModularAttachments,
  getSharedWheelTextures,
} from './vehicleDesignBuilders';
import { VEHICLE_PBR_ROUGHNESS } from '../world/pbrMaterialSystem';
import {
  BrakeLightGlowAssembly,
  computeBrakeLightState,
  createBrakeLightGlowAssembly,
} from '../world/emissiveGlowSystem';
import {
  attachCarConceptGlbToVehicle,
  createRoundedStage4CarMesh,
  tryLoadCarConceptGlb,
} from './stage4Vehicles';

export interface SportsCarRig {
  root: THREE.Group;
  chassisGroup: THREE.Group;
  interiorGroup: THREE.Group;
  interiorRig: VehicleDashboardRig;
  attachments: VehicleModularAttachments;
  steeringWheelPivot: THREE.Group;
  leftDoorPivot: THREE.Group;
  rightDoorPivot: THREE.Group;
  bodyPaintMat: THREE.MeshPhysicalMaterial;
  accentMat: THREE.MeshStandardMaterial;
  rimMat: THREE.MeshStandardMaterial;
  tireMat: THREE.MeshStandardMaterial;
  exhaustMat: THREE.MeshStandardMaterial;
  brakeLightMat: THREE.MeshStandardMaterial;
  brakeGlow: BrakeLightGlowAssembly;
  headlightMat: THREE.MeshStandardMaterial;
  headlightBeamLeft: THREE.Mesh;
  headlightBeamRight: THREE.Mesh;
  wheels: THREE.Group[]; // [FL, FR, RL, RR]
  aircraftGroup: THREE.Group;
  aircraftPropeller: THREE.Group;
  watercraftGroup: THREE.Group;
  industrialGroup: THREE.Group;
  industrialBoomPivot: THREE.Group;
  emergencyLightbarGroup: THREE.Group;
  activeArchetype: VehicleSilhouetteArchetype;
  activeCategoryGroup: VehicleCategoryGroup;
  setSteeringAngle: (steerRad: number) => void;
  setDoorOpenAmount: (openRatio: number, side?: 'left' | 'right' | 'both') => void;
  setHoodOpenAmount: (openRatio: number) => void;
  setTrunkOpenAmount: (openRatio: number) => void;
  setConvertibleRoofOpen: (openRatio: number) => void;
  applyWheelStyle: (style: VehicleWheelStyle) => void;
  applyDamageVisuals: (damage: VehicleDamageState) => void;
  applyExtendedDamageVisuals: (
    descriptors: VisualDamageDescriptors,
    baseFinishId?: PaintFinishId
  ) => void;
  applyPaintFinish: (finishId: PaintFinishId) => void;
  updateDashboard: (telemetry: VehicleDashboardTelemetry, force?: boolean) => void;
  setLodTier: (tier: VehicleLodTier) => void;
  applyArchetype: (
    group: VehicleCategoryGroup,
    archetype: VehicleSilhouetteArchetype,
    colorHex: string,
    accentHex: string
  ) => void;
  applyVehicleCategory: (
    category: VehicleCategory,
    colorHex: string,
    accentHex: string
  ) => void;
  applyCatalogDomain: (
    domain:
      | 'car'
      | 'road_4wheel'
      | 'rc_micro'
      | 'motorcycle'
      | 'aircraft'
      | 'boat'
      | 'water_surface'
      | 'submarine'
      | 'train'
      | 'rail'
      | 'industrial'
      | 'industrial_heavy',
    colorHex: string,
    accentHex: string
  ) => void;
  dispose: () => void;
}

/**
 * Builds a Phase 61–70 multi-part 3D vehicle rig supporting all categories,
 * detailed spoked alloy wheels with brake discs/calipers, procedural tire/grille PBR maps,
 * full 3D cockpit interior with live CanvasTexture instrument cluster,
 * articulated doors/hood/trunk/convertible roof/wipers/industrial/aviation/marine pivots,
 * and clean LOD2 proxy switching + GPU disposal.
 */
export function createSportsCarRig(
  colorHex = '#e11d48',
  accentHex = '#38bdf8',
  isSoftwareGl = false
): SportsCarRig {
  const root = new THREE.Group();
  root.name = 'playable_sports_car';

  const { tireBumpTex, grilleTex } = getSharedWheelTextures();

  // Ground contact shadow plane
  const shadowGeo = new THREE.PlaneGeometry(2.55, 4.95);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x020617,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.position.y = 0.02;
  root.add(shadowMesh);

  // Chassis group (allows pitch/roll suspension tilt)
  const chassisGroup = new THREE.Group();
  chassisGroup.position.y = 0.36;
  root.add(chassisGroup);

  const bodyPaintMat = applyMirrorClearcoatFresnel(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(colorHex),
      metalness: 0.78,
      roughness: VEHICLE_PBR_ROUGHNESS.carPaint,
      clearcoat: 1.0,
      clearcoatRoughness: MIRROR_CLEARCOAT_ROUGHNESS,
    }),
    { clearcoat: 1.0, clearcoatRoughness: MIRROR_CLEARCOAT_ROUGHNESS, fresnelSheenStrength: 1.15 }
  );

  const carbonMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.55,
    metalness: 0.35,
  });

  const grilleMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.58,
    metalness: 0.48,
    ...(grilleTex ? { map: grilleTex } : {}),
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    roughness: 0.3,
    metalness: 0.6,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    metalness: 0.1,
    roughness: 0.08,
    transmission: isSoftwareGl ? 0 : 0.75,
    transparent: true,
    opacity: isSoftwareGl ? 0.44 : 0.7,
    clearcoat: 1.0,
  });

  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xe0f2fe,
    emissiveIntensity: 0.08,
    roughness: 0.15,
  });

  const brakeLightMat = new THREE.MeshStandardMaterial({
    color: 0xff1e2a,
    emissive: 0xff1420,
    emissiveIntensity: 1.95,
    roughness: 0.18,
    toneMapped: false,
  });

  const dashDisplayMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.85,
    roughness: 0.2,
  });

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    bumpScale: tireBumpTex ? 0.015 : 0,
    roughness: VEHICLE_PBR_ROUGHNESS.tires,
    metalness: 0.04,
    ...(tireBumpTex ? { bumpMap: tireBumpTex } : {}),
  });

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: VEHICLE_PBR_ROUGHNESS.chrome,
    metalness: 0.9,
  });

  // 1. Main Rounded Lower Body Sculpt & Front Radiator Grille
  const lowerBody = new THREE.Mesh(
    new RoundedBoxGeometry(2.04, 0.46, 4.46, 3, 0.13),
    bodyPaintMat
  );
  lowerBody.position.y = 0.18;
  lowerBody.castShadow = true;
  lowerBody.receiveShadow = true;
  chassisGroup.add(lowerBody);

  const frontGrille = new THREE.Mesh(
    new RoundedBoxGeometry(1.16, 0.22, 0.08, 2, 0.03),
    grilleMat
  );
  frontGrille.position.set(0, 0.11, 2.23);
  chassisGroup.add(frontGrille);

  // Side air intakes
  const intakeGeo = new RoundedBoxGeometry(0.14, 0.18, 0.62, 2, 0.03);
  const intakeL = new THREE.Mesh(intakeGeo, grilleMat);
  intakeL.position.set(0.99, 0.18, -0.78);
  const intakeR = intakeL.clone();
  intakeR.position.x = -0.99;
  chassisGroup.add(intakeL, intakeR);

  // 2. Carbon Front Splitter & Rear Diffuser with Aero Fins
  const splitter = new THREE.Mesh(
    new RoundedBoxGeometry(2.08, 0.11, 4.64, 2, 0.04),
    carbonMat
  );
  splitter.position.y = -0.02;
  chassisGroup.add(splitter);

  for (let i = -2; i <= 2; i++) {
    const fin = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.12, 0.22),
      carbonMat
    );
    fin.position.set(i * 0.26, -0.02, -2.26);
    chassisGroup.add(fin);
  }

  // 3. Side Aero Blades / Accent Strips
  const sideAccent = new THREE.Mesh(
    new RoundedBoxGeometry(2.1, 0.06, 2.82, 2, 0.02),
    accentMat
  );
  sideAccent.position.set(0, 0.05, 0);
  chassisGroup.add(sideAccent);

  // 4. Aerodynamic Rounded Greenhouse Cabin Canopy + Sloped Glass
  const cabin = new THREE.Mesh(
    new RoundedBoxGeometry(1.58, 0.44, 1.98, 3, 0.14),
    glassMat
  );
  cabin.position.set(0, 0.56, -0.18);
  cabin.castShadow = true;
  chassisGroup.add(cabin);

  const roof = new THREE.Mesh(
    new RoundedBoxGeometry(1.48, 0.09, 1.48, 2, 0.04),
    bodyPaintMat
  );
  roof.position.set(0, 0.78, -0.22);
  chassisGroup.add(roof);

  // Sculpted Rounded Front Hood Slope
  const hood = new THREE.Mesh(
    new RoundedBoxGeometry(1.86, 0.16, 1.38, 2, 0.06),
    bodyPaintMat
  );
  hood.position.set(0, 0.36, 1.42);
  hood.rotation.x = 0.13;
  chassisGroup.add(hood);

  // Aerodynamic Side Mirrors with glass face
  for (const side of [1, -1] as const) {
    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.035, 0.04), bodyPaintMat);
    stalk.position.set(side * 0.98, 0.46, 0.58);
    const housing = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.095, 0.11, 2, 0.028), bodyPaintMat);
    housing.position.set(side * 1.07, 0.47, 0.58);
    const mGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.07), glassMat);
    mGlass.position.set(side * 1.07, 0.47, 0.52);
    mGlass.rotation.y = Math.PI;
    chassisGroup.add(stalk, housing, mGlass);
  }

  // 5. Working Hinged Doors (Left & Right) with rounded panels & door handles
  const leftDoorPivot = new THREE.Group();
  leftDoorPivot.name = 'left_door_pivot';
  leftDoorPivot.position.set(1.01, 0.24, 0.68);
  const leftDoorPanel = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.42, 1.24, 2, 0.025), bodyPaintMat);
  leftDoorPanel.position.set(0.02, 0, -0.62);
  const leftDoorTrim = new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.06, 1.18, 2, 0.015), accentMat);
  leftDoorTrim.position.set(0.025, 0.08, -0.62);
  const leftHandle = new THREE.Mesh(new RoundedBoxGeometry(0.04, 0.035, 0.16, 2, 0.01), carbonMat);
  leftHandle.position.set(0.075, 0.11, -0.92);
  leftDoorPivot.add(leftDoorPanel, leftDoorTrim, leftHandle);
  chassisGroup.add(leftDoorPivot);

  const rightDoorPivot = new THREE.Group();
  rightDoorPivot.name = 'right_door_pivot';
  rightDoorPivot.position.set(-1.01, 0.24, 0.68);
  const rightDoorPanel = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.42, 1.24, 2, 0.025), bodyPaintMat);
  rightDoorPanel.position.set(-0.02, 0, -0.62);
  const rightDoorTrim = new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.06, 1.18, 2, 0.015), accentMat);
  rightDoorTrim.position.set(-0.025, 0.08, -0.62);
  const rightHandle = new THREE.Mesh(new RoundedBoxGeometry(0.04, 0.035, 0.16, 2, 0.01), carbonMat);
  rightHandle.position.set(-0.075, 0.11, -0.92);
  rightDoorPivot.add(rightDoorPanel, rightDoorTrim, rightHandle);
  chassisGroup.add(rightDoorPivot);

  // 6. Phase 68 Detailed Cockpit Interior & Live Instrument Cluster
  const interiorRig = buildVehicleInteriorRig({
    group: 'road_car',
    archetype: 'sports_car',
    accentMat,
    carbonMat,
    isSoftwareGl,
  });
  const interiorGroup = interiorRig.group;
  const steeringWheelPivot = interiorRig.steeringControlPivot;
  chassisGroup.add(interiorGroup);

  // 7. Dual LED Headlights + Volumetric Cones
  const hlGeo = new THREE.BoxGeometry(0.46, 0.09, 0.12);
  const hlLeft = new THREE.Mesh(hlGeo, headlightMat);
  hlLeft.position.set(0.68, 0.26, 2.21);
  const hlRight = new THREE.Mesh(hlGeo, headlightMat);
  hlRight.position.set(-0.68, 0.26, 2.21);
  chassisGroup.add(hlLeft, hlRight);

  const beamGeo = new THREE.ConeGeometry(0.85, 5.5, 12, 1, true);
  beamGeo.rotateX(Math.PI / 2);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.07,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const headlightBeamLeft = new THREE.Mesh(beamGeo, beamMat);
  headlightBeamLeft.position.set(0.68, 0.1, 5.0);
  const headlightBeamRight = new THREE.Mesh(beamGeo, beamMat);
  headlightBeamRight.position.set(-0.68, 0.1, 5.0);
  chassisGroup.add(headlightBeamLeft, headlightBeamRight);

  // 8. Full-Width LED Rear Brake Light Bar & Exhausts + Original Fictional License Plate
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.11, 0.08), brakeLightMat);
  tailBar.position.set(0, 0.28, -2.22);
  chassisGroup.add(tailBar);

  // Brake light optical flare + dual-layer red asphalt road-bounce pool behind rear bumper
  const brakeGlow = createBrakeLightGlowAssembly({
    barWidth: 2.5,
    flareY: 0.64,
    flareZ: -2.32,
    poolWidth: 4.1,
    poolLength: 5.2,
    poolStartZ: -2.02,
  });
  brakeGlow.applyState(
    computeBrakeLightState({
      isBraking: false,
      isReversing: false,
      isStoppedOrSlow: false,
      isParkedRunning: true,
    })
  );
  root.add(brakeGlow.group);

  let plateTex: THREE.CanvasTexture | null = null;
  if (typeof document !== 'undefined') {
    const plateCanvas = document.createElement('canvas');
    plateCanvas.width = 256;
    plateCanvas.height = 84;
    const pCtx = plateCanvas.getContext('2d');
    if (pCtx) {
      pCtx.fillStyle = '#0f172a';
      pCtx.fillRect(0, 0, 256, 84);
      pCtx.strokeStyle = '#38bdf8';
      pCtx.lineWidth = 6;
      pCtx.strokeRect(4, 4, 248, 76);
      pCtx.fillStyle = '#f8fafc';
      pCtx.font = 'bold 42px monospace';
      pCtx.textAlign = 'center';
      pCtx.textBaseline = 'middle';
      pCtx.fillText('URB-2025', 128, 45);
    }
    plateTex = new THREE.CanvasTexture(plateCanvas);
    const plateMat = new THREE.MeshBasicMaterial({ map: plateTex });
    const plateMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.18), plateMat);
    plateMesh.position.set(0, 0.06, -2.245);
    plateMesh.rotation.y = Math.PI;
    chassisGroup.add(plateMesh);
  }

  const exhaustMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: VEHICLE_PBR_ROUGHNESS.chrome,
    metalness: 0.92,
  });
  const exhaustGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.22, 12);
  exhaustGeo.rotateX(Math.PI / 2);
  const exhaustLeft = new THREE.Mesh(exhaustGeo, exhaustMat);
  exhaustLeft.position.set(0.54, -0.06, -2.24);
  const exhaustRight = new THREE.Mesh(exhaustGeo, exhaustMat);
  exhaustRight.position.set(-0.54, -0.06, -2.24);
  chassisGroup.add(exhaustLeft, exhaustRight);

  // 9. Four Detailed Alloy Spoke Wheels with Brake Discs & Calipers
  const wheelPositions: [number, number, number][] = [
    [1.02, 0.36, 1.38], // Front Left
    [-1.02, 0.36, 1.38], // Front Right
    [1.02, 0.36, -1.38], // Rear Left
    [-1.02, 0.36, -1.38], // Rear Right
  ];
  const wheels: THREE.Group[] = [];
  for (const [wx, wy, wz] of wheelPositions) {
    const wGroup = buildDetailedWheelAssembly({
      radius: 0.36,
      width: 0.28,
      tireMat,
      rimMat,
      caliperColorHex: 0xe11d48,
      spokeCount: 6,
    });
    wGroup.position.set(wx, wy, wz);
    root.add(wGroup);
    wheels.push(wGroup);
  }

  // 10. Modular Category Attachments (Phases 62–67)
  const attachments = buildVehicleModularAttachments({
    chassisGroup,
    bodyPaintMat,
    accentMat,
    carbonMat,
    glassMat,
    tireMat,
    dashDisplayMat,
  });

  // 11. Methods & State
  const rig: SportsCarRig = {
    root,
    chassisGroup,
    interiorGroup,
    interiorRig,
    attachments,
    steeringWheelPivot,
    leftDoorPivot,
    rightDoorPivot,
    bodyPaintMat,
    accentMat,
    rimMat,
    tireMat,
    exhaustMat,
    brakeLightMat,
    brakeGlow,
    headlightMat,
    headlightBeamLeft,
    headlightBeamRight,
    wheels,
    aircraftGroup: attachments.aircraftGroup,
    aircraftPropeller: attachments.aircraftPropeller,
    watercraftGroup: attachments.watercraftGroup,
    industrialGroup: attachments.industrialGroup,
    industrialBoomPivot: attachments.industrialBoomPivot,
    emergencyLightbarGroup: attachments.emergencyLightbarGroup,
    activeArchetype: 'sports_car',
    activeCategoryGroup: 'road_car',

    setSteeringAngle(steerRad: number) {
      steeringWheelPivot.rotation.z = -steerRad * 2.4;
      attachments.marineRudderPivot.rotation.y = steerRad * 0.85;
    },

    setDoorOpenAmount(openRatio: number, side: 'left' | 'right' | 'both' = 'both') {
      const clamped = Math.max(0, Math.min(1, openRatio));
      const maxAngle = 0.95;
      leftDoorPivot.rotation.y = side === 'right' ? 0 : clamped * maxAngle;
      rightDoorPivot.rotation.y = side === 'left' ? 0 : -clamped * maxAngle;
    },

    setHoodOpenAmount(openRatio: number) {
      const clamped = Math.max(0, Math.min(1, openRatio));
      hood.rotation.x = 0.11 - clamped * 0.72;
    },

    setTrunkOpenAmount(openRatio: number) {
      const clamped = Math.max(0, Math.min(1, openRatio));
      attachments.trunkPivot.rotation.x = clamped * 0.85;
    },

    setConvertibleRoofOpen(openRatio: number) {
      const clamped = Math.max(0, Math.min(1, openRatio));
      attachments.convertibleRoofPivot.rotation.x = -clamped * 1.4;
    },

    applyWheelStyle(style: VehicleWheelStyle) {
      const opt =
        VEHICLE_WHEEL_OPTIONS.find((w) => w.style === style) ?? VEHICLE_WHEEL_OPTIONS[0];
      rimMat.color.setHex(opt.spokeColorHex);
    },

    applyDamageVisuals(damage: VehicleDamageState) {
      const paintWear = Math.max(0, (100 - damage.paintCondition) / 100);
      const bodyWear = Math.max(0, (100 - damage.bodyCondition) / 100);
      bodyPaintMat.roughness = VEHICLE_PBR_ROUGHNESS.carPaint + paintWear * 0.52;
      bodyPaintMat.clearcoat = Math.max(0.1, 1.0 - paintWear * 0.85);
      hood.rotation.x = 0.11 + bodyWear * 0.08;
      hood.rotation.z = bodyWear * 0.04;
      splitter.rotation.z = bodyWear * 0.025;
      glassMat.roughness = 0.08 + bodyWear * 0.26;
    },

    applyExtendedDamageVisuals(descriptors: VisualDamageDescriptors, baseFinishId?: PaintFinishId) {
      const baseOpt =
        (baseFinishId && PAINT_FINISH_OPTIONS.find((f) => f.id === baseFinishId)) ||
        PAINT_FINISH_OPTIONS[0];
      bodyPaintMat.roughness = Math.max(
        0.08,
        Math.min(
          0.95,
          baseOpt.roughness +
            descriptors.paintWear * 0.42 +
            descriptors.dirtAccumulation * 0.36 -
            descriptors.wetGlossBoost * 0.16
        )
      );
      bodyPaintMat.clearcoat = Math.max(
        0.05,
        Math.min(
          1.0,
          baseOpt.clearcoat -
            descriptors.paintWear * 0.65 -
            descriptors.dirtAccumulation * 0.45 +
            descriptors.wetGlossBoost * 0.35
        )
      );
      hood.rotation.x = 0.11 + descriptors.dentSeverity * 0.085;
      hood.rotation.z = descriptors.bumperSkewRad * 0.65;
      splitter.rotation.z = -descriptors.bumperSkewRad * 0.5;
      glassMat.roughness = Math.min(0.65, 0.08 + descriptors.windowCrackOpacity * 0.55 + descriptors.dirtAccumulation * 0.18);
      glassMat.opacity = isSoftwareGl
        ? Math.min(0.88, 0.44 + descriptors.windowCrackOpacity * 0.35)
        : Math.min(0.92, 0.7 + descriptors.windowCrackOpacity * 0.2);
      headlightMat.emissiveIntensity = Math.max(
        0.05,
        headlightMat.emissiveIntensity * descriptors.headlightDimFactor
      );
      tireMat.roughness = Math.max(
        0.45,
        VEHICLE_PBR_ROUGHNESS.tires - descriptors.tyreWearRatio * 0.25 + descriptors.dirtAccumulation * 0.1
      );
    },

    applyPaintFinish(finishId: PaintFinishId) {
      const opt =
        PAINT_FINISH_OPTIONS.find((f) => f.id === finishId) ?? PAINT_FINISH_OPTIONS[0];
      bodyPaintMat.roughness = opt.roughness;
      bodyPaintMat.metalness = opt.metalness;
      bodyPaintMat.clearcoat = opt.clearcoat;
      bodyPaintMat.clearcoatRoughness = opt.clearcoatRoughness;
    },

    updateDashboard(telemetry: VehicleDashboardTelemetry, force = false) {
      interiorRig.updateTelemetry(telemetry, force);
    },

    setLodTier(tier: VehicleLodTier) {
      const showProxy = tier === 'LOD2_LOW';
      const culled = tier === 'CULLED';
      root.visible = !culled;
      attachments.lod2ProxyMesh.visible = showProxy;
      interiorGroup.visible = tier === 'LOD0_FULL';
      leftDoorPivot.visible = !showProxy;
      rightDoorPivot.visible = !showProxy;
      lowerBody.visible = !showProxy;
      cabin.visible = !showProxy && rig.activeArchetype !== 'city_bus';
      roof.visible = !showProxy && rig.activeArchetype !== 'city_bus' && rig.activeArchetype !== 'convertible';
    },

    applyArchetype(
      group: VehicleCategoryGroup,
      archetype: VehicleSilhouetteArchetype,
      nextColorHex: string,
      nextAccentHex: string
    ) {
      rig.activeCategoryGroup = group;
      rig.activeArchetype = archetype;
      bodyPaintMat.color.set(nextColorHex);
      accentMat.color.set(nextAccentHex);
      applyArchetypeAttachments(attachments, group, archetype);

      const isBus =
        archetype === 'city_bus' ||
        archetype === 'double_decker_bus' ||
        archetype === 'school_bus' ||
        archetype === 'luxury_coach' ||
        archetype === 'minibus';
      const isBoat = group === 'marine';
      const isTwoWheel = group === 'two_wheeler';
      const isHeavy =
        isBus ||
        archetype === 'box_truck' ||
        archetype === 'semi_tractor' ||
        archetype === 'dump_truck' ||
        archetype === 'mixer_truck' ||
        archetype === 'tanker_truck' ||
        archetype === 'garbage_truck';
      const isTall =
        archetype === 'suv' ||
        archetype === 'offroad_4x4' ||
        archetype === 'pickup' ||
        archetype === 'police_suv';
      const isVan = archetype === 'van_cargo' || archetype === 'van_passenger' || archetype === 'ambulance';

      cabin.visible = !isBus && !isTwoWheel;
      roof.visible = !isBus && !isTwoWheel && archetype !== 'convertible';
      lowerBody.visible = !isTwoWheel;
      hood.visible = !isTwoWheel;
      leftDoorPivot.visible = !isTwoWheel && !isBus;
      rightDoorPivot.visible = !isTwoWheel && !isBus;
      frontGrille.visible = !isTwoWheel && !isBoat && group !== 'aviation';

      wheels.forEach((w, idx) => {
        w.visible = !isBoat;
        if (isTwoWheel) {
          w.position.x = 0;
          w.visible = idx === 0 || idx === 2;
        } else {
          const baseSide = idx % 2 === 0 ? 1.02 : -1.02;
          w.position.x = isHeavy ? baseSide * 1.15 : baseSide;
        }
      });

      const scaleX = isTwoWheel ? 0.5 : isHeavy ? 1.16 : 1.0;
      const scaleY = isTwoWheel
        ? 0.85
        : archetype === 'double_decker_bus'
          ? 1.56
          : isTall
            ? 1.18
            : isVan || isHeavy
              ? 1.24
              : archetype === 'supercar' || archetype === 'hypercar'
                ? 0.92
                : 1.0;
      const scaleZ = isTwoWheel
        ? 0.76
        : isBus
          ? 1.38
          : isHeavy
            ? 1.26
            : archetype === 'pickup' || archetype === 'luxury_sedan'
              ? 1.14
              : archetype === 'limousine'
                ? 1.48
                : 1.0;

      chassisGroup.scale.set(scaleX, scaleY, scaleZ);
    },

    applyVehicleCategory(category, nextColorHex, nextAccentHex) {
      const archetype = inferArchetypeFromPlayableSpec(category);
      const group: VehicleCategoryGroup =
        category === 'Boat'
          ? 'marine'
          : category === 'Motorcycle'
            ? 'two_wheeler'
            : category === 'Emergency Vehicle'
              ? 'emergency'
              : category === 'Off-Road Vehicle'
                ? 'industrial_offroad'
                : category === 'Bus' ||
                    category === 'Taxi' ||
                    category === 'Van' ||
                    category === 'Delivery Truck' ||
                    category === 'Heavy Truck' ||
                    category === 'Truck'
                  ? 'transit_commercial'
                  : 'road_car';
      rig.applyArchetype(group, archetype, nextColorHex, nextAccentHex);
    },

    applyCatalogDomain(domain, nextColorHex, nextAccentHex) {
      bodyPaintMat.color.set(nextColorHex);
      accentMat.color.set(nextAccentHex);
      if (domain === 'aircraft') {
        rig.applyArchetype('aviation', 'prop_plane', nextColorHex, nextAccentHex);
      } else if (domain === 'submarine') {
        rig.applyArchetype('marine', 'submersible', nextColorHex, nextAccentHex);
      } else if (domain === 'boat' || domain === 'water_surface') {
        rig.applyArchetype('marine', 'speedboat', nextColorHex, nextAccentHex);
      } else if (domain === 'industrial' || domain === 'industrial_heavy') {
        rig.applyArchetype('industrial_offroad', 'excavator', nextColorHex, nextAccentHex);
      } else if (domain === 'motorcycle') {
        rig.applyArchetype('two_wheeler', 'sport_motorcycle', nextColorHex, nextAccentHex);
      } else if (domain === 'rc_micro') {
        rig.applyArchetype('recreational', 'rc_micro', nextColorHex, nextAccentHex);
        chassisGroup.scale.set(0.45, 0.45, 0.45);
        wheels.forEach((w, idx) => {
          w.position.x = (idx % 2 === 0 ? 1 : -1) * 0.46;
        });
      } else {
        rig.applyArchetype('road_car', 'sports_car', nextColorHex, nextAccentHex);
      }
    },

    dispose() {
      interiorRig.dispose();
      attachments.dispose();
      plateTex?.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      bodyPaintMat.dispose();
      carbonMat.dispose();
      grilleMat.dispose();
      accentMat.dispose();
      glassMat.dispose();
      headlightMat.dispose();
      brakeLightMat.dispose();
      brakeGlow.dispose();
      dashDisplayMat.dispose();
      tireMat.dispose();
      rimMat.dispose();
      exhaustMat.dispose();
      beamGeo.dispose();
      beamMat.dispose();
    },
  };

  return rig;
}

/**
 * Builds a multi-part civilian traffic sedan/SUV/taxi/emergency/van unit with wheel rims and mirrors.
 * Sedan units reuse the cached car_concept.glb when available and fall back cleanly otherwise.
 */
export function createCivilianTrafficCar(
  colorHex: number,
  variant: 'sedan' | 'suv' | 'taxi' | 'emergency' | 'van' = 'sedan'
): THREE.Group {
  const car = createRoundedStage4CarMesh(colorHex, variant);
  if (variant === 'sedan' && typeof window !== 'undefined') {
    void attachCarConceptGlbToVehicle(car, colorHex);
  }
  return car;
}

/**
 * Attaches the cached car_concept.glb onto the player's SportsCarRig when present,
 * hiding the procedural body shell while keeping physics, lights, and contact shadow.
 */
export async function attachCarConceptGlbToSportsCar(
  rig: SportsCarRig,
  paintColorHex: number,
  isDisposed?: () => boolean
): Promise<boolean> {
  const glb = await tryLoadCarConceptGlb(paintColorHex);
  if (!glb || isDisposed?.()) return false;
  if (rig.root.userData.carConceptGlbRoot) return true;

  rig.chassisGroup.visible = false;
  for (const w of rig.wheels) w.visible = false;
  glb.name = 'glb_player_car_concept';
  rig.root.add(glb);
  rig.root.userData.carConceptGlbRoot = glb;
  return true;
}
