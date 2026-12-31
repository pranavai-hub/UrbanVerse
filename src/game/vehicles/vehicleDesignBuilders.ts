import * as THREE from 'three';
import {
  VehicleCategoryGroup,
  VehicleSilhouetteArchetype,
  sharedVehicleAssetCache,
} from './vehicleAssetRegistry';

export interface VehicleModularAttachments {
  // Road car details
  rearWingGroup: THREE.Group;
  muscleScoopMesh: THREE.Mesh;
  pickupBedGroup: THREE.Group;
  vanCargoBox: THREE.Group;
  deliveryCubeBox: THREE.Group;
  busBodyGroup: THREE.Group;
  taxiSignGroup: THREE.Group;
  emergencyLightbarGroup: THREE.Group;
  lightbarRedMat: THREE.MeshStandardMaterial;
  lightbarBlueMat: THREE.MeshStandardMaterial;
  lightbarAmberMat: THREE.MeshStandardMaterial;
  offRoadKitGroup: THREE.Group;
  convertibleRoofPivot: THREE.Group;
  // Two-wheeler details
  twoWheelerGroup: THREE.Group;
  bicycleCrankPivot: THREE.Group;
  kickstandPivot: THREE.Group;
  // Aviation details
  aircraftGroup: THREE.Group;
  aircraftPropeller: THREE.Group;
  aircraftMainRotor: THREE.Group;
  aircraftTailRotor: THREE.Group;
  aircraftLandingGearPivot: THREE.Group;
  aircraftFlapsPivot: THREE.Group;
  // Marine details
  watercraftGroup: THREE.Group;
  marinePropellerPivot: THREE.Group;
  marineRadarPivot: THREE.Group;
  marineRudderPivot: THREE.Group;
  submersibleGroup: THREE.Group;
  // Industrial details
  industrialGroup: THREE.Group;
  industrialBoomPivot: THREE.Group;
  industrialMixerDrum: THREE.Mesh;
  industrialStabilizers: THREE.Group;
  // Functional car body pivots & lights
  hoodPivot: THREE.Group;
  trunkPivot: THREE.Group;
  wiperLeftPivot: THREE.Group;
  wiperRightPivot: THREE.Group;
  leftIndicatorMat: THREE.MeshStandardMaterial;
  rightIndicatorMat: THREE.MeshStandardMaterial;
  reverseLightMat: THREE.MeshStandardMaterial;
  lod2ProxyMesh: THREE.Mesh;
  dispose: () => void;
}

/**
 * Generates or retrieves a shared PBR tire tread / brake rotor CanvasTexture.
 */
export function getSharedWheelTextures(): {
  tireBumpTex: THREE.Texture | null;
  grilleTex: THREE.Texture | null;
} {
  if (typeof document === 'undefined') {
    return { tireBumpTex: null, grilleTex: null };
  }
  const tireBumpTex = sharedVehicleAssetCache.getOrCreateTexture('veh_tire_tread_bump', () => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 64;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#202020';
      ctx.fillRect(0, 0, 128, 64);
      ctx.fillStyle = '#909090';
      for (let x = 0; x < 128; x += 12) {
        ctx.fillRect(x, 2, 6, 26);
        ctx.fillRect(x + 4, 34, 6, 26);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  });

  const grilleTex = sharedVehicleAssetCache.getOrCreateTexture('veh_grille_mesh', () => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 64;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#090d16';
      ctx.fillRect(0, 0, 128, 64);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      for (let x = -64; x < 192; x += 12) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 48, 64);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x + 48, 0);
        ctx.lineTo(x, 64);
        ctx.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  });

  return { tireBumpTex, grilleTex };
}

/**
 * Builds a realistic multi-part wheel assembly with profiled tire, alloy spokes,
 * hub cap, ventilated brake rotor, and painted brake caliper.
 */
