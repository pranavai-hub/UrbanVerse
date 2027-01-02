import * as THREE from 'three';
import { VICE_BAY_BUILDINGS } from './cities/worldData';
import {
  GENERATED_CITY_BUILDINGS,
  OUTER_CITY_AVENUES,
  TOTAL_WORLD_BUILDINGS_COUNT,
} from './cityBuildingGenerator';
import { SeasonEnvironmentParams } from '../weather/WeatherManager';
import { VICE_BAY_BUS_STOPS } from './viceBayInteractions';
import { VICE_BAY_ROAD_SIGNS } from './viceBayDistricts';
import {
  FacadeStyleId,
  VICE_BAY_EXTERIOR_SIGNAGE_SPECS,
  createBuildingSignageMesh,
  createProceduralFacadeTextures,
} from './buildingFacadeMaterialSystem';
import {
  createRoadCrackDecalMaps,
  generateRoadCrackPlacements,
  getAsphaltPbrMaps,
  getBarkPbrMaps,
  getPaverPbrMaps,
  getPlasterNormalMap,
} from './surfaceNormalMaps';
import {
  buildBroadleafCardClusterGeometry,
  buildConiferBoughCardCrownGeometry,
  buildPalmFrondCrownGeometry,
  createAlphaCutoutDepthMaterial,
  createAlphaToCoverageLeafMaterial,
  getFoliageLeafCardTexture,
} from './foliageLeafCards';
import {
  computeTrafficSignalGlowState,
  createShopGlowStripAndPool,
  createSignalGlowHaloMesh,
} from './emissiveGlowSystem';
import { buildStage2RoadDetails } from './roadDetailSystem';

export interface TrafficSignalHead {
  group: THREE.Group;
  redMat: THREE.MeshStandardMaterial;
  amberMat: THREE.MeshStandardMaterial;
  greenMat: THREE.MeshStandardMaterial;
  redGlowMat?: THREE.MeshBasicMaterial;
  amberGlowMat?: THREE.MeshBasicMaterial;
  greenGlowMat?: THREE.MeshBasicMaterial;
  redHalos?: THREE.Mesh[];
  amberHalos?: THREE.Mesh[];
  greenHalos?: THREE.Mesh[];
  axis: 'NS' | 'EW';
}

export interface ViceBaySceneHandles {
  waterMesh: THREE.Mesh;
  waterMaterial: THREE.MeshStandardMaterial;
  shorelineFoamMesh: THREE.Mesh;
  beaconGroup: THREE.Group;
  trafficSignals: TrafficSignalHead[];
  streetLightBulbs: THREE.MeshStandardMaterial;
  streetLampPositions: Array<{ x: number; y: number; z: number }>;
  windowMaterials: THREE.MeshStandardMaterial[];
  emissiveSignMaterials: THREE.MeshStandardMaterial[];
  ferrisEmissiveMaterials: THREE.MeshStandardMaterial[];
  buoyBeaconMaterial: THREE.MeshStandardMaterial;
  roadMaterial: THREE.MeshStandardMaterial;
  canopyMaterial: THREE.MeshStandardMaterial;
  urbanCanopyMaterial?: THREE.MeshStandardMaterial;
  pineCanopyMaterial: THREE.MeshStandardMaterial;
  parkLawnMaterial: THREE.MeshStandardMaterial;
  highlandGroundMaterial: THREE.MeshStandardMaterial;
  physicalBodyMeshes: Map<string, THREE.Object3D>;
  hingeDoorMeshes: Map<string, THREE.Object3D>;
  totalCityBuildingsCount: number;
}

/**
 * Generates a crisp procedural asphalt road PBR map set with aggregate, cracks, lane lines and shoulder markings.
 */
function createAsphaltTexture(maxAnisotropy: number) {
  return getAsphaltPbrMaps(maxAnisotropy);
}

/**
 * Generates realistic Phase 43 PBR architectural facade maps (albedo + roughness + normal +
 * window-only warm night emissive) with floor spandrels, recessed frames, mullions, sills & weathering.
 */
function createRealisticFacadeMaps(
  baseColor: string,
  trimColor: string,
  litColor: string,
  style: FacadeStyleId,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 2
) {
  const maps = createProceduralFacadeTextures({
    baseHex: baseColor,
    trimHex: trimColor,
    windowLitHex: litColor,
    style,
    weathering: style === 'modern_glass' ? 'new' : 'maintained',
    lod: 'high',
    maxAnisotropy,
  });
  for (const tex of [maps.albedoMap, maps.roughnessMap, maps.normalMap, maps.emissiveMap]) {
    if (tex) tex.repeat.set(repeatX, repeatY);
  }
  return maps;
}

/**
 * Applies seasonal colors (Spring, Summer, Autumn, Winter) to Vice Bay foliage, lawns, highlands & ocean water.
 */
export function applySeasonalEnvironment(
  handles: ViceBaySceneHandles,
  seasonParams: SeasonEnvironmentParams
) {
  handles.canopyMaterial.color.setHex(seasonParams.foliageHex);
  handles.urbanCanopyMaterial?.color.setHex(seasonParams.foliageHex);
  handles.pineCanopyMaterial.color.setHex(seasonParams.pineFoliageHex);
  handles.parkLawnMaterial.color.setHex(seasonParams.parkGrassHex);
  handles.highlandGroundMaterial.color.setHex(seasonParams.highlandGroundHex);
  const mat = handles.waterMaterial as THREE.MeshStandardMaterial & {
    uniforms?: Record<string, { value: unknown }>;
  };
  if (mat.color && !mat.userData?.isUnifiedLagoonWaterShader) {
    mat.color.setHex(seasonParams.waterHex);
  }
}

/**
 * Animates multi-layered ocean water wave motion and calm lagoon shoreline surge.
 * Compatible with MeshStandardMaterial fallback and MeshPhysicalMaterial lagoon water shader.
 */
export function updateOceanWaves(
  waterMesh: THREE.Mesh,
  shorelineFoamMesh: THREE.Mesh,
  elapsed: number,
  waveHeightScale = 1.0
) {
  const mat = waterMesh.material as THREE.ShaderMaterial | THREE.MeshStandardMaterial;
  const isShader = Boolean(
    (mat as THREE.ShaderMaterial).isShaderMaterial || mat.userData?.isUnifiedLagoonWaterShader
  );
  waterMesh.position.y = isShader
    ? -0.38
    : -0.4 + Math.sin(elapsed * 1.5) * 0.05 * waveHeightScale;
  shorelineFoamMesh.position.x = 64.2 + Math.sin(elapsed * 1.35) * 0.25 * waveHeightScale;
  const foamMat = shorelineFoamMesh.material as THREE.MeshBasicMaterial;
  foamMat.opacity = Math.min(0.32, 0.18 + Math.sin(elapsed * 1.35) * 0.06);
}

/**
 * PHASE 11 — Constructs the completely redeveloped Vice Bay Metropolitan City:
 * - 18 interconnected districts across downtown, waterfront, harbour, civic, tech, residential & industrial quarters
 * - Multi-tier boulevards, crosswalks, bike lanes, sidewalks, coastal avenue & harbour freight docks
 * - 18 enterable multi-room buildings (12 upgraded core + 6 new civic/tech/harbour/theater/bistro/boutique)
 * - 5,500+ district-typed instanced metropolitan buildings (podiums, setbacks, pitched roofs, HVAC units, crowns & spires)
 * - Multi-intersection 3-phase traffic signals, road signs, 28 streetlamps, street furniture & canopy foliage
 */