export function buildDetailedWheelAssembly(params: {
  radius: number;
  width: number;
  tireMat: THREE.MeshStandardMaterial;
  rimMat: THREE.MeshStandardMaterial;
  caliperColorHex?: number;
  spokeCount?: number;
}): THREE.Group {
  const {
    radius,
    width,
    tireMat,
    rimMat,
    caliperColorHex = 0xe11d48,
    spokeCount = 6,
  } = params;

  const wheelGroup = new THREE.Group();
  const spinGroup = new THREE.Group();
  spinGroup.name = 'wheel_spin';

  const tireGeo = sharedVehicleAssetCache.getOrCreateGeometry(
    `tire_${radius.toFixed(2)}_${width.toFixed(2)}`,
    () => {
      const g = new THREE.CylinderGeometry(radius, radius, width, 20);
      g.rotateZ(Math.PI / 2);
      return g;
    }
  );
  const tire = new THREE.Mesh(tireGeo, tireMat);
  tire.castShadow = true;
  spinGroup.add(tire);

  const rimRadius = radius * 0.66;
  const barrelGeo = sharedVehicleAssetCache.getOrCreateGeometry(
    `rim_barrel_${rimRadius.toFixed(2)}_${width.toFixed(2)}`,
    () => {
      const g = new THREE.TorusGeometry(rimRadius * 0.92, radius * 0.06, 8, 20);
      g.rotateY(Math.PI / 2);
      return g;
    }
  );
  const barrelL = new THREE.Mesh(barrelGeo, rimMat);
  barrelL.position.x = width * 0.42;
  const barrelR = new THREE.Mesh(barrelGeo, rimMat);
  barrelR.position.x = -width * 0.42;
  spinGroup.add(barrelL, barrelR);

  // Alloy spokes visible from both sides
  const spokeGeo = sharedVehicleAssetCache.getOrCreateGeometry(
    `rim_spoke_${rimRadius.toFixed(2)}`,
    () => new THREE.BoxGeometry(0.032, rimRadius * 1.78, 0.042)
  );
  for (let i = 0; i < Math.floor(spokeCount / 2); i++) {
    const angle = (i * Math.PI) / Math.floor(spokeCount / 2);
    const spL = new THREE.Mesh(spokeGeo, rimMat);
    spL.position.x = width * 0.46;
    spL.rotation.x = angle;
    const spR = new THREE.Mesh(spokeGeo, rimMat);
    spR.position.x = -width * 0.46;
    spR.rotation.x = angle;
    spinGroup.add(spL, spR);
  }

  // Hub cap
  const hubGeo = sharedVehicleAssetCache.getOrCreateGeometry(
    `rim_hub_${radius.toFixed(2)}`,
    () => {
      const g = new THREE.CylinderGeometry(radius * 0.16, radius * 0.16, width + 0.04, 12);
      g.rotateZ(Math.PI / 2);
      return g;
    }
  );
  const hub = new THREE.Mesh(hubGeo, rimMat);
  spinGroup.add(hub);

  // Brake disc (rotates with wheel)
  const discMat = sharedVehicleAssetCache.getOrCreateMaterial('veh_brake_disc', () =>
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.28 })
  );
  const discGeo = sharedVehicleAssetCache.getOrCreateGeometry(
    `brake_disc_${radius.toFixed(2)}`,
    () => {
      const g = new THREE.CylinderGeometry(rimRadius * 0.72, rimRadius * 0.72, width * 0.14, 16);
      g.rotateZ(Math.PI / 2);
      return g;
    }
  );
  const disc = new THREE.Mesh(discGeo, discMat);
  spinGroup.add(disc);

  wheelGroup.add(spinGroup);

  // Stationary painted brake caliper
  const caliperMat = sharedVehicleAssetCache.getOrCreateMaterial(
    `veh_caliper_${caliperColorHex}`,
    () => new THREE.MeshStandardMaterial({ color: caliperColorHex, metalness: 0.45, roughness: 0.35 })
  );
  const caliper = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.28, rimRadius * 0.34, rimRadius * 0.26),
    caliperMat
  );
  caliper.position.set(0, rimRadius * 0.12, rimRadius * 0.46);
  wheelGroup.add(caliper);

  return wheelGroup;
}

/**
 * Builds modular category-specific 3D silhouette attachments, articulated mechanical pivots,
 * functional light indicators, wipers, and a simplified LOD2 proxy mesh.
 */
export function buildVehicleModularAttachments(params: {
  chassisGroup: THREE.Group;
  bodyPaintMat: THREE.MeshPhysicalMaterial;
  accentMat: THREE.MeshStandardMaterial;
  carbonMat: THREE.MeshStandardMaterial;
  glassMat: THREE.MeshPhysicalMaterial;
  tireMat: THREE.MeshStandardMaterial;
  dashDisplayMat: THREE.MeshStandardMaterial;
}): VehicleModularAttachments {
  const {
    chassisGroup,
    bodyPaintMat,
    accentMat,
    carbonMat,
    glassMat,
    tireMat,
    dashDisplayMat,
  } = params;

  const disposableMats: THREE.Material[] = [];

  const industrialMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.42,
    metalness: 0.5,
  });
  const hazardMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.65,
    metalness: 0.4,
  });
  const lightbarRedMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.1,
  });
  const lightbarBlueMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 1.1,
  });
  const lightbarAmberMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.9,
  });
  const leftIndicatorMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.08,
  });
  const rightIndicatorMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.08,
  });
  const reverseLightMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xe2e8f0,
    emissiveIntensity: 0.06,
  });
  const hullWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.25,
    metalness: 0.12,
  });
  const proxyMat = new THREE.MeshStandardMaterial({
    color: bodyPaintMat.color.getHex(),
    roughness: 0.45,
    metalness: 0.4,
  });

  disposableMats.push(
    industrialMat,
    hazardMat,
    lightbarRedMat,
    lightbarBlueMat,
    lightbarAmberMat,
    leftIndicatorMat,
    rightIndicatorMat,
    reverseLightMat,
    hullWhiteMat,
    proxyMat
  );

  // Rear GT wing spoiler
  const rearWingGroup = new THREE.Group();
  rearWingGroup.name = 'rear_wing_group';
  const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.055, 0.34), carbonMat);
  wingBlade.position.set(0, 0.72, -2.02);
  wingBlade.rotation.x = -0.12;
  const endplateL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.2, 0.42), accentMat);
  endplateL.position.set(0.97, 0.7, -2.02);
  const endplateR = endplateL.clone();
  endplateR.position.x = -0.97;
  const strutL = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.3, 0.22), carbonMat);
  strutL.position.set(0.56, 0.54, -1.98);
  const strutR = strutL.clone();
  strutR.position.x = -0.56;
  rearWingGroup.add(wingBlade, endplateL, endplateR, strutL, strutR);
  chassisGroup.add(rearWingGroup);

  // Muscle supercharger hood scoop
  const muscleScoopMesh = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.22, 0.78), carbonMat);
  muscleScoopMesh.position.set(0, 0.5, 1.25);
  muscleScoopMesh.visible = false;
  chassisGroup.add(muscleScoopMesh);

  // Pickup open bed & sport roll bar
  const pickupBedGroup = new THREE.Group();
  pickupBedGroup.visible = false;
  const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.12, 1.75), carbonMat);
  bedFloor.position.set(0, 0.36, -1.35);
  const bedWallL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.44, 1.75), bodyPaintMat);
  bedWallL.position.set(0.94, 0.56, -1.35);
  const bedWallR = bedWallL.clone();
  bedWallR.position.x = -0.94;
  const tailgate = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.44, 0.12), bodyPaintMat);
  tailgate.position.set(0, 0.56, -2.18);
  const rollBar = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.46, 0.08), carbonMat);
  rollBar.position.set(0, 0.78, -0.62);
  pickupBedGroup.add(bedFloor, bedWallL, bedWallR, tailgate, rollBar);
  chassisGroup.add(pickupBedGroup);

  // Van cargo enclosure with side molding
  const vanCargoBox = new THREE.Group();
  vanCargoBox.visible = false;
  const vanShell = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.96, 2.8), bodyPaintMat);
  vanShell.position.set(0, 0.8, -0.78);
  const vanRoofCap = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.1, 2.7), accentMat);
  vanRoofCap.position.set(0, 1.32, -0.78);
  vanCargoBox.add(vanShell, vanRoofCap);
  chassisGroup.add(vanCargoBox);

  // Box / Delivery / Freight truck enclosure with rear roll door ribs
  const deliveryCubeBox = new THREE.Group();
  deliveryCubeBox.visible = false;
  const boxShell = new THREE.Mesh(new THREE.BoxGeometry(2.22, 1.48, 3.28), hullWhiteMat);
  boxShell.position.set(0, 1.06, -0.92);
  const boxStripe = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.18, 3.3), accentMat);
  boxStripe.position.set(0, 1.12, -0.92);
  deliveryCubeBox.add(boxShell, boxStripe);
  chassisGroup.add(deliveryCubeBox);

  // Transit bus coach body (supports double-decker / school / city styling)
  const busBodyGroup = new THREE.Group();
  busBodyGroup.visible = false;
  const busCoach = new THREE.Mesh(new THREE.BoxGeometry(2.26, 1.52, 5.55), bodyPaintMat);
  busCoach.position.set(0, 1.04, -0.1);
  const busWindows = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.62, 4.9), glassMat);
  busWindows.position.set(0, 1.18, -0.1);
  const busHeader = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.22, 0.1), dashDisplayMat);
  busHeader.position.set(0, 1.62, 2.66);
  const busAcUnit = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.18, 1.8), hullWhiteMat);
  busAcUnit.position.set(0, 1.86, -0.5);
  busBodyGroup.add(busCoach, busWindows, busHeader, busAcUnit);
  chassisGroup.add(busBodyGroup);

  // Taxi roof beacon
  const taxiSignGroup = new THREE.Group();
  taxiSignGroup.visible = false;
  const taxiSignMesh = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.2, 0.24), lightbarAmberMat);
  taxiSignMesh.position.set(0, 0.92, -0.1);
  taxiSignGroup.add(taxiSignMesh);
  chassisGroup.add(taxiSignGroup);

  // Emergency vehicle lightbar & push bumper
  const emergencyLightbarGroup = new THREE.Group();
  emergencyLightbarGroup.visible = false;
  const barLeft = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.13, 0.22), lightbarRedMat);
  barLeft.position.set(0.32, 0.89, -0.12);
  const barCenter = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.22), lightbarAmberMat);
  barCenter.position.set(0, 0.89, -0.12);
  const barRight = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.13, 0.22), lightbarBlueMat);
  barRight.position.set(-0.32, 0.89, -0.12);
  const bullbar = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.44, 0.14), carbonMat);
  bullbar.position.set(0, 0.24, 2.3);
  emergencyLightbarGroup.add(barLeft, barCenter, barRight, bullbar);
  chassisGroup.add(emergencyLightbarGroup);

  // Off-road expedition roof rack, snorkel & spare tire
  const offRoadKitGroup = new THREE.Group();
  offRoadKitGroup.visible = false;
  const roofRack = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.12, 1.58), carbonMat);
  roofRack.position.set(0, 0.89, -0.25);
  const snorkel = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.72, 8), carbonMat);
  snorkel.position.set(0.92, 0.68, 0.72);
  const spareWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.25, 16), tireMat);
  spareWheel.position.set(0, 0.5, -2.34);
  spareWheel.rotation.x = Math.PI / 2;
  offRoadKitGroup.add(roofRack, snorkel, spareWheel);
  chassisGroup.add(offRoadKitGroup);

  // Convertible folding roof pivot
  const convertibleRoofPivot = new THREE.Group();
  convertibleRoofPivot.name = 'convertible_roof_pivot';
  convertibleRoofPivot.position.set(0, 0.64, -0.95);
  convertibleRoofPivot.visible = false;
  const softTop = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.07, 1.28), carbonMat);
  softTop.position.set(0, 0.12, 0.62);
  convertibleRoofPivot.add(softTop);
  chassisGroup.add(convertibleRoofPivot);

  // Two-wheeler frame, USD forks, exhaust, pedals/crank & kickstand
  const twoWheelerGroup = new THREE.Group();
  twoWheelerGroup.name = 'two_wheeler_frame';
  twoWheelerGroup.visible = false;
  const fuelTank = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.26, 0.78), bodyPaintMat);
  fuelTank.position.set(0, 0.42, 0.28);
  const seatSaddle = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.66), hazardMat);
  seatSaddle.position.set(0, 0.34, -0.34);
  const forkL = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, 0.78, 8), accentMat);
  forkL.position.set(0.11, 0.28, 0.85);
  forkL.rotation.x = 0.32;
  const forkR = forkL.clone();
  forkR.position.x = -0.11;
  const exhaustPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.036, 0.92, 10), hazardMat);
  exhaustPipe.position.set(-0.2, 0.1, -0.45);
  exhaustPipe.rotation.x = Math.PI / 2 - 0.15;
  const bicycleCrankPivot = new THREE.Group();
  bicycleCrankPivot.position.set(0, 0.02, -0.05);
  const crankArmL = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.18, 0.035), carbonMat);
  crankArmL.position.set(0.14, 0.06, 0);
  const crankArmR = crankArmL.clone();
  crankArmR.position.set(-0.14, -0.06, 0);
  bicycleCrankPivot.add(crankArmL, crankArmR);
  const kickstandPivot = new THREE.Group();
  kickstandPivot.position.set(0.12, -0.02, -0.12);
  const standLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.36, 6), carbonMat);
  standLeg.position.y = -0.18;
  kickstandPivot.add(standLeg);
  twoWheelerGroup.add(fuelTank, seatSaddle, forkL, forkR, exhaustPipe, bicycleCrankPivot, kickstandPivot);
  chassisGroup.add(twoWheelerGroup);

  // Aircraft wings, control surfaces, rotors, propeller & retractable landing gear
  const aircraftGroup = new THREE.Group();
  aircraftGroup.visible = false;
  const wingSpanMesh = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.14, 1.48), bodyPaintMat);
  wingSpanMesh.position.set(0, 0.62, 0.32);
  const aircraftFlapsPivot = new THREE.Group();
  aircraftFlapsPivot.position.set(0, 0.58, -0.36);
  const flapStrip = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.05, 0.28), accentMat);
  flapStrip.position.z = -0.12;
  aircraftFlapsPivot.add(flapStrip);
  const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.65, 1.05), accentMat);
  tailFin.position.set(0, 1.25, -2.12);
  const tailPlane = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.1, 0.68), bodyPaintMat);
  tailPlane.position.set(0, 0.72, -2.12);
  const aircraftPropeller = new THREE.Group();
  aircraftPropeller.position.set(0, 0.32, 2.42);
  aircraftPropeller.add(
    new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.12, 0.06), carbonMat),
    new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.95, 0.06), carbonMat)
  );
  const aircraftMainRotor = new THREE.Group();
  aircraftMainRotor.position.set(0, 1.38, -0.1);
  aircraftMainRotor.add(
    new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.04, 0.22), carbonMat),
    new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 7.2), carbonMat)
  );
  const aircraftTailRotor = new THREE.Group();
  aircraftTailRotor.position.set(0.16, 1.25, -2.52);
  aircraftTailRotor.add(
    new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.15, 0.1), carbonMat),
    new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.1, 1.15), carbonMat)
  );
  const aircraftLandingGearPivot = new THREE.Group();
  aircraftLandingGearPivot.position.set(0, -0.08, 0.8);
  const gearStrutL = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.45, 8), carbonMat);
  gearStrutL.position.set(1.1, -0.22, 0);
  const gearStrutR = gearStrutL.clone();
  gearStrutR.position.x = -1.1;
  aircraftLandingGearPivot.add(gearStrutL, gearStrutR);
  aircraftGroup.add(
    wingSpanMesh,
    aircraftFlapsPivot,
    tailFin,
    tailPlane,
    aircraftPropeller,
    aircraftMainRotor,
    aircraftTailRotor,
    aircraftLandingGearPivot
  );
  chassisGroup.add(aircraftGroup);

  // Watercraft hull bow, bridge superstructure, railings, radar mast, propeller & rudder
  const watercraftGroup = new THREE.Group();
  watercraftGroup.visible = false;
  const bowCone = new THREE.Mesh(new THREE.ConeGeometry(1.22, 2.5, 4), bodyPaintMat);
  bowCone.rotation.x = Math.PI / 2;
  bowCone.rotation.y = Math.PI / 4;
  bowCone.position.set(0, 0.18, 2.9);
  const bridgeCabin = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.72, 1.35), hullWhiteMat);
  bridgeCabin.position.set(0, 0.98, -0.25);
  const railL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 3.6), hullWhiteMat);
  railL.position.set(0.95, 0.62, 0.2);
  const railR = railL.clone();
  railR.position.x = -0.95;
  const marineRadarPivot = new THREE.Group();
  marineRadarPivot.position.set(0, 1.56, -0.25);
  const radarBar = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.08, 0.16), accentMat);
  marineRadarPivot.add(radarBar);
  const marinePropellerPivot = new THREE.Group();
  marinePropellerPivot.position.set(0, -0.08, -2.5);
  marinePropellerPivot.add(
    new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.04), accentMat),
    new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.04), accentMat)
  );
  const marineRudderPivot = new THREE.Group();
  marineRudderPivot.position.set(0, -0.08, -2.62);
  const rudderBlade = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.36, 0.28), carbonMat);
  marineRudderPivot.add(rudderBlade);
  const outboardL = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.56, 0.36), carbonMat);
  outboardL.position.set(0.48, 0.18, -2.4);
  const outboardR = outboardL.clone();
  outboardR.position.x = -0.48;
  watercraftGroup.add(
    bowCone,
    bridgeCabin,
    railL,
    railR,
    marineRadarPivot,
    marinePropellerPivot,
    marineRudderPivot,
    outboardL,
    outboardR
  );
  chassisGroup.add(watercraftGroup);

  // Submersible add-on group (conning tower, dive planes, viewport dome)
  const submersibleGroup = new THREE.Group();
  submersibleGroup.visible = false;
  const domeViewport = new THREE.Mesh(new THREE.SphereGeometry(0.68, 16, 12), glassMat);
  domeViewport.position.set(0, 0.28, 2.25);
  const sailTower = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.9, 1.35), industrialMat);
  sailTower.position.set(0, 1.05, 0.1);
  const divePlanes = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 0.35), carbonMat);
  divePlanes.position.set(0, 0.95, 0.2);
  submersibleGroup.add(domeViewport, sailTower, divePlanes);
  chassisGroup.add(submersibleGroup);

  // Industrial heavy machinery (turret house, articulated boom/bucket, mixer drum, stabilizers)
  const industrialGroup = new THREE.Group();
  industrialGroup.visible = false;
  const turretHouse = new THREE.Mesh(new THREE.BoxGeometry(2.18, 1.18, 2.7), industrialMat);
  turretHouse.position.set(0, 0.94, -0.45);
  const warningBeacon = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.18, 10), lightbarAmberMat);
  warningBeacon.position.set(0, 1.62, -0.2);
  const industrialBoomPivot = new THREE.Group();
  industrialBoomPivot.position.set(0, 1.15, 0.85);
  const boomArm = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 3.25), industrialMat);
  boomArm.position.set(0, 0.65, 1.35);
  boomArm.rotation.x = -0.35;
  const dipperBucket = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.72, 0.88), hazardMat);
  dipperBucket.position.set(0, 0.95, 2.95);
  industrialBoomPivot.add(boomArm, dipperBucket);
  const industrialMixerDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.85, 2.4, 14), hullWhiteMat);
  industrialMixerDrum.rotation.x = Math.PI / 2 - 0.18;
  industrialMixerDrum.position.set(0, 1.28, -0.95);
  industrialMixerDrum.visible = false;
  const industrialStabilizers = new THREE.Group();
  const outriggerL = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.16, 0.22), hazardMat);
  outriggerL.position.set(1.32, 0.08, 0.35);
  const outriggerR = outriggerL.clone();
  outriggerR.position.x = -1.32;
  industrialStabilizers.add(outriggerL, outriggerR);
  industrialGroup.add(turretHouse, warningBeacon, industrialBoomPivot, industrialMixerDrum, industrialStabilizers);
  chassisGroup.add(industrialGroup);

  // Functional Hood & Trunk pivots + Windshield Wipers + Side Mirrors + Turn Indicators + Reverse Lights
  const hoodPivot = new THREE.Group();
  hoodPivot.name = 'hood_pivot';
  hoodPivot.position.set(0, 0.42, 0.76);
  chassisGroup.add(hoodPivot);

  const trunkPivot = new THREE.Group();
  trunkPivot.name = 'trunk_pivot';
  trunkPivot.position.set(0, 0.42, -1.32);
  chassisGroup.add(trunkPivot);

  const mirrorGeo = new THREE.BoxGeometry(0.2, 0.1, 0.14);
  const stalkGeo = new THREE.BoxGeometry(0.14, 0.035, 0.06);
  const mirrorL = new THREE.Mesh(mirrorGeo, bodyPaintMat);
  mirrorL.position.set(0.98, 0.45, 0.56);
  const mirrorStalkL = new THREE.Mesh(stalkGeo, carbonMat);
  mirrorStalkL.position.set(0.88, 0.43, 0.56);
  const mirrorR = mirrorL.clone();
  mirrorR.position.x = -0.98;
  const mirrorStalkR = mirrorStalkL.clone();
  mirrorStalkR.position.x = -0.88;
  chassisGroup.add(mirrorL, mirrorStalkL, mirrorR, mirrorStalkR);

  const wiperGeo = new THREE.BoxGeometry(0.52, 0.018, 0.022);
  const wiperLeftPivot = new THREE.Group();
  wiperLeftPivot.position.set(0.45, 0.42, 0.88);
  const wiperL = new THREE.Mesh(wiperGeo, carbonMat);
  wiperL.position.x = -0.24;
  wiperLeftPivot.add(wiperL);
  const wiperRightPivot = new THREE.Group();
  wiperRightPivot.position.set(-0.1, 0.42, 0.88);
  const wiperR = new THREE.Mesh(wiperGeo, carbonMat);
  wiperR.position.x = -0.24;
  wiperRightPivot.add(wiperR);
  chassisGroup.add(wiperLeftPivot, wiperRightPivot);

  const indGeo = new THREE.BoxGeometry(0.14, 0.08, 0.09);
  const indFL = new THREE.Mesh(indGeo, leftIndicatorMat);
  indFL.position.set(0.92, 0.24, 2.21);
  const indRL = new THREE.Mesh(indGeo, leftIndicatorMat);
  indRL.position.set(0.92, 0.26, -2.22);
  const indFR = new THREE.Mesh(indGeo, rightIndicatorMat);
  indFR.position.set(-0.92, 0.24, 2.21);
  const indRR = new THREE.Mesh(indGeo, rightIndicatorMat);
  indRR.position.set(-0.92, 0.26, -2.22);
  chassisGroup.add(indFL, indRL, indFR, indRR);

  const revGeo = new THREE.BoxGeometry(0.24, 0.06, 0.08);
  const revL = new THREE.Mesh(revGeo, reverseLightMat);
  revL.position.set(0.62, 0.18, -2.22);
  const revR = revL.clone();
  revR.position.x = -0.62;
  chassisGroup.add(revL, revR);

  // Simplified LOD2 distant silhouette proxy (hidden when close)
  const lod2ProxyMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.04, 1.15, 4.45),
    proxyMat
  );
  lod2ProxyMesh.position.set(0, 0.58, 0);
  lod2ProxyMesh.visible = false;
  lod2ProxyMesh.name = 'lod2_proxy_silhouette';
  chassisGroup.add(lod2ProxyMesh);

  const dispose = () => {
    for (const m of disposableMats) m.dispose();
  };

  return {
    rearWingGroup,
    muscleScoopMesh,
    pickupBedGroup,
    vanCargoBox,
    deliveryCubeBox,
    busBodyGroup,
    taxiSignGroup,
    emergencyLightbarGroup,
    lightbarRedMat,
    lightbarBlueMat,
    lightbarAmberMat,
    offRoadKitGroup,
    convertibleRoofPivot,
    twoWheelerGroup,
    bicycleCrankPivot,
    kickstandPivot,
    aircraftGroup,
    aircraftPropeller,
    aircraftMainRotor,
    aircraftTailRotor,
    aircraftLandingGearPivot,
    aircraftFlapsPivot,
    watercraftGroup,
    marinePropellerPivot,
    marineRadarPivot,
    marineRudderPivot,
    submersibleGroup,
    industrialGroup,
    industrialBoomPivot,
    industrialMixerDrum,
    industrialStabilizers,
    hoodPivot,
    trunkPivot,
    wiperLeftPivot,
    wiperRightPivot,
    leftIndicatorMat,
    rightIndicatorMat,
    reverseLightMat,
    lod2ProxyMesh,
    dispose,
  };
}