export function buildViceBayDistrict(
  scene: THREE.Scene,
  maxAnisotropy: number
): ViceBaySceneHandles {
  const worldGroup = new THREE.Group();
  worldGroup.name = 'vice_bay_district';
  scene.add(worldGroup);

  // 1. Vice Bay Urban Concrete/Asphalt Ground Apron covering Core + South Civic/Harbour/Entertainment Extensions
  const baseGroundGeo = new THREE.PlaneGeometry(224, 360);
  baseGroundGeo.rotateX(-Math.PI / 2);
  const baseGroundMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.88,
    metalness: 0.05,
  });
  const baseGround = new THREE.Mesh(baseGroundGeo, baseGroundMat);
  baseGround.position.set(-55, -0.02, 22);
  baseGround.receiveShadow = true;
  worldGroup.add(baseGround);

  // Northwest Emerald Ridge & Sunridge Terraces framed with sculpted stone retaining curbs
  const highlandGroundMaterial = new THREE.MeshStandardMaterial({
    color: 0x365314,
    roughness: 0.9,
    metalness: 0.04,
  });
  const plasterNormalMap = getPlasterNormalMap(maxAnisotropy);
  const retainingWallMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.82,
    metalness: 0.1,
    ...(plasterNormalMap
      ? { normalMap: plasterNormalMap, normalScale: new THREE.Vector2(0.95, 0.95) }
      : {}),
  });

  const highlandPlateau = new THREE.Mesh(
    new THREE.BoxGeometry(76, 1.4, 150),
    highlandGroundMaterial
  );
  highlandPlateau.position.set(-98, 0.68, -65);
  highlandPlateau.receiveShadow = true;
  worldGroup.add(highlandPlateau);

  const highlandRetainingEast = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 1.44, 150.5),
    retainingWallMat
  );
  highlandRetainingEast.position.set(-60.4, 0.7, -65);
  worldGroup.add(highlandRetainingEast);

  const highlandUpperRidge = new THREE.Mesh(
    new THREE.BoxGeometry(42, 3.2, 125),
    highlandGroundMaterial
  );
  highlandUpperRidge.position.set(-116, 2.2, -68);
  highlandUpperRidge.receiveShadow = true;
  worldGroup.add(highlandUpperRidge);

  const sunridgeTerrace = new THREE.Mesh(
    new THREE.BoxGeometry(74, 0.9, 105),
    highlandGroundMaterial
  );
  sunridgeTerrace.position.set(-97, 0.42, 65);
  sunridgeTerrace.receiveShadow = true;
  worldGroup.add(sunridgeTerrace);

  const sunridgeRetainingEast = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 0.94, 105.5),
    retainingWallMat
  );
  sunridgeRetainingEast.position.set(-60.4, 0.45, 65);
  worldGroup.add(sunridgeRetainingEast);

  // Northpoint Mirror Lake (X = -98, Z = -92)
  const mirrorLakeGeo = new THREE.CircleGeometry(14, 28);
  mirrorLakeGeo.rotateX(-Math.PI / 2);
  const mirrorLakeMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.16,
    metalness: 0.32,
  });
  const mirrorLake = new THREE.Mesh(mirrorLakeGeo, mirrorLakeMat);
  mirrorLake.position.set(-98, 1.42, -92);
  worldGroup.add(mirrorLake);

  // 2. Interconnected Vice Bay Roadways, Cycle Paths, Cracked Asphalt Normal Maps & Crosswalks
  const asphaltMaps = createAsphaltTexture(maxAnisotropy);
  const roadMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: asphaltMaps.albedoMap,
    normalMap: asphaltMaps.normalMap,
    normalScale: new THREE.Vector2(0.48, 0.48),
    roughnessMap: asphaltMaps.roughnessMap ?? null,
    roughness: 0.72,
    metalness: 0.12,
  });

  // Main North-South Ocean Drive Avenue (X = 0, Z = -145 to +175)
  const mainRoadGeo = new THREE.PlaneGeometry(16, 325);
  mainRoadGeo.rotateX(-Math.PI / 2);
  const mainRoad = new THREE.Mesh(mainRoadGeo, roadMaterial);
  mainRoad.position.set(0, 0.01, 14);
  mainRoad.receiveShadow = true;
  worldGroup.add(mainRoad);

  // West Coastal Route 1 Arterial Highway (X = -60, Z = -115 to +175)
  const westHighwayGeo = new THREE.PlaneGeometry(13, 292);
  westHighwayGeo.rotateX(-Math.PI / 2);
  const westHighway = new THREE.Mesh(westHighwayGeo, roadMaterial);
  westHighway.position.set(-60, 0.012, 30);
  westHighway.receiveShadow = true;
  worldGroup.add(westHighway);

  // East-West Cross Boulevards across all 18 Vice Bay Districts
  const crossZPositions = [-105, -80, -40, 0, 40, 80, 120, 152];
  const crossTex = asphaltMaps.albedoMap ? asphaltMaps.albedoMap.clone() : null;
  const crossNormalTex = asphaltMaps.normalMap ? asphaltMaps.normalMap.clone() : null;
  const crossRoughTex = asphaltMaps.roughnessMap ? asphaltMaps.roughnessMap.clone() : null;
  if (crossTex) {
    crossTex.repeat.set(1, 10);
    crossTex.needsUpdate = true;
  }
  if (crossNormalTex) {
    crossNormalTex.repeat.set(1, 10);
    crossNormalTex.needsUpdate = true;
  }
  if (crossRoughTex) {
    crossRoughTex.repeat.set(1, 10);
    crossRoughTex.needsUpdate = true;
  }
  const crossRoadMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: crossTex,
    normalMap: crossNormalTex,
    normalScale: new THREE.Vector2(0.48, 0.48),
    roughnessMap: crossRoughTex,
    roughness: 0.72,
    metalness: 0.12,
  });

  for (const cz of crossZPositions) {
    const crossGeo = new THREE.PlaneGeometry(14, 152);
    crossGeo.rotateX(-Math.PI / 2);
    crossGeo.rotateY(Math.PI / 2);
    const crossMesh = new THREE.Mesh(crossGeo, crossRoadMat);
    crossMesh.position.set(-24, 0.015, cz);
    crossMesh.receiveShadow = true;
    worldGroup.add(crossMesh);
  }

  // Clean line-free asphalt intersection caps so cross-street shoulder/center lines stop cleanly at crosswalks
  const interNormalTex = asphaltMaps.normalMap ? asphaltMaps.normalMap.clone() : null;
  if (interNormalTex) {
    interNormalTex.repeat.set(1, 1);
    interNormalTex.needsUpdate = true;
  }
  const intersectionMat = new THREE.MeshStandardMaterial({
    color: 0x2a2f38,
    normalMap: interNormalTex,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.72,
    metalness: 0.12,
  });
  const oceanInterGeo = new THREE.PlaneGeometry(15.9, 14.2);
  oceanInterGeo.rotateX(-Math.PI / 2);
  const westInterGeo = new THREE.PlaneGeometry(13.1, 14.2);
  westInterGeo.rotateX(-Math.PI / 2);
  for (const cz of crossZPositions) {
    const oceanCap = new THREE.Mesh(oceanInterGeo, intersectionMat);
    oceanCap.position.set(0, 0.017, cz);
    oceanCap.receiveShadow = true;
    const westCap = new THREE.Mesh(westInterGeo, intersectionMat);
    westCap.position.set(-60, 0.017, cz);
    westCap.receiveShadow = true;
    worldGroup.add(oceanCap, westCap);
  }

  // Instanced branching asphalt crack decals across Ocean Drive, West Highway & Cross Boulevards
  const crackDecalMaps = createRoadCrackDecalMaps(maxAnisotropy);
  const crackPlacements = generateRoadCrackPlacements(2026);
  const crackGeo = new THREE.PlaneGeometry(1, 1);
  crackGeo.rotateX(-Math.PI / 2);
  const crackMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: crackDecalMaps.albedoMap,
    normalMap: crackDecalMaps.normalMap,
    normalScale: new THREE.Vector2(1.8, 1.8),
    roughness: 0.42,
    metalness: 0.08,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const crackInst = new THREE.InstancedMesh(crackGeo, crackMat, crackPlacements.length);
  crackInst.name = 'vice_bay_road_cracks';
  crackInst.receiveShadow = true;
  const crackDummy = new THREE.Object3D();
  crackPlacements.forEach((p, idx) => {
    crackDummy.position.set(p.x, 0.022, p.z);
    crackDummy.rotation.set(0, p.rotY, 0);
    crackDummy.scale.set(p.width, 1, p.length);
    crackDummy.updateMatrix();
    crackInst.setMatrixAt(idx, crackDummy.matrix);
  });
  crackInst.instanceMatrix.needsUpdate = true;
  crackInst.computeBoundingSphere();
  worldGroup.add(crackInst);

  // Beachfront Coastal Promenade Avenue (X = 40.5, width 6.2m -> clean separation from Railway at X = 46.5)
  const coastalAveGeo = new THREE.PlaneGeometry(6.2, 245);
  coastalAveGeo.rotateX(-Math.PI / 2);
  const coastalAve = new THREE.Mesh(coastalAveGeo, roadMaterial);
  coastalAve.position.set(40.5, 0.014, 38);
  coastalAve.receiveShadow = true;
  worldGroup.add(coastalAve);

  // Dedicated Emerald Green Coastal Cycle Lane along Ocean Drive East Curb & Waterfront
  const bikeLaneMat = new THREE.MeshStandardMaterial({
    color: 0x059669,
    roughness: 0.78,
    metalness: 0.05,
  });
  const bikeLaneGeo = new THREE.PlaneGeometry(1.45, 250);
  bikeLaneGeo.rotateX(-Math.PI / 2);
  const oceanBikeLane = new THREE.Mesh(bikeLaneGeo, bikeLaneMat);
  oceanBikeLane.position.set(8.8, 0.02, 26);
  const coastalBikeLane = new THREE.Mesh(bikeLaneGeo, bikeLaneMat);
  coastalBikeLane.position.set(36.8, 0.02, 36);
  worldGroup.add(oceanBikeLane, coastalBikeLane);

  // Timberline Rock Tunnel Portal at West Highway & Northpoint Pass (X = -60, Z = -48)
  const tunnelRockMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.85,
    metalness: 0.15,
  });
  const tunnelGroup = new THREE.Group();
  tunnelGroup.position.set(-60, 0, -48);
  const tLeftWall = new THREE.Mesh(new THREE.BoxGeometry(2.2, 7.5, 14), tunnelRockMat);
  tLeftWall.position.set(-7.5, 3.75, 0);
  const tRightWall = new THREE.Mesh(new THREE.BoxGeometry(2.2, 7.5, 14), tunnelRockMat);
  tRightWall.position.set(7.5, 3.75, 0);
  const tRoof = new THREE.Mesh(new THREE.BoxGeometry(17.2, 2.0, 14), tunnelRockMat);
  tRoof.position.set(0, 8.2, 0);
  tunnelGroup.add(tLeftWall, tRightWall, tRoof);
  worldGroup.add(tunnelGroup);

  // White Zebra Crosswalk Stripes across ALL Vice Bay Signalized Intersections
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.78,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const stripeGeo = new THREE.PlaneGeometry(0.7, 2.8);
  stripeGeo.rotateX(-Math.PI / 2);
  const ewStripeGeo = new THREE.PlaneGeometry(2.8, 0.7);
  ewStripeGeo.rotateX(-Math.PI / 2);
  for (const iz of [-80, -40, 0, 40, 80, 120]) {
    for (let sx = -6; sx <= 6; sx += 1.6) {
      const nStripe = new THREE.Mesh(stripeGeo, stripeMat);
      nStripe.position.set(sx, 0.025, iz - 8.8);
      const sStripe = new THREE.Mesh(stripeGeo, stripeMat);
      sStripe.position.set(sx, 0.025, iz + 8.8);
      worldGroup.add(nStripe, sStripe);
    }
    for (let sz = iz - 5.2; sz <= iz + 5.2; sz += 1.6) {
      const wStripe = new THREE.Mesh(ewStripeGeo, stripeMat);
      wStripe.position.set(-9.5, 0.025, sz);
      const eStripe = new THREE.Mesh(ewStripeGeo, stripeMat);
      eStripe.position.set(9.5, 0.025, sz);
      worldGroup.add(wStripe, eStripe);
    }
  }

  // Stage 2 Instanced Road Details: dashed lane lines, stop lines, turn arrows, manholes, storm drains & repair patches
  buildStage2RoadDetails(worldGroup, maxAnisotropy);

  // Street Furniture Materials
  const benchMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 });
  const shelterFrameMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.8,
    roughness: 0.25,
  });
  const bollardMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.35 });
  const hydrantMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.3 });
  const planterSoilMat = new THREE.MeshStandardMaterial({ color: 0x3f2e21, roughness: 0.92 });
  const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.8 });

  // Ocean Drive & Civic Street Benches
  for (const [bx, bz, rotY] of [
    [11.2, -28, 0],
    [11.2, -14, 0],
    [11.2, 16, 0],
    [11.2, 28, 0],
    [-11.2, 102, Math.PI],
    [-11.2, 134, Math.PI],
    [11.2, 134, 0],
  ] as [number, number, number][]) {
    const bench = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.1, 2.2), benchMat);
    seat.position.y = 0.48;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.45, 2.2), benchMat);
    back.position.set(0.25, 0.72, 0);
    bench.add(seat, back);
    bench.position.set(bx, 0.14, bz);
    bench.rotation.y = rotY;
    worldGroup.add(bench);
  }

  // Instanced Curbside Planters & Fire Hydrants along Vice Bay Avenues
  const hydrantPos: [number, number][] = [
    [-11.2, -52], [11.2, -22], [-11.2, 8], [11.2, 54], [-11.2, 96], [11.2, 128], [-51.5, -22], [-51.5, 54],
  ];
  const hydBodyGeo = new THREE.CylinderGeometry(0.14, 0.18, 0.72, 8);
  hydBodyGeo.translate(0, 0.5, 0);
  const hydInst = new THREE.InstancedMesh(hydBodyGeo, hydrantMat, hydrantPos.length);
  const propDummy = new THREE.Object3D();
  hydrantPos.forEach(([hx, hz], i) => {
    propDummy.position.set(hx, 0, hz);
    propDummy.rotation.set(0, 0, 0);
    propDummy.scale.set(1, 1, 1);
    propDummy.updateMatrix();
    hydInst.setMatrixAt(i, propDummy.matrix);
  });
  hydInst.instanceMatrix.needsUpdate = true;
  hydInst.computeBoundingSphere();
  worldGroup.add(hydInst);

  const planterPos: [number, number][] = [
    [-12.2, -16], [-12.2, -6], [12.2, -12], [-12.2, 98], [-12.2, 110], [12.2, 130], [-12.2, 132], [35.5, 16],
  ];
  const planterBoxGeo = new THREE.BoxGeometry(1.4, 0.55, 2.2);
  const planterBushGeo = new THREE.BoxGeometry(1.1, 0.65, 1.9);
  const planterInst = new THREE.InstancedMesh(planterBoxGeo, retainingWallMat, planterPos.length);
  const planterBushInst = new THREE.InstancedMesh(planterBushGeo, hedgeMat, planterPos.length);
  planterPos.forEach(([px, pz], i) => {
    propDummy.position.set(px, 0.42, pz);
    propDummy.rotation.set(0, 0, 0);
    propDummy.scale.set(1, 1, 1);
    propDummy.updateMatrix();
    planterInst.setMatrixAt(i, propDummy.matrix);
    propDummy.position.set(px, 0.88, pz);
    propDummy.updateMatrix();
    planterBushInst.setMatrixAt(i, propDummy.matrix);
  });
  planterInst.instanceMatrix.needsUpdate = true;
  planterBushInst.instanceMatrix.needsUpdate = true;
  planterInst.computeBoundingSphere();
  planterBushInst.computeBoundingSphere();
  worldGroup.add(planterInst, planterBushInst);

  // 8 Boardable Vice Bay Coastal & District Transit Bus Shelters
  const busShelterGlassMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.36,
    roughness: 0.12,
  });
  const busBeaconMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.25,
    roughness: 0.35,
  });
  for (const stop of VICE_BAY_BUS_STOPS) {
    const shelter = new THREE.Group();
    shelter.position.set(stop.pos.x, 0.14, stop.pos.z);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.14, 4.2), shelterFrameMat);
    roof.position.y = 2.6;
    const backPanel = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.4, 4.0), busShelterGlassMat);
    backPanel.position.set(stop.pos.x < 0 ? -0.8 : 0.8, 1.3, 0);
    const signPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.8, 8), shelterFrameMat);
    signPost.position.set(0, 1.4, 2.2);
    const signBox = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.14), busBeaconMat);
    signBox.position.set(0, 2.65, 2.2);
    const stopBench = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 2.6), benchMat);
    stopBench.position.set(stop.pos.x < 0 ? -0.35 : 0.35, 0.5, 0);
    shelter.add(roof, backPanel, signPost, signBox, stopBench);
    worldGroup.add(shelter);
  }

  // Curbed Sidewalks & Pavements across ALL Core + South Civic/Harbour/Entertainment City Blocks
  const paverMaps = getPaverPbrMaps(maxAnisotropy);
  const sidewalkMat = new THREE.MeshStandardMaterial({
    color: paverMaps.albedoMap ? 0xdbe2ea : 0x64748b,
    map: paverMaps.albedoMap,
    normalMap: paverMaps.normalMap,
    normalScale: new THREE.Vector2(1.25, 1.25),
    roughness: 0.85,
    metalness: 0.05,
  });

  const blockWalkCoords: [number, number, number, number][] = [
    [-35, -20.5, 52, 25], // NW Block pavement (Aethelgard & Veridian)
    [25, -20.5, 30, 25], // NE Showroom Plaza pavement
    [-35, 20.5, 52, 25], // SW Hotel & Galleria pavement
    [25, 20.5, 30, 25], // SE Bayview Park perimeter walk
    [-35, -61, 52, 26], // Far North West (College & General Hospital)
    [25, -61, 30, 26], // Far North East (Police Precinct)
    [-35, 61, 52, 26], // Far South West (Central Bank & Fire Station #1)
    [25, 61, 30, 26], // Far South East (Solstice Restaurant & Marina Club)
    [25, 85, 30, 20], // Underground Parking & Garage Service Block
    [-34, 104, 48, 24], // Phase 11 Government & Tech Innovation Block (City Hall + Aether Tech)
    [25, 106, 28, 20], // Phase 11 Harbour Customs & Logistics Terminal Block
    [-34, 136, 48, 24], // Phase 11 Starlight Theater & Ocean Drive Tailor Boutique Block
    [25, 135, 28, 22], // Phase 11 Oceanfront Bistro & Bakery Plaza Block
  ];

  for (const [bx, bz, bw, bd] of blockWalkCoords) {
    const swGeo = new THREE.BoxGeometry(bw, 0.14, bd);
    const sw = new THREE.Mesh(swGeo, sidewalkMat);
    sw.position.set(bx, 0.07, bz);
    sw.receiveShadow = true;
    worldGroup.add(sw);
  }

  // Bayview Botanical Park Green Lawn, Reflection Pond, Playground & Interactive Benches (SE Block: X = 13..39, Z = 10..31)
  const parkLawnGeo = new THREE.BoxGeometry(26, 0.18, 21);
  const parkLawnMaterial = new THREE.MeshStandardMaterial({
    color: 0x15803d,
    roughness: 0.85,
  });
  const parkLawn = new THREE.Mesh(parkLawnGeo, parkLawnMaterial);
  parkLawn.position.set(26, 0.09, 20.5);
  parkLawn.receiveShadow = true;
  worldGroup.add(parkLawn);

  // Botanical Park Mirror Pond
  const pondGeo = new THREE.CircleGeometry(4.2, 24);
  pondGeo.rotateX(-Math.PI / 2);
  const pondMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    roughness: 0.15,
    metalness: 0.28,
  });
  const pondMesh = new THREE.Mesh(pondGeo, pondMat);
  pondMesh.position.set(27, 0.19, 20.5);
  worldGroup.add(pondMesh);

  // Park Interactive Benches & Playground Structures
  for (const [pbx, pbz, rotY] of [
    [27, 14.5, 0],
    [27, 27.5, Math.PI],
  ] as [number, number, number][]) {
    const pBench = new THREE.Group();
    pBench.position.set(pbx, 0.18, pbz);
    pBench.rotation.y = rotY;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.65), benchMat);
    seat.position.y = 0.48;
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.45, 0.12), benchMat);
    back.position.set(0, 0.72, -0.26);
    pBench.add(seat, back);
    worldGroup.add(pBench);
  }

  const playgroundFrameMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4, metalness: 0.4 });
  const playgroundSlideMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.25, metalness: 0.5 });
  const playgroundGroup = new THREE.Group();
  playgroundGroup.position.set(34.5, 0.18, 25.5);
  const swingBar = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.16, 0.16), playgroundFrameMat);
  swingBar.position.y = 2.6;
  const swingLegL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.7, 8), playgroundFrameMat);
  swingLegL.position.set(-1.7, 1.35, 0);
  const swingLegR = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.7, 8), playgroundFrameMat);
  swingLegR.position.set(1.7, 1.35, 0);
  const swingSeat1 = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.38), benchMat);
  swingSeat1.position.set(-0.65, 0.75, 0);
  const swingSeat2 = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.38), benchMat);
  swingSeat2.position.set(0.65, 0.75, 0);
  const slidePlatform = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.6, 1.4), playgroundFrameMat);
  slidePlatform.position.set(-4.2, 0.8, 0);
  const slideChute = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.12, 2.8), playgroundSlideMat);
  slideChute.position.set(-4.2, 0.9, 1.8);
  slideChute.rotation.x = 0.55;
  playgroundGroup.add(swingBar, swingLegL, swingLegR, swingSeat1, swingSeat2, slidePlatform, slideChute);
  worldGroup.add(playgroundGroup);

  // 3. Vice Bay Sandy Beach, Waterfront Seawall, Harbour Freight Quay, Ocean Water & Wooden Marina Pier
  const beachGeo = new THREE.PlaneGeometry(36, 1040);
  beachGeo.rotateX(-Math.PI / 2);
  beachGeo.rotateZ(-0.02);
  const beachMat = new THREE.MeshStandardMaterial({
    color: 0xd8be8c,
    roughness: 0.92,
    metalness: 0.02,
  });
  const beachMesh = new THREE.Mesh(beachGeo, beachMat);
  beachMesh.position.set(56, -0.1, -30);
  beachMesh.receiveShadow = true;
  worldGroup.add(beachMesh);

  // Animated Deep Blue-Green Ocean Water Plane (subdivided for smooth Gerstner vertex waves)
  const waterGeo = new THREE.PlaneGeometry(240, 1080, 48, 72);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMaterial = new THREE.MeshStandardMaterial({
    color: 0x0c5e6c,
    roughness: 0.14,
    metalness: 0.38,
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMaterial);
  waterMesh.position.set(178, -0.4, -30);
  waterMesh.receiveShadow = true;
  worldGroup.add(waterMesh);

  // Subtle calm lagoon shoreline foam ribbon
  const foamGeo = new THREE.PlaneGeometry(1.4, 1040);
  foamGeo.rotateX(-Math.PI / 2);
  const foamMat = new THREE.MeshBasicMaterial({
    color: 0xd9f2f0,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  const shorelineFoamMesh = new THREE.Mesh(foamGeo, foamMat);
  shorelineFoamMesh.position.set(64.2, -0.365, -30);
  worldGroup.add(shorelineFoamMesh);

  // South Harbour District Freight Quay, Seawall, Containers & Gantry Crane (X = 48..76, Z = 96..136)
  const harbourQuayGroup = new THREE.Group();
  harbourQuayGroup.name = 'vice_bay_south_harbour_quay';
  const quayDeck = new THREE.Mesh(new THREE.BoxGeometry(28, 1.35, 38), retainingWallMat);
  quayDeck.position.set(62, 0.25, 114);
  quayDeck.receiveShadow = true;
  harbourQuayGroup.add(quayDeck);

  const craneGoldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.42, metalness: 0.52 });
  const cLeg1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 14, 0.95), craneGoldMat);
  cLeg1.position.set(68, 7.6, 104);
  const cLeg2 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 14, 0.95), craneGoldMat);
  cLeg2.position.set(68, 7.6, 114);
  const cBoom = new THREE.Mesh(new THREE.BoxGeometry(20, 1.15, 1.5), craneGoldMat);
  cBoom.position.set(70, 14.8, 109);
  harbourQuayGroup.add(cLeg1, cLeg2, cBoom);

  const cargoColors = [0x0284c7, 0xdc2626, 0x059669, 0xd97706];
  const cargoBoxGeo = new THREE.BoxGeometry(5.8, 2.5, 2.5);
  for (let i = 0; i < 6; i++) {
    const cont = new THREE.Mesh(
      cargoBoxGeo,
      new THREE.MeshStandardMaterial({ color: cargoColors[i % cargoColors.length], roughness: 0.62, metalness: 0.25 })
    );
    cont.position.set(54 + (i % 2) * 7.2, 2.18 + Math.floor(i / 2) * 2.55, 122);
    harbourQuayGroup.add(cont);
  }
  for (let bz = 98; bz <= 130; bz += 8) {
    const mBollard = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.75, 10), bollardMat);
    mBollard.position.set(75, 1.25, bz);
    harbourQuayGroup.add(mBollard);
  }
  worldGroup.add(harbourQuayGroup);

  // Wooden Marina Pier, Harbour Inlet Canal & Pier Approach Arch Bridge (X: 52 to 92, Z: -6 to +6)
  const pierGroup = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x78350f,
    roughness: 0.76,
  });
  const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(42, 0.26, 11), woodMat);
  pierDeck.position.set(72, 0.35, 0);
  pierDeck.receiveShadow = true;
  pierGroup.add(pierDeck);

  const bridgeSteelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.75, roughness: 0.28 });
  for (const rz of [-5.2, 5.2]) {
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(16, 0.14, 0.18), bridgeSteelMat);
    railTop.position.set(59, 1.38, rz);
    pierGroup.add(railTop);
    for (let rx = 52; rx <= 66; rx += 3.5) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.1, 8), bridgeSteelMat);
      post.position.set(rx, 0.85, rz);
      pierGroup.add(post);
    }
  }

  // Marina Pier Outfitter Shop Kiosk at X = 62, Z = 0
  const kioskCounter = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 1.15, 3.4),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 })
  );
  kioskCounter.position.set(62, 1.0, -2.5);
  const kioskCanopy = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.2, 3.8),
    new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      roughness: 0.38,
      metalness: 0.15,
    })
  );
  kioskCanopy.position.set(62, 2.6, -2.5);
  pierGroup.add(kioskCounter, kioskCanopy);

  const pilingGeo = new THREE.CylinderGeometry(0.28, 0.28, 2.2, 10);
  for (let px = 55; px <= 90; px += 7) {
    for (const pz of [-4.8, 4.8]) {
      const piling = new THREE.Mesh(pilingGeo, woodMat);
      piling.position.set(px, -0.3, pz);
      pierGroup.add(piling);
    }
  }

  // Moored Vice Bay Marina Yachts along Harbour Pier
  const yachtHullMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.22, metalness: 0.2 });
  const yachtTrimMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.25, metalness: 0.5 });
  const yachtGlassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.12, metalness: 0.85 });
  for (const [yx, yz, yRot] of [
    [76, -9.5, Math.PI / 2],
    [84, 9.5, -Math.PI / 2],
  ] as [number, number, number][]) {
    const yacht = new THREE.Group();
    yacht.position.set(yx, -0.05, yz);
    yacht.rotation.y = yRot;
    const hull = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.1, 9.2), yachtHullMat);
    hull.position.y = 0.4;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.26, 0.22, 9.25), yachtTrimMat);
    stripe.position.y = 0.65;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.25, 4.4), yachtHullMat);
    cabin.position.set(0, 1.5, -0.5);
    const bridgeGlass = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.55, 2.2), yachtGlassMat);
    bridgeGlass.position.set(0, 1.75, 0.9);
    yacht.add(hull, stripe, cabin, bridgeGlass);
    worldGroup.add(yacht);
  }
  worldGroup.add(pierGroup);

  // 4. Construct All 18 Enterable Vice Bay Landmarks (Upgraded 12 Core + 6 New District Buildings) & Regional Monuments
  const windowMaterials: THREE.MeshStandardMaterial[] = [];
  const emissiveSignMaterials: THREE.MeshStandardMaterial[] = [busBeaconMat];
  const ferrisEmissiveMaterials: THREE.MeshStandardMaterial[] = [];
  const hingeDoorMeshes = new Map<string, THREE.Object3D>();
  const palette: Array<{
    base: string;
    trim: string;
    lit: string;
    style: FacadeStyleId;
  }> = [
    { base: '#ece6db', trim: '#c7b89f', lit: '#f6ddb0', style: 'contemporary_commercial' },
    { base: '#b8bfc6', trim: '#707882', lit: '#f2d8a7', style: 'modern_glass' },
    { base: '#cfc1a8', trim: '#9e927f', lit: '#f7e0b5', style: 'decorative_architectural' },
    { base: '#58616b', trim: '#9ba4ad', lit: '#efd5a3', style: 'mixed_material' },
  ];

  // Shared PBR interior materials
  const interiorCeilingLightMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfef08a,
    emissiveIntensity: 0.85,
  });
  const glassDoorMat = new THREE.MeshStandardMaterial({
    color: 0x4b6e85,
    transparent: true,
    opacity: 0.52,
    roughness: 0.22,
    metalness: 0.28,
  });
  const elevatorShaftMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.28,
    roughness: 0.1,
    metalness: 0.7,
  });
  const deskWoodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.52, metalness: 0.15 });
  const deskWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.28, metalness: 0.15 });
  const limestoneMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.62, metalness: 0.08 });
  const monitorScreenMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.75,
  });
  const metalDarkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.32, metalness: 0.75 });
  const redCrossMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xff1f2a,
    emissiveIntensity: 1.65,
    roughness: 0.35,
    toneMapped: false,
  });
  emissiveSignMaterials.push(redCrossMat);
  const goldAccentMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.22,
    metalness: 0.85,
  });
  const marqueeMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0xb048ff,
    emissiveIntensity: 1.55,
    roughness: 0.25,
    toneMapped: false,
  });
  emissiveSignMaterials.push(marqueeMat);

  const getInteriorTheme = (id: string) => {
    switch (id) {
      case 'bldg_vice_hospital':
        return { wall: 0xe2e8f0, floor: 0xcbd5e1, accent: 0xef4444 };
      case 'bldg_vice_fire_station':
        return { wall: 0x8f473a, floor: 0x475569, accent: 0xc25b38, style: 'brick_masonry' as FacadeStyleId };
      case 'bldg_vice_parking_garage':
        return { wall: 0xb4bac0, floor: 0x475569, accent: 0xc49a45, style: 'concrete_modern' as FacadeStyleId };
      case 'bldg_coral_mall':
        return { wall: 0xe6dfd2, floor: 0x6b533b, accent: 0xc48b47, style: 'contemporary_commercial' as FacadeStyleId };
      case 'bldg_veridian_residences':
        return { wall: 0xd8d1c2, floor: 0x5c646d, accent: 0x5b7c68, style: 'mixed_material' as FacadeStyleId };
      case 'bldg_palm_hotel':
        return { wall: 0xebe4d6, floor: 0x6b4d38, accent: 0xc2934b, style: 'decorative_architectural' as FacadeStyleId };
      case 'bldg_marina_condos':
        return { wall: 0xcfd6dc, floor: 0x475a70, accent: 0x4f7394, style: 'modern_glass' as FacadeStyleId };
      case 'bldg_harbour_exchange':
        return { wall: 0xd9d2c4, floor: 0x524c44, accent: 0xb39562, style: 'natural_stone' as FacadeStyleId };
      case 'bldg_solstice_club':
        return { wall: 0xc7b69e, floor: 0x594538, accent: 0xb36b52, style: 'decorative_architectural' as FacadeStyleId };
      case 'bldg_horizon_media':
        return { wall: 0xbcc3ca, floor: 0x3b444f, accent: 0x4e7991, style: 'modern_glass' as FacadeStyleId };
      case 'bldg_vb_city_hall':
        return { wall: 0xe5e2da, floor: 0x646e78, accent: 0x4d6b8a, style: 'natural_stone' as FacadeStyleId };
      case 'bldg_vb_tech_hub':
        return { wall: 0xb8c0c8, floor: 0x3d4652, accent: 0x478782, style: 'modern_glass' as FacadeStyleId };
      case 'bldg_vb_harbour_customs':
        return { wall: 0xc2bcb0, floor: 0x4b5560, accent: 0x517491, style: 'concrete_modern' as FacadeStyleId };
      case 'bldg_vb_starlight_theater':
        return { wall: 0xd5c5b0, floor: 0x593d3b, accent: 0xa66353, style: 'decorative_architectural' as FacadeStyleId };
      case 'bldg_vb_seaside_bistro':
        return { wall: 0xd9c7ad, floor: 0x6b4c35, accent: 0xb87544, style: 'traditional_residential' as FacadeStyleId };
      case 'bldg_vb_luxury_boutique':
        return { wall: 0xe3ddd2, floor: 0x4f4c48, accent: 0xb89658, style: 'decorative_architectural' as FacadeStyleId };
      case 'bldg_sunridge_amphitheatre':
        return { wall: 0xd9cdb8, floor: 0x695443, accent: 0xb3744b, style: 'natural_stone' as FacadeStyleId };
      default:
        return { wall: 0xdad5ca, floor: 0x4d555e, accent: 0x55748f, style: 'contemporary_commercial' as FacadeStyleId };
    }
  };

  const groundShellFacadeCache = new Map<string, THREE.MeshStandardMaterial>();
  const getGroundShellMaterial = (wallHex: number, style: FacadeStyleId): THREE.MeshStandardMaterial => {
    const key = `${wallHex}|${style}`;
    const cached = groundShellFacadeCache.get(key);
    if (cached) return cached;
    const hexStr = `#${wallHex.toString(16).padStart(6, '0')}`;
    const maps = createRealisticFacadeMaps(hexStr, '#a89f91', '#f5dca8', style, maxAnisotropy, 2, 1);
    const mat = new THREE.MeshStandardMaterial({
      color: maps.albedoMap ? 0xffffff : wallHex,
      map: maps.albedoMap,
      roughnessMap: maps.roughnessMap,
      normalMap: maps.normalMap,
      normalScale: new THREE.Vector2(0.48, 0.48),
      emissive: new THREE.Color(0xffe6b3),
      emissiveMap: maps.emissiveMap,
      emissiveIntensity: 0.0,
      roughness: 0.82,
      metalness: style === 'modern_glass' ? 0.16 : 0.05,
    });
    windowMaterials.push(mat);
    groundShellFacadeCache.set(key, mat);
    return mat;
  };

  const pilasterStoneMat = new THREE.MeshStandardMaterial({
    color: 0xc2b9aa,
    roughness: 0.84,
    metalness: 0.04,
    ...(plasterNormalMap
      ? { normalMap: plasterNormalMap, normalScale: new THREE.Vector2(0.9, 0.9) }
      : {}),
  });

  VICE_BAY_BUILDINGS.forEach((b, idx) => {
    const w = b.maxX - b.minX;
    const d = b.maxZ - b.minZ;
    const cx = (b.minX + b.maxX) / 2;
    const cz = (b.minZ + b.maxZ) / 2;

    if (b.enterable) {
      const interiorGroup = new THREE.Group();
      const activeDoor = b.walkInDoor ?? {
        x: b.interiorDoor?.x ?? cx,
        z: b.interiorDoor?.z ?? cz,
        radius: b.interiorDoor?.radius ?? 3.4,
        side: b.interiorDoorSide ?? 'west',
      };
      const doorSide = activeDoor.side;
      const isMultiFloor = (b.floors ?? 1) >= 2;
      const shellH = Math.min(b.height, isMultiFloor ? 8.8 : Math.min(b.height, 8.2));
      const theme = getInteriorTheme(b.id);
      const wallStyle: FacadeStyleId =
        'style' in theme && theme.style ? theme.style : 'contemporary_commercial';

      const wallMat = getGroundShellMaterial(theme.wall, wallStyle);
      const floorMat = new THREE.MeshStandardMaterial({
        color: theme.floor,
        roughness: 0.56,
        metalness: 0.08,
      });
      const neonSignMat = new THREE.MeshStandardMaterial({
        color: theme.accent,
        emissive: theme.accent,
        emissiveIntensity: 1.48,
        roughness: 0.28,
        toneMapped: false,
      });
      emissiveSignMaterials.push(neonSignMat);

      // Phase 42 Structural Corner Pilasters for visual depth on ground-floor podiums
      const pilasterGeo = new THREE.BoxGeometry(0.68, shellH + 0.25, 0.68);
      for (const [px, pz] of [
        [b.minX, b.minZ],
        [b.maxX, b.minZ],
        [b.minX, b.maxZ],
        [b.maxX, b.maxZ],
      ]) {
        const pilaster = new THREE.Mesh(pilasterGeo, pilasterStoneMat);
        pilaster.position.set(px, (shellH + 0.25) * 0.5, pz);
        interiorGroup.add(pilaster);
      }

      // Polished Interior Ground Floor Slab
      const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.18, d), floorMat);
      floorMesh.position.set(cx, 0.1, cz);
      floorMesh.receiveShadow = true;
      interiorGroup.add(floorMesh);

      // Warm Interior Ceiling Light Strips
      for (const lzOff of [-d * 0.22, d * 0.22]) {
        const lightBar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.55, 0.12, 0.5), interiorCeilingLightMat);
        lightBar.position.set(cx, shellH - 0.35, cz + lzOff);
        interiorGroup.add(lightBar);
      }

      // Perimeter Interior/Exterior Shell Walls with Real Open Walk-In Portal + Architectural Canopy
      const doorGap = 6.8;
      if (doorSide === 'south' || doorSide === 'north') {
        const wWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, shellH, d), wallMat);
        wWall.position.set(b.minX, shellH / 2, cz);
        const eWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, shellH, d), wallMat);
        eWall.position.set(b.maxX, shellH / 2, cz);
        const backZ = doorSide === 'south' ? b.minZ : b.maxZ;
        const doorZ = doorSide === 'south' ? b.maxZ : b.minZ;
        const backWall = new THREE.Mesh(new THREE.BoxGeometry(w, shellH, 0.6), wallMat);
        backWall.position.set(cx, shellH / 2, backZ);

        const panelW = Math.max(2, (w - doorGap) / 2);
        const fLeft = new THREE.Mesh(new THREE.BoxGeometry(panelW, shellH, 0.6), wallMat);
        fLeft.position.set(b.minX + panelW / 2, shellH / 2, doorZ);
        const fRight = new THREE.Mesh(new THREE.BoxGeometry(panelW, shellH, 0.6), wallMat);
        fRight.position.set(b.maxX - panelW / 2, shellH / 2, doorZ);
        const lintel = new THREE.Mesh(new THREE.BoxGeometry(doorGap + 0.4, Math.max(1.8, shellH - 4.2), 0.6), wallMat);
        lintel.position.set(activeDoor.x, 4.2 + (shellH - 4.2) / 2, doorZ);
        const archBar = new THREE.Mesh(new THREE.BoxGeometry(doorGap + 0.2, 0.36, 0.85), neonSignMat);
        archBar.position.set(activeDoor.x, 4.3, doorZ + (doorSide === 'south' ? 0.12 : -0.12));

        // Architectural Entrance Awning Canopy
        const awning = new THREE.Mesh(new THREE.BoxGeometry(doorGap + 1.2, 0.24, 2.2), metalDarkMat);
        awning.position.set(activeDoor.x, 3.9, doorZ + (doorSide === 'south' ? 1.15 : -1.15));

        const pivotGroup = new THREE.Group();
        pivotGroup.position.set(activeDoor.x - 1.05, 0, doorZ);
        const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.2, 0.14), glassDoorMat);
        doorLeaf.position.set(1.05, 1.65, 0);
        pivotGroup.add(doorLeaf);
        worldGroup.add(pivotGroup);
        hingeDoorMeshes.set(`door_${b.id}`, pivotGroup);

        const shopGlow = createShopGlowStripAndPool({
          width: doorGap + 0.4,
          colorHex: theme.accent,
          outwardNormalX: 0,
          outwardNormalZ: doorSide === 'south' ? 1 : -1,
          doorX: activeDoor.x,
          doorZ,
          signY: 4.3,
          spillDepth: 5.2,
        });
        interiorGroup.add(wWall, eWall, backWall, fLeft, fRight, lintel, archBar, awning, shopGlow.group);
      } else {
        const doorOnEast = doorSide === 'east';
        const nWall = new THREE.Mesh(new THREE.BoxGeometry(w, shellH, 0.6), wallMat);
        nWall.position.set(cx, shellH / 2, b.minZ);
        const sWall = new THREE.Mesh(new THREE.BoxGeometry(w, shellH, 0.6), wallMat);
        sWall.position.set(cx, shellH / 2, b.maxZ);

        const doorX = doorOnEast ? b.maxX : b.minX;
        const backX = doorOnEast ? b.minX : b.maxX;
        const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, shellH, d), wallMat);
        backWall.position.set(backX, shellH / 2, cz);

        const sidePanelLen = Math.max(2, (d - doorGap) / 2);
        const frontLeft = new THREE.Mesh(new THREE.BoxGeometry(0.6, shellH, sidePanelLen), wallMat);
        frontLeft.position.set(doorX, shellH / 2, b.minZ + sidePanelLen / 2);
        const frontRight = new THREE.Mesh(new THREE.BoxGeometry(0.6, shellH, sidePanelLen), wallMat);
        frontRight.position.set(doorX, shellH / 2, b.maxZ - sidePanelLen / 2);
        const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.6, Math.max(1.8, shellH - 4.2), doorGap + 0.4), wallMat);
        lintel.position.set(doorX, 4.2 + (shellH - 4.2) / 2, activeDoor.z);
        const archBar = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.36, doorGap + 0.2), neonSignMat);
        archBar.position.set(doorX + (doorOnEast ? 0.12 : -0.12), 4.3, activeDoor.z);

        // Architectural Entrance Awning Canopy + Sidewalk Pilasters
        const awning = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.24, doorGap + 1.2), metalDarkMat);
        awning.position.set(doorX + (doorOnEast ? 1.15 : -1.15), 3.9, activeDoor.z);

        const pivotGroup = new THREE.Group();
        pivotGroup.position.set(doorX, 0, activeDoor.z - 1.05);
        const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.2, 2.1), glassDoorMat);
        doorLeaf.position.set(0, 1.65, 1.05);
        pivotGroup.add(doorLeaf);
        worldGroup.add(pivotGroup);
        hingeDoorMeshes.set(`door_${b.id}`, pivotGroup);
        if (b.id === 'bldg_sunridge_amphitheatre') {
          hingeDoorMeshes.set('int_sr_door_amphitheatre', pivotGroup);
        }

        const shopGlow = createShopGlowStripAndPool({
          width: doorGap + 0.4,
          colorHex: theme.accent,
          outwardNormalX: doorOnEast ? 1 : -1,
          outwardNormalZ: 0,
          doorX,
          doorZ: activeDoor.z,
          signY: 4.3,
          spillDepth: 5.2,
        });
        interiorGroup.add(nWall, sWall, backWall, frontLeft, frontRight, lintel, archBar, awning, shopGlow.group);
      }

      // Cornice Trim Ledge on Ground Atrium Roof
      const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.7, 0.45, d + 0.7), metalDarkMat);
      roofSlab.position.set(cx, shellH, cz);
      interiorGroup.add(roofSlab);

      // Multi-Floor Mezzanine Platform, Glass Elevator Shaft & Interior Staircase
      if (isMultiFloor) {
        const mezFloor = new THREE.Mesh(new THREE.BoxGeometry(w * 0.52, 0.24, d - 1.4), floorMat);
        const mezOffsetX = doorSide === 'east' ? -w * 0.22 : doorSide === 'west' ? w * 0.22 : 0;
        const mezOffsetZ = doorSide === 'south' ? -d * 0.2 : 0;
        mezFloor.position.set(cx + mezOffsetX, 4.05, cz + mezOffsetZ);
        interiorGroup.add(mezFloor);

        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.0, d - 2.0), elevatorShaftMat);
        rail.position.set(cx + mezOffsetX + (doorSide === 'east' ? w * 0.25 : -w * 0.25), 4.65, cz + mezOffsetZ);
        interiorGroup.add(rail);

        const elevX = doorSide === 'west' ? b.maxX - 4.5 : b.minX + 4.5;
        const elevZ = b.minZ + 4.5;
        const shaft = new THREE.Mesh(new THREE.BoxGeometry(2.6, shellH - 0.6, 2.6), elevatorShaftMat);
        shaft.position.set(elevX, (shellH - 0.6) / 2, elevZ);
        const shaftRing = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.22, 2.8), neonSignMat);
        shaftRing.position.set(elevX, 4.15, elevZ);
        interiorGroup.add(shaft, shaftRing);

        const stairX = elevX + (doorSide === 'west' ? -3.0 : 3.0);
        for (let step = 0; step < 8; step++) {
          const tread = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.2, 0.65), metalDarkMat);
          tread.position.set(stairX, 0.45 + step * 0.48, elevZ + 1.8 + step * 0.55);
          interiorGroup.add(tread);
        }
        const stairLanding = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.22, 2.6), floorMat);
        stairLanding.position.set((stairX + cx + mezOffsetX) * 0.5, 4.05, elevZ + 6.2);
        interiorGroup.add(stairLanding);

        const roomDividerA = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.8, d * 0.26), wallMat);
        roomDividerA.position.set(cx + (doorSide === 'east' ? -w * 0.16 : w * 0.16), 1.9, b.minZ + d * 0.16);
        const roomDividerB = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.8, d * 0.26), wallMat);
        roomDividerB.position.set(cx + (doorSide === 'east' ? -w * 0.16 : w * 0.16), 1.9, b.maxZ - d * 0.16);
        interiorGroup.add(roomDividerA, roomDividerB);
      }

      // Upper Skyscraper / Stepped Tower Superstructure above Atrium with Architectural Setbacks & HVAC Units
      if (b.height > shellH + 2) {
        const upperH = b.height - shellH;
        const style = palette[idx % palette.length];
        const facadeMaps = createRealisticFacadeMaps(
          style.base,
          style.trim,
          style.lit,
          style.style,
          maxAnisotropy,
          Math.max(1, Math.round(w / 10)),
          Math.max(1, Math.round(upperH / 14))
        );
        const towerMat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: facadeMaps.albedoMap,
          roughnessMap: facadeMaps.roughnessMap,
          normalMap: facadeMaps.normalMap,
          normalScale: new THREE.Vector2(0.55, 0.55),
          emissive: new THREE.Color(0xffe6b3),
          emissiveMap: facadeMaps.emissiveMap,
          emissiveIntensity: 0.0,
          roughness: 0.78,
          metalness: style.style === 'modern_glass' ? 0.26 : 0.08,
        });
        windowMaterials.push(towerMat);

        if (b.height >= 26) {
          const midH = upperH * 0.62;
          const topH = upperH * 0.38;
          const midBox = new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, midH, d * 0.94), towerMat);
          midBox.position.set(cx, shellH + midH / 2, cz);
          midBox.castShadow = true;
          midBox.receiveShadow = true;
          const topBox = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, topH, d * 0.78), towerMat);
          topBox.position.set(cx, shellH + midH + topH / 2, cz);
          topBox.castShadow = true;
          interiorGroup.add(midBox, topBox);
        } else {
          const upperBox = new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, upperH, d * 0.94), towerMat);
          upperBox.position.set(cx, shellH + upperH / 2, cz);
          upperBox.castShadow = true;
          upperBox.receiveShadow = true;
          interiorGroup.add(upperBox);
        }

        const crown = new THREE.Mesh(new THREE.BoxGeometry(w * 0.68, 2.2, d * 0.68), metalDarkMat);
        crown.position.set(cx, b.height + 1.1, cz);
        interiorGroup.add(crown);

        if (b.height >= 30) {
          const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.34, 7.2, 8), metalDarkMat);
          spire.position.set(cx, b.height + 5.8, cz);
          interiorGroup.add(spire);
        }
      } else {
        // Low-rise rooftop HVAC / parapet detail
        const hvac = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.1, 2.2), metalDarkMat);
        hvac.position.set(cx - w * 0.18, shellH + 0.75, cz);
        interiorGroup.add(hvac);
      }

      // Purpose-Specific Furnished Interiors & Facade Features (All 12 Core + All 6 Phase 11 Landmarks)
      if (b.id === 'bldg_coral_mall') {
        const counterMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.3, metalness: 0.4 });
        const espressoCounter = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.15, 7.2), counterMat);
        espressoCounter.position.set(-51, 0.65, 16);
        const neonMenuBoard = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.8, 6.2), neonSignMat);
        neonMenuBoard.position.set(-56, 3.2, 20);
        const bistroTable = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.8, 12), deskWhiteMat);
        bistroTable.position.set(-48, 0.45, 25);
        const marketShelf = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 6.0), deskWoodMat);
        marketShelf.position.set(-46, 1.15, 14);
        interiorGroup.add(espressoCounter, neonMenuBoard, bistroTable, marketShelf);
      } else if (b.id === 'bldg_veridian_residences') {
        const sofa = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.85, 5.2), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.6 }));
        sofa.position.set(-49.5, 0.55, -20);
        const table = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.45, 2.8), deskWhiteMat);
        table.position.set(-46.8, 0.35, -20);
        const upperBed = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.65, 2.6), new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.65 }));
        upperBed.position.set(-48, 4.5, -16);
        interiorGroup.add(sofa, table, upperBed);
      } else if (b.id === 'bldg_apex_showroom') {
        const bayMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.25 });
        const bayRingGeo = new THREE.TorusGeometry(2.65, 0.06, 8, 28);
        bayRingGeo.rotateX(Math.PI / 2);
        const bayPadGeo = new THREE.CylinderGeometry(2.55, 2.7, 0.16, 24);
        for (const [bx, bz] of [
          [22.5, -25.4],
          [32.0, -25.4],
          [32.0, -14.6],
          [22.5, -14.6],
        ]) {
          const pad = new THREE.Mesh(bayPadGeo, bayMat);
          pad.position.set(bx, 0.16, bz);
          const ring = new THREE.Mesh(bayRingGeo, neonSignMat);
          ring.position.set(bx, 0.25, bz);
          interiorGroup.add(pad, ring);
        }
        const showroomDesk = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.05, 3.6), deskWhiteMat);
        showroomDesk.position.set(36.0, 0.6, -20);
        interiorGroup.add(showroomDesk);
      } else if (b.id === 'bldg_vice_hospital') {
        const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.6, 1.0), redCrossMat);
        crossV.position.set(b.maxX + 0.35, 7.0, cz);
        const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.0, 3.6), redCrossMat);
        crossH.position.set(b.maxX + 0.35, 7.0, cz);
        // Rooftop Helipad Circle
        const heliPad = new THREE.Mesh(new THREE.RingGeometry(3.2, 4.0, 24), goldAccentMat);
        heliPad.rotation.x = -Math.PI / 2;
        heliPad.position.set(cx, b.height + 2.25, cz);
        const triageDesk = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.15, 5.2), deskWhiteMat);
        triageDesk.position.set(-48, 0.65, -62);
        const triageMonitor = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.7, 1.2), monitorScreenMat);
        triageMonitor.position.set(-48, 1.55, -62);
        const waitBench = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.55, 0.9), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.5 }));
        waitBench.position.set(-48, 0.35, -55);
        for (const bz of [-65, -58]) {
          const bed = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.65, 1.3), deskWhiteMat);
          bed.position.set(-52, 4.5, bz);
          interiorGroup.add(bed);
        }
        interiorGroup.add(crossV, crossH, heliPad, triageDesk, triageMonitor, waitBench);
      } else if (b.id === 'bldg_vice_fire_station') {
        const engineGroup = new THREE.Group();
        engineGroup.position.set(-47.5, 0.2, 65.5);
        const body = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.3, 2.6), redCrossMat);
        body.position.y = 1.45;
        const ladder = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.28, 0.85), deskWhiteMat);
        ladder.position.set(-0.3, 2.75, 0);
        const lightbar = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.24, 1.8), neonSignMat);
        lightbar.position.set(2.9, 2.72, 0);
        engineGroup.add(body, ladder, lightbar);
        const dispatchDesk = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.1, 3.6), metalDarkMat);
        dispatchDesk.position.set(-48, 0.6, 59);
        const dispatchScreen = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.9, 2.2), monitorScreenMat);
        dispatchScreen.position.set(-48.6, 1.55, 59);
        interiorGroup.add(engineGroup, dispatchDesk, dispatchScreen);
      } else if (b.id === 'bldg_vice_parking_garage') {
        const liftPostL = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.6, 0.35), goldAccentMat);
        liftPostL.position.set(26, 1.85, 82.8);
        const liftPostR = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.6, 0.35), goldAccentMat);
        liftPostR.position.set(26, 1.85, 87.2);
        const liftBeam = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.25, 4.7), goldAccentMat);
        liftBeam.position.set(26, 3.6, 85);
        const toolChest = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 4.2), redCrossMat);
        toolChest.position.set(34, 0.78, 85);
        const rampDeck = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.25, 4.2), metalDarkMat);
        rampDeck.position.set(28, 0.2, 90.5);
        interiorGroup.add(liftPostL, liftPostR, liftBeam, toolChest, rampDeck);
      } else if (b.id === 'bldg_marina_condos') {
        const policeDesk = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.2, 6.0), metalDarkMat);
        policeDesk.position.set(26, 0.65, -62);
        const cadScreen = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.85, 2.4), monitorScreenMat);
        cadScreen.position.set(26.5, 1.6, -62);
        const pBench = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.55, 0.9), deskWoodMat);
        pBench.position.set(24, 0.35, -55);
        interiorGroup.add(policeDesk, cadScreen, pBench);
      } else if (b.id === 'bldg_harbour_exchange') {
        // Neoclassical Stone Columns along East Entry
        for (const czOff of [-7, -3.5, 3.5, 7]) {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 7.6, 10), limestoneMat);
          col.position.set(b.maxX + 0.6, 3.8, cz + czOff);
          interiorGroup.add(col);
        }
        const teller = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.2, 7.5), deskWoodMat);
        teller.position.set(-25, 0.65, 60);
        const atmScreen = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.1, 1.2), monitorScreenMat);
        atmScreen.position.set(-23.8, 1.5, 60);
        const vaultDoor = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.45, 20), goldAccentMat);
        vaultDoor.rotation.z = Math.PI / 2;
        vaultDoor.position.set(-34.8, 2.2, 61);
        const bankSofa = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.75, 1.2), metalDarkMat);
        bankSofa.position.set(-22, 0.45, 66);
        interiorGroup.add(teller, atmScreen, vaultDoor, bankSofa);
      } else if (b.id === 'bldg_solstice_club') {
        const barCounter = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.15, 7.6), deskWoodMat);
        barCounter.position.set(29, 0.65, 58);
        for (const [tx, tz] of [
          [25, 59],
          [22, 54],
          [22, 64],
        ]) {
          const dTable = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.82, 14), deskWhiteMat);
          dTable.position.set(tx, 0.46, tz);
          interiorGroup.add(dTable);
        }
        interiorGroup.add(barCounter);
      } else if (b.id === 'bldg_horizon_media') {
        const lectern = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.1, 4.5), deskWoodMat);
        lectern.position.set(-25, 0.6, -61);
        const board = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.1, 6.2), monitorScreenMat);
        board.position.set(-34.8, 2.4, -61);
        const studyBench = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.78, 1.1), deskWhiteMat);
        studyBench.position.set(-24, 0.45, -55);
        interiorGroup.add(lectern, board, studyBench);
      } else if (b.id === 'bldg_palm_hotel') {
        const concierge = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.15, 6.5), deskWoodMat);
        concierge.position.set(-24, 0.65, 18);
        const hotelSofa = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.8, 1.5), new THREE.MeshStandardMaterial({ color: 0x9f1239, roughness: 0.55 }));
        hotelSofa.position.set(-25, 0.48, 25);
        const chandelier = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.16, 10, 28), goldAccentMat);
        chandelier.rotation.x = Math.PI / 2;
        chandelier.position.set(cx, 6.8, cz);
        interiorGroup.add(concierge, hotelSofa, chandelier);
      } else if (b.id === 'bldg_vb_city_hall') {
        // City Hall Civic Colonnade + Golden Dome Crown + Rotunda Desk + Floor 2 Council Desk
        for (const czOff of [-7, -3.8, 3.8, 7]) {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 8.2, 12), limestoneMat);
          col.position.set(b.maxX + 0.65, 4.1, cz + czOff);
          interiorGroup.add(col);
        }
        const domeBase = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.8, 2.8, 18), limestoneMat);
        domeBase.position.set(cx, b.height + 3.0, cz);
        const domeCap = new THREE.Mesh(
          new THREE.SphereGeometry(4.2, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
          goldAccentMat
        );
        domeCap.position.set(cx, b.height + 4.4, cz);
        const clerkDesk = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.15, 6.4), deskWoodMat);
        clerkDesk.position.set(-24, 0.65, 104);
        const clerkMon = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.85, 2.2), monitorScreenMat);
        clerkMon.position.set(-24.4, 1.58, 104);
        const councilBench = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.65, 1.1), deskWoodMat);
        councilBench.position.set(-22, 0.42, 109);
        const councilTableF2 = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.85, 14), deskWoodMat);
        councilTableF2.position.set(-29, 4.6, 106);
        interiorGroup.add(domeBase, domeCap, clerkDesk, clerkMon, councilBench, councilTableF2);
      } else if (b.id === 'bldg_vb_tech_hub') {
        // Aether Tech Center Atrium Workstation, Telemetry Display & Floor 2 Server Racks
        const techDesk = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.05, 5.2), deskWhiteMat);
        techDesk.position.set(-46, 0.6, 104);
        const holoWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.2, 4.8), monitorScreenMat);
        holoWall.position.set(-51.8, 2.2, 104);
        for (const sz of [102, 106, 110]) {
          const rack = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.4, 1.3), metalDarkMat);
          rack.position.set(-49, 5.4, sz);
          interiorGroup.add(rack);
        }
        interiorGroup.add(techDesk, holoWall);
      } else if (b.id === 'bldg_vb_harbour_customs') {
        const dispatchDesk = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.15, 6.2), metalDarkMat);
        dispatchDesk.position.set(25, 0.65, 106);
        const radarScreen = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.1, 2.4), monitorScreenMat);
        radarScreen.position.set(25.5, 1.65, 106);
        const indoorCrate = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.6, 2.0), deskWoodMat);
        indoorCrate.position.set(32, 0.9, 102);
        interiorGroup.add(dispatchDesk, radarScreen, indoorCrate);
      } else if (b.id === 'bldg_vb_starlight_theater') {
        // Neon Marquee + Box Office Counter + Cinema Screen + Velvet Rows + Arcade Cabinets
        const marquee = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.4, 9.2), marqueeMat);
        marquee.position.set(b.maxX + 0.9, 5.2, cz);
        const boxOffice = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.15, 4.4), deskWoodMat);
        boxOffice.position.set(-22, 0.65, 131);
        const cinemaScreen = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.8, 9.5), monitorScreenMat);
        cinemaScreen.position.set(-34.8, 3.2, 136);
        const velvetMat = new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.65 });
        for (const rx of [-28, -25]) {
          const row = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.85, 7.4), velvetMat);
          row.position.set(rx, 0.52, 136);
          interiorGroup.add(row);
        }
        for (const az of [141, 143]) {
          const cab = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.0, 0.9), marqueeMat);
          cab.position.set(-19, 1.1, az);
          interiorGroup.add(cab);
        }
        interiorGroup.add(marquee, boxOffice, cinemaScreen);
      } else if (b.id === 'bldg_vb_seaside_bistro') {
        const pastryCounter = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.15, 6.8), deskWoodMat);
        pastryCounter.position.set(25, 0.65, 134);
        const pastryGlass = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.65, 4.2), glassDoorMat);
        pastryGlass.position.set(25, 1.5, 134);
        const booth = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.85, 1.4), new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.5 }));
        booth.position.set(24, 0.52, 139);
        interiorGroup.add(pastryCounter, pastryGlass, booth);
      } else if (b.id === 'bldg_vb_luxury_boutique') {
        const tailorDesk = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.1, 4.8), deskWhiteMat);
        tailorDesk.position.set(-46, 0.6, 136);
        const rackColors = [0x0284c7, 0xe11d48, 0x334155];
        for (let ri = 0; ri < 3; ri++) {
          const coatRack = new THREE.Mesh(
            new THREE.BoxGeometry(0.9, 1.65, 2.2),
            new THREE.MeshStandardMaterial({ color: rackColors[ri], roughness: 0.45 })
          );
          coatRack.position.set(-49, 0.9, 131 + ri * 4.5);
          interiorGroup.add(coatRack);
        }
        interiorGroup.add(tailorDesk);
      } else if (b.id === 'bldg_metrovale_reserve') {
        const tellerDesk = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.15, 2.2), deskWoodMat);
        tellerDesk.position.set(-24, 0.65, -124);
        const vaultDoor = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.45, 20), goldAccentMat);
        vaultDoor.rotation.x = Math.PI / 2;
        vaultDoor.position.set(-24, 2.2, -135.2);
        const tradingTableF2 = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.85, 2.2), metalDarkMat);
        tradingTableF2.position.set(-24, 4.6, -128);
        const tradingScreenF2 = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.85, 0.2), monitorScreenMat);
        tradingScreenF2.position.set(-24, 5.4, -128);
        interiorGroup.add(tellerDesk, vaultDoor, tradingTableF2, tradingScreenF2);
      } else if (b.id === 'bldg_metrovale_station') {
        const ticketCounter = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.15, 2.0), metalDarkMat);
        ticketCounter.position.set(25, 0.65, -124);
        const departureBoard = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.8, 0.25), monitorScreenMat);
        departureBoard.position.set(25, 3.2, -133.2);
        for (const bx of [20, 30]) {
          const transitBench = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.55, 0.9), deskWoodMat);
          transitBench.position.set(bx, 0.35, -120);
          interiorGroup.add(transitBench);
        }
        interiorGroup.add(ticketCounter, departureBoard);
      } else if (b.id === 'bldg_sunridge_amphitheatre') {
        // Phase 13 Upgraded Sunridge Hillside Amphitheatre & Acoustic Studio
        const stagePlatform = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.55, 10.5), deskWoodMat);
        stagePlatform.position.set(-97, 0.38, 59);
        const acousticShell = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.4, 9.6), goldAccentMat);
        acousticShell.position.set(-100.8, 2.6, 59);
        const mixingConsole = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.05, 4.2), metalDarkMat);
        mixingConsole.position.set(-92, 0.6, 59);
        const consoleScreen = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.85, 2.2), monitorScreenMat);
        consoleScreen.position.set(-92.4, 1.5, 59);
        const studioSofa = new THREE.Mesh(
          new THREE.BoxGeometry(1.4, 0.82, 4.2),
          new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.55 })
        );
        studioSofa.position.set(-88, 0.48, 55);
        interiorGroup.add(stagePlatform, acousticShell, mixingConsole, consoleScreen, studioSofa);
      } else {
        // Aethelgard Bay Tower Executive Lobby + Floor 2 Boardroom
        const execDesk = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.15, 2.2), metalDarkMat);
        execDesk.position.set(-25, 0.65, -21);
        const execMonitor = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.85, 0.2), monitorScreenMat);
        execMonitor.position.set(-25, 1.6, -21);
        const atriumSofa = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.8, 1.4), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45 }));
        atriumSofa.position.set(-21, 0.48, -25.5);
        const boardTableF2 = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.85, 2.2), deskWoodMat);
        boardTableF2.position.set(-25, 4.6, -25);
        const boardMonitorF2 = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.75, 0.2), monitorScreenMat);
        boardMonitorF2.position.set(-25, 5.4, -25);
        interiorGroup.add(execDesk, execMonitor, atriumSofa, boardTableF2, boardMonitorF2);
      }

      worldGroup.add(interiorGroup);
      return;
    }

    // Outer region non-enterable landmarks (Metrovale / Sunridge / Northpoint)
    const bGroup = new THREE.Group();
    const style = palette[idx % palette.length];
    const facadeMaps = createRealisticFacadeMaps(
      style.base,
      style.trim,
      style.lit,
      style.style,
      maxAnisotropy,
      Math.max(1, Math.round(w / 10)),
      Math.max(1, Math.round(b.height / 14))
    );

    const bMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: facadeMaps.albedoMap,
      roughnessMap: facadeMaps.roughnessMap,
      normalMap: facadeMaps.normalMap,
      normalScale: new THREE.Vector2(0.52, 0.52),
      emissive: new THREE.Color(0xffe6b3),
      emissiveMap: facadeMaps.emissiveMap,
      emissiveIntensity: 0.0,
      roughness: 0.76,
      metalness: style.style === 'modern_glass' ? 0.24 : 0.1,
    });
    windowMaterials.push(bMat);

    const mainBox = new THREE.Mesh(new THREE.BoxGeometry(w, b.height, d), bMat);
    mainBox.position.set(cx, b.height / 2, cz);
    mainBox.castShadow = true;
    mainBox.receiveShadow = true;
    bGroup.add(mainBox);

    const lobbyMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.4,
      metalness: 0.6,
    });
    const lobby = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 4.2, d + 0.6), lobbyMat);
    lobby.position.set(cx, 2.1, cz);
    bGroup.add(lobby);

    const crown = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 2.6, d * 0.72), lobbyMat);
    crown.position.set(cx, b.height + 1.3, cz);
    bGroup.add(crown);

    if (b.height >= 30) {
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.35, 7.5, 8), lobbyMat);
      spire.position.set(cx, b.height + 6.2, cz);
      bGroup.add(spire);
    }

    worldGroup.add(bGroup);
  });

  // 4B. Expanded Multi-Part Metropolitan Skyline via InstancedMesh (Podiums, Setbacks, Pitched Roofs, HVAC, Crowns & Spires)
  if (OUTER_CITY_AVENUES.length > 0) {
    const outerRoadGeo = new THREE.PlaneGeometry(1, 1);
    outerRoadGeo.rotateX(-Math.PI / 2);
    const outerRoadMat = new THREE.MeshStandardMaterial({
      color: 0x1e2430,
      roughness: 0.72,
      metalness: 0.12,
    });
    const outerRoadInst = new THREE.InstancedMesh(
      outerRoadGeo,
      outerRoadMat,
      OUTER_CITY_AVENUES.length
    );
    const roadDummy = new THREE.Object3D();
    OUTER_CITY_AVENUES.forEach((ave, i) => {
      roadDummy.position.set(ave.cx, 0.002, ave.cz);
      roadDummy.rotation.set(0, 0, 0);
      roadDummy.scale.set(ave.width, 1, ave.depth);
      roadDummy.updateMatrix();
      outerRoadInst.setMatrixAt(i, roadDummy.matrix);
    });
    outerRoadInst.instanceMatrix.needsUpdate = true;
    outerRoadInst.computeBoundingSphere();
    worldGroup.add(outerRoadInst);
  }

  const instBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  instBoxGeo.translate(0, 0.5, 0);
  const pitchedRoofGeo = new THREE.ConeGeometry(0.76, 1, 4);
  pitchedRoofGeo.rotateY(Math.PI / 4);
  pitchedRoofGeo.translate(0, 0.5, 0);
  const spireGeo = new THREE.CylinderGeometry(0.08, 0.24, 1, 6);
  spireGeo.translate(0, 0.5, 0);

  const byStyle: [
    typeof GENERATED_CITY_BUILDINGS,
    typeof GENERATED_CITY_BUILDINGS,
    typeof GENERATED_CITY_BUILDINGS,
    typeof GENERATED_CITY_BUILDINGS,
  ] = [[], [], [], []];
  const podiumBuildings: typeof GENERATED_CITY_BUILDINGS = [];
  const setbackBuildings: typeof GENERATED_CITY_BUILDINGS = [];
  const pitchedRoofBuildings: typeof GENERATED_CITY_BUILDINGS = [];
  const hvacBuildings: typeof GENERATED_CITY_BUILDINGS = [];
  const crownBuildings: typeof GENERATED_CITY_BUILDINGS = [];
  const spireBuildings: typeof GENERATED_CITY_BUILDINGS = [];

  for (let i = 0; i < GENERATED_CITY_BUILDINGS.length; i++) {
    const cb = GENERATED_CITY_BUILDINGS[i];
    byStyle[cb.styleIndex].push(cb);
    if (cb.hasPodium) podiumBuildings.push(cb);
    if (cb.hasSetback) setbackBuildings.push(cb);
    if (cb.hasPitchedRoof) pitchedRoofBuildings.push(cb);
    if (cb.hasHvacRoof) hvacBuildings.push(cb);
    if (cb.hasCrown) crownBuildings.push(cb);
    if (cb.hasSpire) spireBuildings.push(cb);
  }

  const bDummy = new THREE.Object3D();
  const bColor = new THREE.Color();

  ([0, 1, 2, 3] as const).forEach((styleIdx) => {
    const list = byStyle[styleIdx];
    if (list.length === 0) return;
    const style = palette[styleIdx];
    const facadeMaps = createRealisticFacadeMaps(
      style.base,
      style.trim,
      style.lit,
      style.style,
      maxAnisotropy,
      1,
      2
    );
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: facadeMaps.albedoMap,
      roughnessMap: facadeMaps.roughnessMap,
      normalMap: facadeMaps.normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      emissive: new THREE.Color(0xffe6b3),
      emissiveMap: facadeMaps.emissiveMap,
      emissiveIntensity: 0.0,
      roughness: 0.78,
      metalness: style.style === 'modern_glass' ? 0.22 : 0.08,
    });
    windowMaterials.push(mat);

    const inst = new THREE.InstancedMesh(instBoxGeo, mat, list.length);
    inst.name = `city_skyline_style_${styleIdx}`;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      const mainH = b.hasSetback ? b.height * 0.66 : b.height;
      bDummy.position.set(b.cx, b.groundY - 0.5, b.cz);
      bDummy.rotation.set(0, 0, 0);
      bDummy.scale.set(b.width, mainH + 0.5, b.depth);
      bDummy.updateMatrix();
      inst.setMatrixAt(i, bDummy.matrix);
      bColor.setHex(b.tintHex);
      inst.setColorAt(i, bColor);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    worldGroup.add(inst);
  });

  // Ground-Floor Podiums
  if (podiumBuildings.length > 0) {
    const podiumMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.42, metalness: 0.55 });
    const podiumInst = new THREE.InstancedMesh(instBoxGeo, podiumMat, podiumBuildings.length);
    podiumInst.name = 'city_skyline_podiums';
    for (let i = 0; i < podiumBuildings.length; i++) {
      const b = podiumBuildings[i];
      bDummy.position.set(b.cx, b.groundY - 0.3, b.cz);
      bDummy.rotation.set(0, 0, 0);
      bDummy.scale.set(b.width + 0.4, 3.8, b.depth + 0.4);
      bDummy.updateMatrix();
      podiumInst.setMatrixAt(i, bDummy.matrix);
    }
    podiumInst.instanceMatrix.needsUpdate = true;
    podiumInst.computeBoundingSphere();
    worldGroup.add(podiumInst);
  }

  // Stepped Upper Tower Setbacks
  if (setbackBuildings.length > 0) {
    const setbackMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.28,
      metalness: 0.52,
    });
    const setbackInst = new THREE.InstancedMesh(instBoxGeo, setbackMat, setbackBuildings.length);
    setbackInst.name = 'city_skyline_setbacks';
    for (let i = 0; i < setbackBuildings.length; i++) {
      const b = setbackBuildings[i];
      const baseH = b.height * 0.66;
      const topH = b.height * 0.34;
      bDummy.position.set(b.cx, b.groundY + baseH, b.cz);
      bDummy.rotation.set(0, 0, 0);
      bDummy.scale.set(b.width * b.setbackRatio, topH, b.depth * b.setbackRatio);
      bDummy.updateMatrix();
      setbackInst.setMatrixAt(i, bDummy.matrix);
      bColor.setHex(b.tintHex);
      setbackInst.setColorAt(i, bColor);
    }
    setbackInst.instanceMatrix.needsUpdate = true;
    if (setbackInst.instanceColor) setbackInst.instanceColor.needsUpdate = true;
    setbackInst.computeBoundingSphere();
    worldGroup.add(setbackInst);
  }

  // Pitched Gable/Hipped Roofs for Residential & Luxury Villa Districts
  if (pitchedRoofBuildings.length > 0) {
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, metalness: 0.08 });
    const roofInst = new THREE.InstancedMesh(pitchedRoofGeo, roofMat, pitchedRoofBuildings.length);
    roofInst.name = 'city_residential_pitched_roofs';
    for (let i = 0; i < pitchedRoofBuildings.length; i++) {
      const b = pitchedRoofBuildings[i];
      bDummy.position.set(b.cx, b.groundY + b.height, b.cz);
      bDummy.rotation.set(0, 0, 0);
      bDummy.scale.set(b.width + 0.55, 2.6, b.depth + 0.55);
      bDummy.updateMatrix();
      roofInst.setMatrixAt(i, bDummy.matrix);
      bColor.setHex(b.roofHex);
      roofInst.setColorAt(i, bColor);
    }
    roofInst.instanceMatrix.needsUpdate = true;
    if (roofInst.instanceColor) roofInst.instanceColor.needsUpdate = true;
    roofInst.computeBoundingSphere();
    worldGroup.add(roofInst);
  }

  // Rooftop HVAC Units on Industrial, Retail, Apartment & Tech Buildings
  if (hvacBuildings.length > 0) {
    const hvacMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.45, metalness: 0.65 });
    const hvacInst = new THREE.InstancedMesh(instBoxGeo, hvacMat, hvacBuildings.length);
    hvacInst.name = 'city_rooftop_hvac';
    for (let i = 0; i < hvacBuildings.length; i++) {
      const b = hvacBuildings[i];
      bDummy.position.set(b.cx + b.width * 0.14, b.groundY + b.height, b.cz - b.depth * 0.12);
      bDummy.rotation.set(0, 0, 0);
      bDummy.scale.set(Math.max(1.4, b.width * 0.28), 1.15, Math.max(1.2, b.depth * 0.26));
      bDummy.updateMatrix();
      hvacInst.setMatrixAt(i, bDummy.matrix);
    }
    hvacInst.instanceMatrix.needsUpdate = true;
    hvacInst.computeBoundingSphere();
    worldGroup.add(hvacInst);
  }

  if (crownBuildings.length > 0) {
    const crownInst = new THREE.InstancedMesh(instBoxGeo, metalDarkMat, crownBuildings.length);
    crownInst.name = 'city_skyline_crowns';
    for (let i = 0; i < crownBuildings.length; i++) {
      const b = crownBuildings[i];
      bDummy.position.set(b.cx, b.groundY + b.height, b.cz);
      bDummy.rotation.set(0, 0, 0);
      bDummy.scale.set(b.width * 0.56, 2.0, b.depth * 0.56);
      bDummy.updateMatrix();
      crownInst.setMatrixAt(i, bDummy.matrix);
    }
    crownInst.instanceMatrix.needsUpdate = true;
    crownInst.computeBoundingSphere();
    worldGroup.add(crownInst);
  }

  if (spireBuildings.length > 0) {
    const spireInst = new THREE.InstancedMesh(spireGeo, metalDarkMat, spireBuildings.length);
    spireInst.name = 'city_skyline_spires';
    for (let i = 0; i < spireBuildings.length; i++) {
      const b = spireBuildings[i];
      bDummy.position.set(b.cx, b.groundY + b.height + 2.0, b.cz);
      bDummy.rotation.set(0, 0, 0);
      bDummy.scale.set(1, 6.4, 1);
      bDummy.updateMatrix();
      spireInst.setMatrixAt(i, bDummy.matrix);
    }
    spireInst.instanceMatrix.needsUpdate = true;
    spireInst.computeBoundingSphere();
    worldGroup.add(spireInst);
  }

  // 5. Instanced Tropical Palms, Urban Shade Canopy Trees & Highland Alpine Pines
  const palmPositions: [number, number][] = [
    [36, -65], [36, -50], [36, -35], [36, -18], [36, -4],
    [36, 12], [36, 26], [36, 42], [36, 58], [36, 108], [36, 134],
    [51, -28], [52, -12], [51, 14], [53, 28], [49, 46],
    [18, 15], [34, 15], [26, 28], [18, 28], [34, 28],
    [-10, -32], [-10, -14], [-10, 14], [-10, 32], [-10, 100], [-10, 130],
    [10, -32], [10, 14], [10, 32], [10, 100], [10, 130],
  ];

  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.38, 6.2, 8);
  trunkGeo.translate(0, 3.1, 0);
  const barkMaps = getBarkPbrMaps(maxAnisotropy);
  const trunkMat = new THREE.MeshStandardMaterial({
    color: barkMaps.albedoMap ? 0xffffff : 0x78350f,
    map: barkMaps.albedoMap,
    normalMap: barkMaps.normalMap,
    normalScale: new THREE.Vector2(1.45, 1.45),
    roughness: 0.9,
  });
  const canopyGeo = buildPalmFrondCrownGeometry(10, 3.1, 1.4, 5.9);
  const canopyMaterial = createAlphaToCoverageLeafMaterial({
    kind: 'palm_frond',
    colorHex: 0x2f8f3e,
    maxAnisotropy,
    neutralTint: true,
    alphaTest: 0.42,
    roughness: 0.78,
  });
  const palmDepthMat = createAlphaCutoutDepthMaterial(
    getFoliageLeafCardTexture('palm_frond', maxAnisotropy, true),
    0.44
  );

  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, palmPositions.length);
  const canopyInst = new THREE.InstancedMesh(canopyGeo, canopyMaterial, palmPositions.length);
  trunkInst.castShadow = true;
  trunkInst.receiveShadow = true;
  canopyInst.castShadow = true;
  canopyInst.customDepthMaterial = palmDepthMat;

  const dummy = new THREE.Object3D();
  palmPositions.forEach(([px, pz], i) => {
    const scale = 0.88 + ((i * 17) % 30) / 100;
    dummy.position.set(px, 0, pz);
    dummy.rotation.set(0, i * 1.1, ((i % 3) - 1) * 0.06);
    dummy.scale.set(scale, scale, scale);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);
    canopyInst.setMatrixAt(i, dummy.matrix);
  });
  trunkInst.instanceMatrix.needsUpdate = true;
  canopyInst.instanceMatrix.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  canopyInst.computeBoundingSphere();
  worldGroup.add(trunkInst, canopyInst);

  // Urban Deciduous Street Canopy Trees along Civic, Campus, Park & Retail Blocks
  const urbanTreeCoords: [number, number][] = [
    [-12, -52], [-12, -70], [-38, -70], [-51, -28], [-51, 28],
    [12, 48], [12, 72], [-12, 72], [-38, 96], [-38, 128], [21, 18], [32, 18],
  ];
  const urbanTrunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 3.4, 8);
  urbanTrunkGeo.translate(0, 1.7, 0);
  const urbanCrownGeo = buildBroadleafCardClusterGeometry(2.15, 4.4, 9);
  const urbanCanopyMaterial = createAlphaToCoverageLeafMaterial({
    kind: 'broadleaf_spray',
    colorHex: 0x2e7d3a,
    maxAnisotropy,
    neutralTint: true,
    alphaTest: 0.42,
    roughness: 0.8,
  });
  const urbanDepthMat = createAlphaCutoutDepthMaterial(
    getFoliageLeafCardTexture('broadleaf_spray', maxAnisotropy, true),
    0.44
  );
  const urbanTrunkInst = new THREE.InstancedMesh(urbanTrunkGeo, trunkMat, urbanTreeCoords.length);
  const urbanCrownInst = new THREE.InstancedMesh(urbanCrownGeo, urbanCanopyMaterial, urbanTreeCoords.length);
  urbanTrunkInst.castShadow = true;
  urbanTrunkInst.receiveShadow = true;
  urbanCrownInst.castShadow = true;
  urbanCrownInst.customDepthMaterial = urbanDepthMat;
  urbanTreeCoords.forEach(([tx, tz], i) => {
    const scale = 0.9 + ((i * 11) % 25) / 100;
    dummy.position.set(tx, 0, tz);
    dummy.rotation.set(0, i * 0.7, 0);
    dummy.scale.set(scale, scale, scale);
    dummy.updateMatrix();
    urbanTrunkInst.setMatrixAt(i, dummy.matrix);
    urbanCrownInst.setMatrixAt(i, dummy.matrix);
  });
  urbanTrunkInst.instanceMatrix.needsUpdate = true;
  urbanCrownInst.instanceMatrix.needsUpdate = true;
  urbanTrunkInst.computeBoundingSphere();
  urbanCrownInst.computeBoundingSphere();
  worldGroup.add(urbanTrunkInst, urbanCrownInst);

  // Emerald Ridge Highland Alpine Pine Forest
  const pinePositions: [number, number][] = [
    [-66, -15], [-74, -22], [-82, -18], [-68, -32],
    [-78, -38], [-86, -34], [-65, -48], [-75, -56],
    [-84, -52], [-70, -68], [-80, -72], [-88, -64],
  ];
  const pineCanopyGeo = buildConiferBoughCardCrownGeometry(2.7, 7.0, 1.8);
  const pineCanopyMaterial = createAlphaToCoverageLeafMaterial({
    kind: 'conifer_bough',
    colorHex: 0x246b3b,
    maxAnisotropy,
    neutralTint: true,
    alphaTest: 0.42,
    roughness: 0.82,
  });
  const pineDepthMat = createAlphaCutoutDepthMaterial(
    getFoliageLeafCardTexture('conifer_bough', maxAnisotropy, true),
    0.44
  );
  const pineTrunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, pinePositions.length);
  const pineCanopyInst = new THREE.InstancedMesh(
    pineCanopyGeo,
    pineCanopyMaterial,
    pinePositions.length
  );
  pineTrunkInst.castShadow = true;
  pineTrunkInst.receiveShadow = true;
  pineCanopyInst.castShadow = true;
  pineCanopyInst.customDepthMaterial = pineDepthMat;
  pinePositions.forEach(([px, pz], i) => {
    const y = px < -80 ? 3.2 : 1.35;
    dummy.position.set(px, y, pz);
    dummy.rotation.set(0, i * 0.9, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    pineTrunkInst.setMatrixAt(i, dummy.matrix);
    pineCanopyInst.setMatrixAt(i, dummy.matrix);
  });
  pineTrunkInst.instanceMatrix.needsUpdate = true;
  pineCanopyInst.instanceMatrix.needsUpdate = true;
  pineTrunkInst.computeBoundingSphere();
  pineCanopyInst.computeBoundingSphere();
  worldGroup.add(pineTrunkInst, pineCanopyInst);

  // 6. Widespread Streetlights (28 Poles), Road Wayfinding Signage & Multi-Intersection Traffic Signal Heads
  const poleMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    metalness: 0.75,
    roughness: 0.3,
  });
  const streetLightBulbs = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: 0xfde68a,
    emissiveIntensity: 0.05,
    roughness: 0.3,
  });

  const lampCoords: [number, number, number][] = [
    [-9.2, -92, 1], [9.2, -92, -1],
    [-9.2, -65, 1], [9.2, -65, -1],
    [-9.2, -25, 1], [9.2, -25, -1],
    [-9.2, 25, 1], [9.2, 25, -1],
    [-9.2, 55, 1], [9.2, 55, -1],
    [-9.2, 95, 1], [9.2, 95, -1],
    [-9.2, 130, 1], [9.2, 130, -1],
    [-51.8, -60, 1], [-51.8, -18, 1], [-51.8, 22, 1], [-51.8, 60, 1], [-51.8, 108, 1], [-51.8, 140, 1],
    [36.5, -55, -1], [36.5, -15, -1], [36.5, 25, -1], [36.5, 65, -1], [36.5, 108, -1], [36.5, 138, -1],
    [-30, 113, 0], [26, 113, 0],
  ];

  // Instanced poles & lamp arms + shared emissive bulb mesh so 28 streetlamps take just 3 draw calls!
  const lampPoleGeo = new THREE.CylinderGeometry(0.11, 0.15, 6.4, 8);
  lampPoleGeo.translate(0, 3.2, 0);
  const lampArmGeo = new THREE.BoxGeometry(1.6, 0.12, 0.12);
  const lampBulbGeo = new THREE.BoxGeometry(0.45, 0.1, 0.26);

  const lampPoleInst = new THREE.InstancedMesh(lampPoleGeo, poleMat, lampCoords.length);
  const lampArmInst = new THREE.InstancedMesh(lampArmGeo, poleMat, lampCoords.length);
  const lampBulbInst = new THREE.InstancedMesh(lampBulbGeo, streetLightBulbs, lampCoords.length);

  const streetLampPositions: Array<{ x: number; y: number; z: number }> = [];
  lampCoords.forEach(([lx, lz, dir], i) => {
    const reach = dir === 0 ? 1 : dir;
    dummy.position.set(lx, 0, lz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    lampPoleInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(lx + reach * 0.75, 6.3, lz);
    dummy.updateMatrix();
    lampArmInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(lx + reach * 1.4, 6.22, lz);
    dummy.updateMatrix();
    lampBulbInst.setMatrixAt(i, dummy.matrix);

    streetLampPositions.push({ x: lx + reach * 1.4, y: 5.9, z: lz });
  });
  lampPoleInst.instanceMatrix.needsUpdate = true;
  lampArmInst.instanceMatrix.needsUpdate = true;
  lampBulbInst.instanceMatrix.needsUpdate = true;
  lampPoleInst.computeBoundingSphere();
  lampArmInst.computeBoundingSphere();
  lampBulbInst.computeBoundingSphere();
  worldGroup.add(lampPoleInst, lampArmInst, lampBulbInst);

  // Road & District Wayfinding Signs across Vice Bay Intersections
  const signFaceBlue = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45, metalness: 0.2 });
  const signFaceRed = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45, metalness: 0.2 });
  const signFaceWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45, metalness: 0.15 });
  for (const signSpec of VICE_BAY_ROAD_SIGNS) {
    const sg = new THREE.Group();
    sg.position.set(signSpec.x, 0, signSpec.z);
    sg.rotation.y = signSpec.yaw;
    const sPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.1, 8), poleMat);
    sPost.position.y = 1.55;
    const faceMat =
      signSpec.kind === 'stop' ? signFaceRed : signSpec.kind === 'speed_40' || signSpec.kind === 'speed_50' ? signFaceWhite : signFaceBlue;
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.7, 0.08), faceMat);
    plate.position.y = 2.85;
    sg.add(sPost, plate);
    worldGroup.add(sg);
  }

  // Operating 3-Phase Traffic Signal Heads at 3 Major Ocean Drive Intersections (Z = -40, 0, 40)
  const trafficSignals: TrafficSignalHead[] = [];
  const signalIntersections = [-40, 0, 40];
  const lensGeo = new THREE.SphereGeometry(0.14, 12, 12);
  const housingMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
  const visorMat = new THREE.MeshStandardMaterial({ color: 0x020617, roughness: 0.6 });

  for (const iz of signalIntersections) {
    const signalCorners: [number, number, 'NS' | 'EW'][] = [
      [-9.5, iz - 8.5, 'NS'],
      [9.5, iz + 8.5, 'NS'],
      [-9.5, iz + 8.5, 'EW'],
      [9.5, iz - 8.5, 'EW'],
    ];

    for (const [sx, sz, axis] of signalCorners) {
      const sigGroup = new THREE.Group();
      sigGroup.position.set(sx, 0, sz);

      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 5.2, 12), poleMat);
      post.position.y = 2.6;
      const baseCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.24, 0.38, 12), poleMat);
      baseCollar.position.y = 0.19;
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.48, 0.46), housingMat);
      housing.position.y = 5.15;

      const initialPhase: 'red' | 'amber' | 'green' = axis === 'NS' ? 'green' : 'red';
      const redInit = computeTrafficSignalGlowState('red', initialPhase);
      const amberInit = computeTrafficSignalGlowState('amber', initialPhase);
      const greenInit = computeTrafficSignalGlowState('green', initialPhase);

      const redMat = new THREE.MeshStandardMaterial({
        color: 0xff3b3b,
        emissive: 0xff1c24,
        emissiveIntensity: redInit.lensEmissive,
        toneMapped: false,
      });
      const amberMat = new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xff9a12,
        emissiveIntensity: amberInit.lensEmissive,
        toneMapped: false,
      });
      const greenMat = new THREE.MeshStandardMaterial({
        color: 0x34f57a,
        emissive: 0x16e865,
        emissiveIntensity: greenInit.lensEmissive,
        toneMapped: false,
      });

      const redHaloProto = createSignalGlowHaloMesh('red', 0.88);
      const amberHaloProto = createSignalGlowHaloMesh('amber', 0.84);
      const greenHaloProto = createSignalGlowHaloMesh('green', 0.84);
      redHaloProto.mat.opacity = redInit.haloOpacity;
      amberHaloProto.mat.opacity = amberInit.haloOpacity;
      greenHaloProto.mat.opacity = greenInit.haloOpacity;

      const redHalos: THREE.Mesh[] = [];
      const amberHalos: THREE.Mesh[] = [];
      const greenHalos: THREE.Mesh[] = [];

      // Curved cylindrical lens hood (top 190° visor shell over each lens)
      const hoodGeo = new THREE.CylinderGeometry(
        0.165,
        0.165,
        0.24,
        12,
        1,
        true,
        -Math.PI * 0.55,
        Math.PI * 1.1
      );
      hoodGeo.rotateX(Math.PI / 2);
      hoodGeo.rotateZ(Math.PI);
      const visorHoodMat = visorMat.clone();
      visorHoodMat.side = THREE.DoubleSide;
      const faceOffsets = [-0.23, 0.23];

      sigGroup.add(post, baseCollar, housing);
      for (const faceOffset of faceOffsets) {
        const lx = axis === 'EW' ? faceOffset : 0;
        const lz = axis === 'NS' ? faceOffset : 0;
        const signDir = Math.sign(faceOffset);
        const vx = axis === 'EW' ? faceOffset + signDir * 0.1 : 0;
        const vz = axis === 'NS' ? faceOffset + signDir * 0.1 : 0;
        const hx = axis === 'EW' ? faceOffset + signDir * 0.22 : 0;
        const hz = axis === 'NS' ? faceOffset + signDir * 0.22 : 0;

        for (const [ly, mat, haloProto, isVis, bucket] of [
          [5.55, redMat, redHaloProto, redInit.haloVisible, redHalos],
          [5.15, amberMat, amberHaloProto, amberInit.haloVisible, amberHalos],
          [4.75, greenMat, greenHaloProto, greenInit.haloVisible, greenHalos],
        ] as [
          number,
          THREE.MeshStandardMaterial,
          { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial },
          boolean,
          THREE.Mesh[],
        ][]) {
          const lens = new THREE.Mesh(lensGeo, mat);
          lens.position.set(lx, ly, lz);
          const visor = new THREE.Mesh(hoodGeo, visorHoodMat);
          visor.position.set(vx, ly, vz);
          if (axis === 'EW') visor.rotation.y = Math.PI / 2;
          const halo = new THREE.Mesh(haloProto.mesh.geometry, haloProto.mat);
          halo.position.set(hx, ly, hz);
          if (axis === 'EW') halo.rotation.y = Math.PI / 2;
          halo.visible = isVis;
          halo.renderOrder = 12;
          bucket.push(halo);
          sigGroup.add(lens, visor, halo);
        }
      }
      worldGroup.add(sigGroup);
      trafficSignals.push({
        group: sigGroup,
        redMat,
        amberMat,
        greenMat,
        redGlowMat: redHaloProto.mat,
        amberGlowMat: amberHaloProto.mat,
        greenGlowMat: greenHaloProto.mat,
        redHalos,
        amberHalos,
        greenHalos,
        axis,
      });
    }
  }

  // 7. Distant I-95 Intercity Suspension Bridge Towers
  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.set(0, 0, -118);
  const towerMat = new THREE.MeshStandardMaterial({
    color: 0xe11d48,
    roughness: 0.45,
    metalness: 0.55,
  });
  const leftPylon = new THREE.Mesh(new THREE.BoxGeometry(2.4, 48, 2.4), towerMat);
  leftPylon.position.set(-9.5, 24, 0);
  const rightPylon = new THREE.Mesh(new THREE.BoxGeometry(2.4, 48, 2.4), towerMat);
  rightPylon.position.set(9.5, 24, 0);
  const crossBeam1 = new THREE.Mesh(new THREE.BoxGeometry(21, 2.2, 2.2), towerMat);
  crossBeam1.position.set(0, 32, 0);
  const crossBeam2 = new THREE.Mesh(new THREE.BoxGeometry(21, 2.2, 2.2), towerMat);
  crossBeam2.position.set(0, 44, 0);
  bridgeGroup.add(leftPylon, rightPylon, crossBeam1, crossBeam2);
  worldGroup.add(bridgeGroup);

  // 8. Active Mission Objective 3D Beacon Marker
  const beaconGroup = new THREE.Group();
  const beaconCylinderGeo = new THREE.CylinderGeometry(2.2, 2.2, 16, 24, 1, true);
  const beaconMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const beaconCylinder = new THREE.Mesh(beaconCylinderGeo, beaconMat);
  beaconCylinder.position.y = 8;

  const beaconRingGeo = new THREE.RingGeometry(1.8, 2.45, 28);
  beaconRingGeo.rotateX(-Math.PI / 2);
  const beaconRingMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
  });
  const beaconRing = new THREE.Mesh(beaconRingGeo, beaconRingMat);
  beaconRing.position.y = 0.08;

  beaconGroup.add(beaconCylinder, beaconRing);
  scene.add(beaconGroup);

  // 9. Dynamic Physical Props (Movable Shipping Crates, Floating Ocean Buoys & Hinged Glass Entrance Doors)
  const physicalBodyMeshes = new Map<string, THREE.Object3D>();
  const crateMat = new THREE.MeshStandardMaterial({
    color: 0xb45309,
    roughness: 0.78,
    metalness: 0.12,
  });
  const crateFrameMat = new THREE.MeshStandardMaterial({
    color: 0x78350f,
    roughness: 0.85,
  });

  const buildCrateMesh = () => {
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.9, 0.95), crateMat);
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.14, 1.0), crateFrameMat);
    g.add(core, band);
    return g;
  };

  for (const [id, x, y, z] of [
    ['crate_marina_01', 46, 0.45, -6],
    ['crate_showroom_02', 11.5, 0.45, -14],
  ] as [string, number, number, number][]) {
    const mesh = buildCrateMesh();
    mesh.position.set(x, y, z);
    worldGroup.add(mesh);
    physicalBodyMeshes.set(id, mesh);
  }

  const buoyRedMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    roughness: 0.35,
    metalness: 0.3,
  });
  const buoyBeaconMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfacc15,
    emissiveIntensity: 0.35,
  });
  const buildBuoyMesh = () => {
    const g = new THREE.Group();
    const floatRing = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.38, 0.55, 14), buoyRedMat);
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.24, 0.75, 10), buoyRedMat);
    tower.position.y = 0.45;
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), buoyBeaconMat);
    beacon.position.y = 0.88;
    g.add(floatRing, tower, beacon);
    return g;
  };

  for (const [id, x, y, z] of [
    ['buoy_marina_north', 74, -0.32, -14],
    ['buoy_marina_south', 76, -0.32, 14],
  ] as [string, number, number, number][]) {
    const mesh = buildBuoyMesh();
    mesh.position.set(x, y, z);
    worldGroup.add(mesh);
    physicalBodyMeshes.set(id, mesh);
  }

  const aliasPairs: [string, string][] = [
    ['door_apex_showroom', 'door_bldg_apex_showroom'],
    ['door_coral_galleria', 'door_bldg_coral_mall'],
    ['door_veridian_lofts', 'door_bldg_veridian_residences'],
  ];
  for (const [legacyId, buildingDoorId] of aliasPairs) {
    const existing = hingeDoorMeshes.get(buildingDoorId);
    if (existing) {
      hingeDoorMeshes.set(legacyId, existing);
    }
  }

  // 14. Vice Bay Coastal Ferris Wheel Landmark
  const ferrisGroup = new THREE.Group();
  ferrisGroup.position.set(55, 1.2, -28);
  ferrisGroup.rotation.y = -Math.PI * 0.18;

  const ferrisRimMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.08,
    roughness: 0.28,
    metalness: 0.65,
  });
  const ferrisSupportMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.35,
    metalness: 0.8,
  });
  const ferrisCabinMat = new THREE.MeshStandardMaterial({
    color: 0xe11d48,
    emissive: 0xf43f5e,
    emissiveIntensity: 0.06,
    roughness: 0.35,
  });
  ferrisEmissiveMaterials.push(ferrisRimMat, ferrisCabinMat);

  const wheelRadius = 12.5;
  const wheelCenterY = 14.5;
  const rimRing = new THREE.Mesh(new THREE.TorusGeometry(wheelRadius, 0.35, 12, 36), ferrisRimMat);
  rimRing.position.y = wheelCenterY;
  ferrisGroup.add(rimRing);

  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(wheelRadius * 0.65, 0.2, 10, 28), ferrisRimMat);
  innerRing.position.y = wheelCenterY;
  ferrisGroup.add(innerRing);

  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, wheelRadius * 2, 8), ferrisSupportMat);
    spoke.position.y = wheelCenterY;
    spoke.rotation.z = angle;
    ferrisGroup.add(spoke);

    const gondola = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.5, 1.4), ferrisCabinMat);
    gondola.position.set(
      Math.cos(angle) * wheelRadius,
      wheelCenterY + Math.sin(angle) * wheelRadius,
      0
    );
    ferrisGroup.add(gondola);
  }

  for (const sideZ of [-1.8, 1.8]) {
    for (const sideX of [-6.5, 6.5]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 16.5, 10), ferrisSupportMat);
      leg.position.set(sideX * 0.5, 7.5, sideZ);
      leg.rotation.z = sideX > 0 ? 0.38 : -0.38;
      ferrisGroup.add(leg);
    }
  }
  worldGroup.add(ferrisGroup);

  // Phase 43: Flush-mounted readable architectural exterior signage & building numbers on Vice Bay landmarks
  for (const signEntry of VICE_BAY_EXTERIOR_SIGNAGE_SPECS) {
    const builtSign = createBuildingSignageMesh(signEntry.spec);
    builtSign.group.position.set(signEntry.position.x, signEntry.position.y, signEntry.position.z);
    builtSign.group.rotation.y = signEntry.rotationY;
    worldGroup.add(builtSign.group);
  }

  return {
    waterMesh,
    waterMaterial,
    shorelineFoamMesh,
    beaconGroup,
    trafficSignals,
    streetLightBulbs,
    streetLampPositions,
    windowMaterials,
    emissiveSignMaterials,
    ferrisEmissiveMaterials,
    buoyBeaconMaterial: buoyBeaconMat,
    roadMaterial,
    canopyMaterial,
    urbanCanopyMaterial,
    pineCanopyMaterial,
    parkLawnMaterial,
    highlandGroundMaterial,
    physicalBodyMeshes,
    hingeDoorMeshes,
    totalCityBuildingsCount: TOTAL_WORLD_BUILDINGS_COUNT,
  };
}