/**
 * Configures attachment visibility for any Phase 61 silhouette archetype & category group.
 */
export function applyArchetypeAttachments(
  att: VehicleModularAttachments,
  group: VehicleCategoryGroup,
  archetype: VehicleSilhouetteArchetype
): void {
  att.rearWingGroup.visible = false;
  att.muscleScoopMesh.visible = false;
  att.pickupBedGroup.visible = false;
  att.vanCargoBox.visible = false;
  att.deliveryCubeBox.visible = false;
  att.busBodyGroup.visible = false;
  att.taxiSignGroup.visible = false;
  att.emergencyLightbarGroup.visible = false;
  att.offRoadKitGroup.visible = false;
  att.convertibleRoofPivot.visible = false;
  att.twoWheelerGroup.visible = false;
  att.aircraftGroup.visible = false;
  att.aircraftMainRotor.visible = false;
  att.aircraftTailRotor.visible = false;
  att.aircraftPropeller.visible = false;
  att.watercraftGroup.visible = false;
  att.submersibleGroup.visible = false;
  att.industrialGroup.visible = false;
  att.industrialMixerDrum.visible = false;

  if (archetype === 'supercar' || archetype === 'hypercar' || archetype === 'sports_car' || archetype === 'formula_racer' || archetype === 'rally_car') {
    att.rearWingGroup.visible = true;
  } else if (archetype === 'muscle_car') {
    att.muscleScoopMesh.visible = true;
  } else if (archetype === 'pickup') {
    att.pickupBedGroup.visible = true;
  } else if (archetype === 'van_cargo' || archetype === 'van_passenger') {
    att.vanCargoBox.visible = true;
  } else if (archetype === 'box_truck' || archetype === 'garbage_truck') {
    att.deliveryCubeBox.visible = true;
  } else if (archetype === 'city_bus' || archetype === 'double_decker_bus' || archetype === 'school_bus' || archetype === 'luxury_coach' || archetype === 'minibus') {
    att.busBodyGroup.visible = true;
  } else if (archetype === 'taxi') {
    att.taxiSignGroup.visible = true;
  } else if (group === 'emergency' || archetype === 'police_car' || archetype === 'police_suv' || archetype === 'ambulance' || archetype === 'fire_engine') {
    att.emergencyLightbarGroup.visible = true;
  } else if (archetype === 'offroad_4x4') {
    att.offRoadKitGroup.visible = true;
  } else if (archetype === 'convertible') {
    att.convertibleRoofPivot.visible = true;
  }

  if (group === 'two_wheeler') {
    att.twoWheelerGroup.visible = true;
  }
  if (group === 'aviation') {
    att.aircraftGroup.visible = true;
    const isHeli = archetype === 'helicopter' || archetype === 'helicopter_rescue';
    att.aircraftMainRotor.visible = isHeli;
    att.aircraftTailRotor.visible = isHeli;
    att.aircraftPropeller.visible = !isHeli;
  }
  if (group === 'marine') {
    att.watercraftGroup.visible = archetype !== 'submersible';
    att.submersibleGroup.visible = archetype === 'submersible';
  }
  if (archetype === 'excavator' || archetype === 'bulldozer' || archetype === 'wheel_loader' || archetype === 'mobile_crane' || archetype === 'forklift' || archetype === 'telehandler' || archetype === 'mixer_truck' || archetype === 'concrete_pump' || archetype === 'dump_truck') {
    att.industrialGroup.visible = true;
    att.industrialMixerDrum.visible = archetype === 'mixer_truck';
  }
}
