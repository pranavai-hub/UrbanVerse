import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useGameStore } from '../../stores/useGameStore';
import { setSharedPenthouseHdri } from '../rendering/penthouseHdrBridge';
import {
  ALL_AIRPORT_BUILDINGS,
  ALL_DREAMLAND_BUILDINGS,
  ALL_EVERGREEN_BUILDINGS,
  ALL_FROSTPEAK_BUILDINGS,
  ALL_GREENFIELD_BUILDINGS,
  ALL_IRONRIDGE_BUILDINGS,
  ALL_METROVALE_BUILDINGS,
  ALL_OCEANVIEW_BUILDINGS,
  ALL_PARADISE_BUILDINGS,
  ALL_PORT_ROYALE_BUILDINGS,
  ALL_EASTERN_FRONTIER_BUILDINGS,
  ALL_RIVERVIEW_BUILDINGS,
  ALL_SILVER_SANDS_BUILDINGS,
  ALL_SUNRIDGE_BUILDINGS,
  ALL_WESTRIDGE_BUILDINGS,
  ALL_ZENITH_BUILDINGS,
  GARAGE_VEHICLES,
  ISLAND_GEOGRAPHY_AUDIT,
  VICE_BAY_BUILDINGS,
  getDistrictNameAt,
} from '../world/cities/worldData';
import { queryNearbyCityBuildings } from '../world/cityBuildingGenerator';
import { INITIAL_MISSIONS } from '../missions/missionDefinitions';
import { getPlayableCampaignMission } from '../missions/StoryCampaignEngine';
import {
  DynamicObstacleCollider,
  SpatialHashGrid2D,
  distance2D,
  getTerrainSlopeDeg,
  groundHeightAt,
} from '../physics/collision';
import { globalPhysicsManager } from '../physics/PhysicsEngine';
import {
  CAMERA_FOLLOW_LAMBDA,
  DEFAULT_CHARACTER_ZOOM_M,
  DEFAULT_VEHICLE_ZOOM_M,
  STAGE1_CAMERA_FOV,
  clampCameraPitchRad,
  clampCameraZoomDist,
  globalCameraManager,
} from '../camera/CameraManager';
import {
  animateCharacterRig,
  CelesteWardrobeId,
  createCharacterRig,
} from '../characters/characterModels';
import { ALL_CHARACTER_ANIM_STATES } from '../characters/humanoidAnimations';
import { buildCharacterRealismAuditPhase90 } from '../characters/characterRealismAuditPhase90';
import {
  CharacterLocomotionController,
  runLocomotionSanityCheck,
} from '../characters/locomotionController';
import {
  ACCESSIBLE_LADDER_ZONES,
  CARRY_PICKUP_ZONES,
  OUTDOOR_SEAT_ZONES,
  ClimbableLadderZone,
  computeConversationFacingSync,
  computeSafeStandUpPosition,
  findNearbyCarryZone,
  findNearbyLadderZone,
  findNearbyOutdoorSeat,
  resolveObjectInteractionAnimKind,
  stepLadderClimb,
} from '../characters/characterInteractionSystem';
import { getUrbanverseNpcEcosystem } from '../npcs/urbanverseNpcEcosystem';
import { getWorldEconomyEcosystem } from '../economy/worldEconomyEcosystemPhase105';
import { getWorldEcosystemPhase106To110 } from '../economy/worldEcosystemPhase106To110';
import { getWorldEcosystemPhase111To115 } from '../economy/worldEcosystemPhase111To115';
import { getWorldEcosystemPhase116To120 } from '../economy/worldEcosystemPhase116To120';
import {
  attachCarConceptGlbToSportsCar,
  createCivilianTrafficCar,
  createSportsCarRig,
} from '../vehicles/vehicleModel';
import {
  SHOWROOM_DISPLAY_BAYS,
  findNearestShowroomDisplayBay,
  getCustomizedVehicleEffectiveStats,
  getDamagePerformanceMultipliers,
} from '../vehicles/vehicleEcosystem';
import {
  VehicleEntryExitController,
  VehicleInteractablePose,
  findNearestEnterableVehicle,
} from '../vehicles/vehicleInteractionSystem';
import {
  auditPhase61VehicleRegistry,
  getUnifiedVehicleRecord,
  sharedVehicleAssetCache,
} from '../vehicles/vehicleAssetRegistry';
import {
  computeVehicleAudioFrame,
  createDefaultLightingControlState,
  updateVehicleAnimationsAndLights,
} from '../vehicles/vehicleAnimationAndAudio';
import { getUnifiedPhysicsProfile } from '../vehicles/vehiclePhysicsUnified';
import {
  applySeasonalEnvironment,
  buildViceBayDistrict,
  updateOceanWaves,
} from '../world/viceBayBuilder';
import {
  buildStage5BuildingsAndShops,
  getStage5ShopContainingPoint,
  getStage5WallColliders,
} from '../world/stage5BuildingsAndShops';
import {
  BAYVIEW_FOUNTAIN_POS,
  STAGE6_LAMP_COORDS,
  buildStage6NatureAndStreetDetail,
} from '../world/stage6NatureAndStreetDetail';
import {
  STAGE7_RAIN_ROAD_METALNESS,
  STAGE7_RAIN_ROAD_ROUGHNESS,
  createStreetLampGroundPools,
  shouldPlayDaytimeBirds,
  skipAheadTimeOfDay,
} from '../world/stage7DayNightWeatherSound';
import { createWetSplashAndSpraySystem } from '../world/wetSplashAndSpraySystem';
import {
  STAGE8_RESIDENT_NAMES,
  STAGE8_RUN_SPEED_MPS,
  STAGE8_WALK_SPEED_MPS,
  buildStage8ShopDirection,
  findNearestStage8Bench,
  resolveSolidAabbWalls,
  resolveSolidCircleObstacles,
} from '../gameplay/stage8PlaySystem';
import {
  computeBrakeLightState,
  computeShopEmissiveIntensity,
  computeTrafficSignalGlowState,
  disposeEmissiveGlowCache,
} from '../world/emissiveGlowSystem';
import { createPlanarRoadReflectionSystem } from '../world/planarRoadReflectionSystem';
import {
  REPAIR_WORKSHOPS,
  computeVisualDamageDescriptors,
  fromLegacyDamageState,
} from '../vehicles/vehicleConditionAndCustomisation';
import { runPhase72VehicleIntegrationAudit } from '../vehicles/vehicleIntegrationAudit';
import {
  LAGOON_REFLECTION_EXCLUDED_LAYER,
  UNIFIED_LAKES_CATALOG,
  UNIFIED_WATERFALLS_CATALOG,
  UnifiedWaterDisturbanceRegistry,
  auditIslandRivers,
  computeUnderwaterAtmosphere,
  computeWaterQualityTier,
  createLagoonPlanarReflectionPass,
  createUnifiedOceanShaderMaterial,
  getSeaStateFromWeather,
  sampleOceanWaveHeightAndNormal,
} from '../world/unifiedWaterEngine';
import { buildMetrovaleCity } from '../world/metrovaleBuilder';
import { buildSunridgeHills } from '../world/sunridgeBuilder';
import { buildIronridgeIndustrialZone } from '../world/ironridgeBuilder';
import { ironridgeOperations } from '../world/ironridgeIndustrial';
import { buildParadiseBeach } from '../world/paradiseBeachBuilder';
import { paradiseBeachOperations } from '../world/paradiseBeach';
import { buildEvergreenForest } from '../world/evergreenForestBuilder';
import { evergreenForestOperations } from '../world/evergreenForest';
import { buildFrostpeakMountains } from '../world/frostpeakBuilder';
import { frostpeakOperations } from '../world/frostpeakMountains';
import { buildZenithLake } from '../world/zenithLakeBuilder';
import { zenithOperations } from '../world/zenithLake';
import { buildRiverviewTown } from '../world/riverviewBuilder';
import { riverviewOperations } from '../world/riverviewTown';
import { buildUrbanverseAirport } from '../world/airportBuilder';
import { airportOperations } from '../world/urbanverseAirport';
import { buildWestridgeCliffs } from '../world/westridgeBuilder';
import { WestridgeCliffsOperationsEngine } from '../world/westridgeCliffs';
import { buildOceanviewBay } from '../world/oceanviewBuilder';
import { OceanviewBayOperationsEngine } from '../world/oceanviewBay';
import { buildSilverSandsBeach } from '../world/silverSandsBuilder';
import { SilverSandsBeachOperationsEngine } from '../world/silverSandsBeach';
import { buildDreamlandEntertainment } from '../world/dreamlandBuilder';
import { DreamlandOperationsEngine } from '../world/dreamlandEntertainment';
import { buildGreenfieldFarms } from '../world/greenfieldBuilder';
import { GreenfieldFarmsOperationsEngine } from '../world/greenfieldFarms';
import { buildPortRoyaleHarbor } from '../world/portRoyaleBuilder';
import { PortRoyaleHarborOperationsEngine } from '../world/portRoyaleHarbor';
import { buildEasternFrontier } from '../world/easternFrontierBuilder';
import { EasternFrontierOperationsEngine } from '../world/easternFrontier';
import { HighwayOperationsEngine } from '../navigation/highwayNetwork';
import { LivingCityManager } from '../npcs/livingCityManager';
import { NPCSystemManager } from '../npcs/NPCSystem';
import {
  DEFAULT_PERSON_GLB_FILENAME,
  attachRocketboxAvatarToRig,
  buildStage3LivingCrowd,
  disposeGlbAvatarFromRig,
} from '../characters/rocketboxLoader';
import { AnimalManager } from '../environment/AnimalManager';
import { PoliceManager } from '../npcs/PoliceManager';
import { globalWeatherManager } from '../weather/WeatherManager';
import {
  createWeatherCloudCanopy,
  createWeatherPostProcessingPipeline,
} from '../weather/WeatherPostProcessing';
import { GTAO_DEBUG_KEY_CODE, type GtaoViewMode } from '../weather/gtaoConfig';
import { VOLUMETRIC_TOGGLE_KEY_CODE } from '../weather/volumetricLightPass';
import { COLOR_GRADE_TOGGLE_KEY_CODE } from '../weather/colorGradeLutPass';
import {
  bindColorGradeController,
  toggleColorGradeCompareOverlay,
} from '../weather/colorGradeBridge';
import { createTwinTowerWaterfall } from '../world/twinTowerWaterfall';
import { configureSharedWindowGlassMaterial } from '../world/reflectiveWindowGlass';
import {
  WorldMissionTriggerRenderer,
  findActiveMissionTriggerZone,
  inspectNearbyBuildingAccess,
} from '../missions/WorldMissionTriggers';
import {
  computeInventoryBonuses,
  findNearbyShopZone,
  isShopOpenAtHour,
} from '../shops/shopCatalog';
import { WorldStreamingManager } from '../world/WorldStreamingManager';
import { TerrainChunkManager } from '../world/TerrainChunkManager';
import { advanceTimeOfDay } from '../weather/WeatherManager';
import {
  RealisticEnvironmentDetailSystem,
  auditEnvironmentAll17Locations,
} from '../world/realisticEnvironmentSystem';
import {
  buildArchitecturalBuildingMesh,
  createDefaultArchitecturalMaterials,
  validateBuildingStructuresAll17Locations,
} from '../world/architecturalStructureSystem';
import {
  BuildingFacadeMaterialLibrary,
  auditBuildingFacadesAll17Locations,
} from '../world/buildingFacadeMaterialSystem';
import {
  BuildingInteriorStreamingManager,
  InteriorBuildingType,
  auditBuildingInteriorsPhase44,
  inferBuildingInteriorType,
} from '../world/buildingInteriorSystem';
import {
  TreeSpeciesStreamingSystem,
  auditTreeSpeciesPhase45,
} from '../world/treeSpeciesSystem';
import {
  BiomeVegetationStreamingSystem,
  auditBiomeVegetationPhase46,
} from '../world/biomeVegetationSystem';
import {
  UnifiedPbrMaterialLibrary,
  auditPbrMaterialsPhase47,
} from '../world/pbrMaterialSystem';
import {
  DynamicReflectionEnvironmentManager,
  GlobalLightingFrame,
  GlobalLightingRuntimeStats,
  INDOOR_LIGHTING_PROFILES,
  PHASE1_SUN_OFFSET,
  ReflectionBucketId,
  SKY_BLUE_SHADOW_GROUND_HEX,
  SKY_BLUE_SHADOW_HEMI_INTENSITY,
  SKY_BLUE_SHADOW_TINT_HEX,
  SUN_SHADOW_MAX_ELEVATION_DEG,
  SUN_SHADOW_MIN_ELEVATION_DEG,
  applyDualShadowConfigToSunLights,
  auditGlobalLightingPhase48,
  clampSunDirectionElevation,
  computeCameraFittedShadowFocus,
  computeGlobalLightingFrame,
  computeTexelSnappedShadowAnchor,
  installDualCascade3x3PcfShadowShader,
  resolveDualSunShadowConfig,
} from '../world/globalLightingSystem';
import {
  DynamicWeatherFrame,
  DynamicWeatherSimulationEngine,
  auditWeatherSimulationPhase49,
  computeSurfacePuddleAndRunoff,
  computeWeatherAudioTargets,
  evaluateActiveStormCell,
  isPointShelteredIndoors,
} from '../world/dynamicWeatherSimulation';
import {
  WorldAtmosphereController,
  auditWorldAtmospherePhase50,
} from '../world/worldAtmosphereSystem';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import {
  POLY_HAVEN_GOLDEN_HOUR_ENV_INTENSITY,
  POLY_HAVEN_GOLDEN_HOUR_EXPOSURE,
  POLY_HAVEN_GOLDEN_HOUR_HDRI_ID,
  POLY_HAVEN_GOLDEN_HOUR_HDRI_URL,
  POLY_HAVEN_GOLDEN_HOUR_SUN_COLOR_HEX,
  POLY_HAVEN_GOLDEN_HOUR_SUN_INTENSITY,
  PolyHavenHdriStats,
  findSunDirectionInEquirectangularHdr,
  sampleHorizonColorHexFromHdr,
} from '../world/polyHavenHdri';
import { createPolyHavenPbrSceneUpgrader } from '../world/polyHavenPbrLibrary';
import { runPhase79WorldIntegrationAudit } from '../world/worldIntegrationAuditPhase79';
import { runPhase80PhysicsValidation } from '../physics/physicsValidationPhase80';
import { runPhase81AiAndGameplayValidation } from '../npcs/aiAndGameplayValidationPhase81';
import { detectDeviceCapabilities, resolveExtendedQualityProfile } from './deviceCapabilitiesPhase82';
import { runPhase83PerformanceStressBenchmark } from './performanceStressPhase83';
import { safeReadLocalSaveWithRecovery } from '../saves/saveIntegrityPhase84';
import { runPhase85FinalReleaseAudit } from '../release/finalReleaseAuditPhase85';
import { firebaseManager } from '../../services/FirebaseManager';
import { ISLAND_SETTLEMENTS, sampleBiomeAndHeight } from '../world/islandGeography';
import { ISLAND_HIGHWAY_SEGMENTS } from '../navigation/GPSManager';
import { getVehicleById } from '../vehicles/vehicleCatalog';
import {
  findNearestViceBayInteractable,
  getBusStopDestination,
  getInteriorFloorElevationAt,
} from '../world/viceBayInteractions';
import {
  INTERIOR_FURNITURE_CATALOG,
  PHASE6_PROPERTY_DATABASE,
  RESIDENCE_WARDROBE_OUTFITS,
  createDefaultInteriorCustomization,
} from '../economy/PropertySystem';
import { inputHub } from './inputHub';
import { soundEngine } from '../audio/soundEngine';
import { disposeObject3DTree, resolveQualityProfile } from './PerformanceManager';
import { RailwaySimulationEngine, executeRailInteraction } from '../transport/railwayMetroNetwork';
import { RailwayVisualSystem } from '../transport/railwayMetroBuilder';
import { AviationATCManager, executeAviationInteraction } from '../transport/aviationNetwork';
import { AviationVisualSystem } from '../transport/aviationBuilder';
import { MarinePhysicsAndTrafficEngine, executeMarineInteraction } from '../transport/marineNetwork';
import { MarineVisualSystem } from '../transport/marineBuilder';
import { PublicTransportVisualSystem } from '../transport/publicTransportBuilder';
import { globalPublicTransportEngine } from '../transport/publicTransportNetwork';
import { globalCoordinatedTraffic } from '../navigation/coordinatedTrafficManager';
import {
  ANIMAL_SPECIES_CATALOG,
  TOTAL_WILDLIFE_ANIMALS,
} from '../wildlife/AnimalSpeciesCatalog';
import { sharedWildlifeAssetCache } from '../wildlife/AnimalModels';
import { ANIMAL_ANIMATION_CLIPS } from '../wildlife/AnimalAnimations';
import {
  URBANVERSE_HABITATS,
  URBANVERSE_MIGRATION_ROUTES,
  validateSpeciesCompatibilityMatrix,
} from '../wildlife/AnimalHabitatsAndMigration';

// Pre-allocated scratch vectors to ensure zero GC inside the render loop
const _camTarget = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _forwardVec = new THREE.Vector3();
const _rightVec = new THREE.Vector3();
const _skyColorNight = new THREE.Color(0x050b18);
const _skyColorSunset = new THREE.Color(0xea8b52);
const _skyColorDay = new THREE.Color(0x60a5fa);
const _curSkyColor = new THREE.Color();
const _sunColorDay = new THREE.Color(0xfffbeb);
const _sunColorSunset = new THREE.Color(0xfdba74);
const _sunColorNight = new THREE.Color(0x64748b);
const _targetSunColor = new THREE.Color();
const _hemiSkyDay = new THREE.Color(0xbae6fd);
const _hemiSkyNight = new THREE.Color(0x162238);
const _hemiGroundDay = new THREE.Color(0x3b4450);
const _hemiGroundNight = new THREE.Color(0x060913);
const _targetHemiSky = new THREE.Color();
const _camFwdDir = new THREE.Vector3();
const _targetHemiGround = new THREE.Color();

export const UrbanverseCanvas: React.FC = () => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // 1. Detect software WebGL (SwiftShader / llvmpipe) per Three.js skill rules
    const isSoftwareGl = (() => {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    // 2. Initialize WebGLRenderer once (Phase 1: AA on, DPR <= 2, sRGB, ACES filmic exposure 0.8, soft PCF shadows)
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.8;
    renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight
    );
    const forceShadows =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('shadows') === '1';
    const forceSunRays =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('sunrays') === '1';
    installDualCascade3x3PcfShadowShader();

    renderer.setPixelRatio(isSoftwareGl ? 0.75 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = forceShadows || !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap; // Three.js r187 removed PCFSoftShadowMap; PCFShadowMap is the soft PCF implementation

    renderer.domElement.style.touchAction = 'none';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // 3. Initialize Scene, Dynamic PMREM Reflection Environment, World Atmosphere & Physically Coherent Lighting Rig
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xb4cbe4);
    scene.fog = new THREE.Fog(0xb4cbe4, 95, 330);

    const reflectionEnvManager = new DynamicReflectionEnvironmentManager(renderer);
    let lastReflectionBucket: ReflectionBucketId = 'morning_golden';
    const initialEnvTexture = reflectionEnvManager.getEnvironmentTexture('morning_golden');
    let sharedWindowGlassMatRef: THREE.MeshStandardMaterial | null = null;
    if (initialEnvTexture) {
      scene.environment = initialEnvTexture;
    }
    scene.environmentIntensity = 0.78;

    const worldAtmosphere = new WorldAtmosphereController(scene);
    let polyHavenDisposed = false;
    let goldenHdriActive = false;
    let goldenHdrTex: THREE.DataTexture | null = null;
    let goldenEnvRT: THREE.WebGLRenderTarget | null = null;
    let goldenHorizonColor = 0xd4b292;
    const goldenSunDir = { x: 0.78, y: 0.28, z: 0.56 };
    const goldenHdriStats: PolyHavenHdriStats = {
      assetId: POLY_HAVEN_GOLDEN_HOUR_HDRI_ID,
      url: POLY_HAVEN_GOLDEN_HOUR_HDRI_URL,
      loaded: false,
      width: 0,
      height: 0,
      mapping: 'EquirectangularReflectionMapping',
      exposure: POLY_HAVEN_GOLDEN_HOUR_EXPOSURE,
      environmentIntensity: POLY_HAVEN_GOLDEN_HOUR_ENV_INTENSITY,
      sunColorHex: `#${POLY_HAVEN_GOLDEN_HOUR_SUN_COLOR_HEX.toString(16).padStart(6, '0')}`,
      sunIntensity: POLY_HAVEN_GOLDEN_HOUR_SUN_INTENSITY,
      sunDirection: null,
      sunElevationDeg: null,
      sunAzimuthDeg: null,
      peakLuminance: null,
      horizonColorHex: null,
      error: null,
    };

    const hdrLoader = new HDRLoader();
    hdrLoader.setDataType(THREE.FloatType);
    hdrLoader.setCrossOrigin('anonymous');
    hdrLoader.load(
      POLY_HAVEN_GOLDEN_HOUR_HDRI_URL,
      (loadedTex) => {
        if (polyHavenDisposed) {
          loadedTex.dispose();
          return;
        }
        try {
          loadedTex.mapping = THREE.EquirectangularReflectionMapping;
          loadedTex.needsUpdate = true;

          const imgData = loadedTex.image as {
            data: Float32Array;
            width: number;
            height: number;
          };
          const width = imgData?.width || 0;
          const height = imgData?.height || 0;

          if (imgData?.data && width > 0 && height > 0) {
            const detected = findSunDirectionInEquirectangularHdr(
              imgData.data,
              width,
              height,
              loadedTex.flipY
            );
            const safeY = Math.max(0.11, detected.direction.y);
            const normLen = Math.hypot(detected.direction.x, safeY, detected.direction.z) || 1;
            goldenSunDir.x = detected.direction.x / normLen;
            goldenSunDir.y = safeY / normLen;
            goldenSunDir.z = detected.direction.z / normLen;

            goldenHorizonColor = sampleHorizonColorHexFromHdr(
              imgData.data,
              width,
              height,
              loadedTex.flipY
            );

            goldenHdriStats.width = width;
            goldenHdriStats.height = height;
            goldenHdriStats.sunDirection = {
              x: Number(detected.direction.x.toFixed(4)),
              y: Number(detected.direction.y.toFixed(4)),
              z: Number(detected.direction.z.toFixed(4)),
            };
            goldenHdriStats.sunElevationDeg = Number(detected.elevationDeg.toFixed(2));
            goldenHdriStats.sunAzimuthDeg = Number(detected.azimuthDeg.toFixed(2));
            goldenHdriStats.peakLuminance = Number(detected.peakLuminance.toFixed(2));
            goldenHdriStats.horizonColorHex = `#${goldenHorizonColor.toString(16).padStart(6, '0')}`;
          }

          const pmrem = new THREE.PMREMGenerator(renderer);
          pmrem.compileEquirectangularShader();
          const nextEnvRT = pmrem.fromEquirectangular(loadedTex);
          pmrem.dispose();

          if (polyHavenDisposed) {
            nextEnvRT.dispose();
            loadedTex.dispose();
            return;
          }

          goldenHdrTex = loadedTex;
          setSharedPenthouseHdri(loadedTex);
          goldenEnvRT = nextEnvRT;
          scene.background = loadedTex;
          scene.environment = nextEnvRT.texture;
          if (sharedWindowGlassMatRef) {
            sharedWindowGlassMatRef.envMap = nextEnvRT.texture;
            sharedWindowGlassMatRef.needsUpdate = true;
          }
          scene.environmentIntensity = POLY_HAVEN_GOLDEN_HOUR_ENV_INTENSITY;
          renderer.toneMapping = THREE.ACESFilmicToneMapping;
          renderer.toneMappingExposure = POLY_HAVEN_GOLDEN_HOUR_EXPOSURE;
          sunLight.color.setHex(POLY_HAVEN_GOLDEN_HOUR_SUN_COLOR_HEX);
          sunLight.intensity = POLY_HAVEN_GOLDEN_HOUR_SUN_INTENSITY;
          const sunArm = Math.hypot(PHASE1_SUN_OFFSET.x, PHASE1_SUN_OFFSET.y, PHASE1_SUN_OFFSET.z) || 38;
          sunLight.position.set(
            sunLight.target.position.x + goldenSunDir.x * sunArm,
            sunLight.target.position.y + goldenSunDir.y * sunArm,
            sunLight.target.position.z + goldenSunDir.z * sunArm
          );
          hemiLight.color.setHex(SKY_BLUE_SHADOW_TINT_HEX);
          hemiLight.groundColor.setHex(SKY_BLUE_SHADOW_GROUND_HEX);
          hemiLight.intensity = SKY_BLUE_SHADOW_HEMI_INTENSITY;
          if (scene.fog instanceof THREE.Fog || scene.fog instanceof THREE.FogExp2) {
            scene.fog.color.setHex(goldenHorizonColor);
          }
          worldAtmosphere.setSkyDomeVisible(false);
          goldenHdriActive = true;
          goldenHdriStats.loaded = true;
        } catch (err) {
          loadedTex.dispose();
          goldenHdriStats.error = err instanceof Error ? err.message : String(err);
        }
      },
      undefined,
      (err) => {
        goldenHdriStats.error = err instanceof Error ? err.message : String(err);
      }
    );
    const dynamicWeatherEngine = new DynamicWeatherSimulationEngine();
    let currentDualShadowConfig = resolveDualSunShadowConfig(
      'High',
      isSoftwareGl,
      false,
      forceShadows
    );
    let currentShadowConfig = currentDualShadowConfig.near;
    let lastInsideBuildingName: string | null = null;
    let lastIndoorBuildingType: InteriorBuildingType | null = null;
    let latestLightingFrame: GlobalLightingFrame = computeGlobalLightingFrame({
      worldHour: 7.18,
      cloudCoverage: 0.14,
      rainIntensity: 0,
      fogDensityNorm: 0.05,
    });
    const initSunLen = Math.hypot(PHASE1_SUN_OFFSET.x, PHASE1_SUN_OFFSET.y, PHASE1_SUN_OFFSET.z) || 1;
    const latestSunDir = {
      x: PHASE1_SUN_OFFSET.x / initSunLen,
      y: PHASE1_SUN_OFFSET.y / initSunLen,
      z: PHASE1_SUN_OFFSET.z / initSunLen,
    };
    let latestWeatherFrame: DynamicWeatherFrame = dynamicWeatherEngine.step({
      dt: 0.016,
      elapsedSec: 0,
      worldX: 0,
      worldZ: 14,
      elevationM: 0,
      worldHour: 12.5,
      daySeed: 1,
      season: 'summer',
      userWeatherState: 'clear',
      insideBuildingName: null,
      isMobileOrSoftwareGl: isSoftwareGl,
      maxRainParticlesCap: 200,
    });

    const camera = new THREE.PerspectiveCamera(
      STAGE1_CAMERA_FOV,
      (container.clientWidth || window.innerWidth) /
        (container.clientHeight || window.innerHeight),
      0.2,
      600
    );
    camera.position.set(0, 4.5, 22);
    // Main camera renders both default scene layer (0) and small props excluded from lagoon mirror (1)
    camera.layers.enable(LAGOON_REFLECTION_EXCLUDED_LAYER);

    const hemiLight = new THREE.HemisphereLight(
      SKY_BLUE_SHADOW_TINT_HEX,
      SKY_BLUE_SHADOW_GROUND_HEX,
      SKY_BLUE_SHADOW_HEMI_INTENSITY
    );
    hemiLight.position.set(0, 60, 0);
    scene.add(hemiLight);

    // Dual-cascade sun shadow rig (scene > 500 m): 4096x4096 near + 4096x4096 wide,
    // bias -0.00025, anti-stripe normalBias, sun at 17.6° elevation, single sun pass via patched loop
    const sunLight = new THREE.DirectionalLight(0xffdcae, 2.4);
    sunLight.position.set(PHASE1_SUN_OFFSET.x, PHASE1_SUN_OFFSET.y, PHASE1_SUN_OFFSET.z + 14);
    const sunLightWide = new THREE.DirectionalLight(0xffdcae, 1.0);
    sunLightWide.position.set(240, 84, 120);
    applyDualShadowConfigToSunLights(sunLight, sunLightWide, renderer, currentDualShadowConfig);
    scene.add(sunLight);
    scene.add(sunLight.target);
    scene.add(sunLightWide);
    scene.add(sunLightWide.target);

    // Pooled warm interior ceiling light fixture (physical decay=2, tight 16m radius, active ONLY indoors)
    const interiorPointLight = new THREE.PointLight(0xfef3c7, 0, 16, 2);
    interiorPointLight.position.set(0, 5.6, 0);
    scene.add(interiorPointLight);

    // 1 pooled local streetlamp pool light (non-shadow-casting, snaps to nearest streetlamp at dusk/night)
    const streetPoolLight = new THREE.PointLight(0xffedd5, 0, 22, 2);
    streetPoolLight.position.set(0, 6.6, 0);
    scene.add(streetPoolLight);

    // 1 pooled vehicle headlight spotlight (non-shadow-casting, illuminates road ahead when headlights are ON)
    const vehicleHeadlightSpot = new THREE.SpotLight(0xf8fafc, 0, 42, Math.PI / 4.8, 0.55, 1.8);
    vehicleHeadlightSpot.position.set(0, 1.0, 0);
    scene.add(vehicleHeadlightSpot);
    scene.add(vehicleHeadlightSpot.target);

    // 1 pooled crimson brake-light road-bounce point light (non-shadow-casting, 0 when unlit during clear day)
    const brakeRoadPointLight = new THREE.PointLight(0xff1a24, 0, 12, 2);
    brakeRoadPointLight.position.set(0, 0.52, -2.6);
    scene.add(brakeRoadPointLight);

    // Real-time planar street mirror reflection overlay (sharp puddles + anisotropic blurry damp asphalt)
    const planarRoadReflections = createPlanarRoadReflectionSystem(
      scene,
      isSoftwareGl && !forceShadows
    );

    // 4. Build Vice Bay Starter District, 2,050+ km² Terrain Chunks, 600,000 Living NPCs, 200,000 Animals, Police, Mission Triggers & Vehicle
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const terrainChunkManager = new TerrainChunkManager(scene);
    terrainChunkManager.update(0, 14, isSoftwareGl);
    const environmentDetails = new RealisticEnvironmentDetailSystem(scene);
    environmentDetails.update(0, 14, isSoftwareGl, groundHeightAt);
    const facadeLibrary = new BuildingFacadeMaterialLibrary();
    const viceBayArchMats = createDefaultArchitecturalMaterials();
    sharedWindowGlassMatRef = configureSharedWindowGlassMaterial(
      viceBayArchMats.glassMat,
      scene.environment
    );
    viceBayArchMats.wallMat.dispose();
    viceBayArchMats.wallMat = facadeLibrary.getFacadeMaterial({
      locationId: 'vice_bay_city',
      style: 'mixed_material',
      weathering: 'maintained',
      lod: isSoftwareGl ? 'low' : 'high',
      maxAnisotropy: maxAniso,
    });
    const coastalArchPavilion = buildArchitecturalBuildingMesh(
      {
        id: 'vice_bay_promenade_pavilion',
        name: 'Vice Bay Coastal Architecture Pavilion',
        locationId: 'vice_bay_city',
        category: 'commercial',
        shape: 'l_shaped',
        roof: 'terrace',
        position: { x: 46, y: 0, z: -42 },
        rotationY: -Math.PI * 0.5,
        widthM: 14,
        depthM: 10,
        floors: 3,
        floorHeightM: 3.6,
        foundationHeightM: 0.42,
        foundationSinkM: 0.6,
        wallThicknessM: 0.34,
        hasBalconies: true,
        hasEntranceCanopy: true,
        hasAccessibleRamp: true,
        hasExteriorStaircase: false,
        hasRooftopMechanical: true,
        entranceSide: 'south',
        entranceWidthM: 2.4,
        entranceHeightM: 2.75,
        enterableCompatible: true,
      },
      viceBayArchMats
    );
    scene.add(coastalArchPavilion.lod);
    const interiorStreaming = new BuildingInteriorStreamingManager(scene);
    interiorStreaming.update(0, 14, isSoftwareGl);
    const treeSpeciesSystem = new TreeSpeciesStreamingSystem(scene);
    treeSpeciesSystem.update(0, 14, 0, 0.25, 'summer', isSoftwareGl, groundHeightAt);
    const biomeVegetationSystem = new BiomeVegetationStreamingSystem(scene);
    biomeVegetationSystem.update(0, 14, 0, 0.25, 0, isSoftwareGl, groundHeightAt);
    const unifiedPbrLibrary = new UnifiedPbrMaterialLibrary();
    const highwayAsphaltPbr = unifiedPbrLibrary.getMaterial('road_asphalt_highway', {
      lod: isSoftwareGl ? 'low' : 'high',
      maxAnisotropy: maxAniso,
    });
    const viceBay = buildViceBayDistrict(scene, maxAniso);
    const waterQualityTier = computeWaterQualityTier(isSoftwareGl, window.innerWidth < 768);
    const initialDeviceCaps = detectDeviceCapabilities({
      rendererString: isSoftwareGl ? 'SwiftShader Software WebGL' : 'Hardware WebGL',
    });
    const isPhoneDevice = () => {
      const cur = useGameStore.getState();
      return initialDeviceCaps.formFactor === 'phone' || cur.selectedPlatform === 'mobile';
    };
    const unifiedOceanShader = createUnifiedOceanShaderMaterial(waterQualityTier);
    const lagoonPlanarReflection = createLagoonPlanarReflectionPass(
      isPhoneDevice(),
      unifiedOceanShader
    );
    const twinTowerWaterfall = createTwinTowerWaterfall({
      isPhone: isPhoneDevice(),
      maxAnisotropy: maxAniso,
      sharedGlassMaterial: viceBayArchMats.glassMat,
    });
    scene.add(twinTowerWaterfall.group);
    const prevViceBayOceanMat = viceBay.waterMesh.material;
    viceBay.waterMesh.material = unifiedOceanShader.material;
    viceBay.waterMesh.receiveShadow = true;
    if (prevViceBayOceanMat instanceof THREE.Material) {
      prevViceBayOceanMat.dispose();
    }
    terrainChunkManager.setOceanMaterial(unifiedOceanShader.material);
    const lagoonHiddenObjects: THREE.Object3D[] = [
      viceBay.waterMesh,
      viceBay.shorelineFoamMesh,
      terrainChunkManager.getOceanMesh(),
      planarRoadReflections.group,
    ];
    const waterDisturbances = new UnifiedWaterDisturbanceRegistry();
    const oceanSunDirVec = new THREE.Vector3(0.45, 0.72, 0.38).normalize();
    const oceanMoonDirVec = new THREE.Vector3(-0.45, 0.55, -0.35).normalize();
    const oceanSunColor = new THREE.Color(0xfffbeb);
    const oceanSkyColor = new THREE.Color(0x7dd3fc);
    const oceanHorizonColor = new THREE.Color(0xb4cbe4);
    if (highwayAsphaltPbr.normalMap && !viceBay.roadMaterial.normalMap) {
      viceBay.roadMaterial.normalMap = highwayAsphaltPbr.normalMap;
      viceBay.roadMaterial.normalScale.set(0.55, 0.55);
      viceBay.roadMaterial.needsUpdate = true;
    }
    const metrovaleCity = buildMetrovaleCity(scene, maxAniso);
    const sunridgeHills = buildSunridgeHills(scene, maxAniso);
    const ironridgeZone = buildIronridgeIndustrialZone(scene, maxAniso);
    const paradiseBeach = buildParadiseBeach(scene, maxAniso);
    const evergreenForest = buildEvergreenForest(scene, maxAniso);
    const frostpeakMountains = buildFrostpeakMountains(scene, maxAniso);
    const cachedTrafficSignals = [
      ...viceBay.trafficSignals,
      ...metrovaleCity.trafficSignals,
      ...sunridgeHills.trafficSignals,
      ...ironridgeZone.trafficSignals,
      ...paradiseBeach.trafficSignals,
      ...evergreenForest.trafficSignals,
      ...frostpeakMountains.trafficSignals,
    ];
    const zenithLake = buildZenithLake();
    scene.add(zenithLake.group);
    const riverviewTown = buildRiverviewTown();
    scene.add(riverviewTown.group);
    const urbanverseAirport = buildUrbanverseAirport();
    scene.add(urbanverseAirport.group);
    const westridgeCliffs = buildWestridgeCliffs();
    scene.add(westridgeCliffs.group);
    const westridgeOps = new WestridgeCliffsOperationsEngine();
    const oceanviewBay = buildOceanviewBay();
    scene.add(oceanviewBay.group);
    const oceanviewOps = new OceanviewBayOperationsEngine();
    const silverSandsBeach = buildSilverSandsBeach();
    scene.add(silverSandsBeach.group);
    const silverSandsOps = new SilverSandsBeachOperationsEngine();
    const dreamlandEntertainment = buildDreamlandEntertainment();
    scene.add(dreamlandEntertainment.group);
    const dreamlandOps = new DreamlandOperationsEngine();
    const greenfieldFarms = buildGreenfieldFarms();
    scene.add(greenfieldFarms.group);
    const greenfieldOps = new GreenfieldFarmsOperationsEngine();
    const portRoyaleHarbor = buildPortRoyaleHarbor();
    scene.add(portRoyaleHarbor.group);
    const portRoyaleOps = new PortRoyaleHarborOperationsEngine();
    const easternFrontier = buildEasternFrontier();
    scene.add(easternFrontier.group);
    const easternFrontierOps = new EasternFrontierOperationsEngine();
    const highwayOps = new HighwayOperationsEngine();
    const railwayEngine = new RailwaySimulationEngine();
    const railwayVisuals = new RailwayVisualSystem(scene);
    const aviationAtc = new AviationATCManager();
    const aviationVisuals = new AviationVisualSystem(scene);
    const marineEngine = new MarinePhysicsAndTrafficEngine();
    const marineVisuals = new MarineVisualSystem(scene);
    const publicTransportVisuals = new PublicTransportVisualSystem(scene, globalPublicTransportEngine);
    const livingCity = new LivingCityManager(scene);
    const npcSystem = new NPCSystemManager(scene, isSoftwareGl ? 6 : 12);
    const stage3Crowd = buildStage3LivingCrowd(scene);
    const stage5World = buildStage5BuildingsAndShops(maxAniso);
    scene.add(stage5World.group);
    const stage5WallBoxes = getStage5WallColliders();
    const stage6Nature = buildStage6NatureAndStreetDetail(maxAniso, isSoftwareGl);
    scene.add(stage6Nature.group);
    const stage7LampPools = createStreetLampGroundPools(STAGE6_LAMP_COORDS);
    scene.add(stage7LampPools.group);
    const wetSplashSpray = createWetSplashAndSpraySystem(scene, isSoftwareGl);
    if (npcSystem.megaPopulation) {
      npcSystem.megaPopulation.simulation.importPersistentDeltas(useGameStore.getState().megaNpcDeltas);
    }
    const npcEcosystem = getUrbanverseNpcEcosystem();
    npcEcosystem.loadFromLocalStorageOnce();
    const animalManager = new AnimalManager(scene, isSoftwareGl);
    animalManager.wildlife.simulation.importPersistentDeltas(useGameStore.getState().wildlifeDeltas);
    const policeManager = new PoliceManager(scene);
    const missionTriggerRenderer = new WorldMissionTriggerRenderer(scene);
    const worldStreaming = new WorldStreamingManager(scene);

    const phoenixRig = createCharacterRig('phoenix');
    const celesteRig = createCharacterRig('celeste');
    scene.add(phoenixRig.root);
    scene.add(celesteRig.root);

    let glbMountDisposed = false;
    // Equip both main playable characters with real MIT-licensed Microsoft Rocketbox GLBs
    // keeping their natural photographic textures and refined PBR roughness untouched.
    void attachRocketboxAvatarToRig(
      phoenixRig,
      false,
      phoenixRig.appearance.outfit.upperColorHex,
      phoenixRig.appearance.outfit.lowerColorHex,
      'business_male_01.glb',
      () => glbMountDisposed,
      { isHero: true }
    );
    void attachRocketboxAvatarToRig(
      celesteRig,
      true,
      celesteRig.appearance.outfit.upperColorHex,
      celesteRig.appearance.outfit.lowerColorHex,
      'female_adult_01.glb',
      () => glbMountDisposed,
      { isHero: true }
    );

    const initialVehicleSpec =
      GARAGE_VEHICLES.find((v) => v.id === useGameStore.getState().selectedVehicleId) ||
      GARAGE_VEHICLES[0];
    const sportsCar = createSportsCarRig(
      initialVehicleSpec.colorHex,
      initialVehicleSpec.accentHex,
      isSoftwareGl
    );
    sportsCar.applyVehicleCategory(
      initialVehicleSpec.category,
      initialVehicleSpec.colorHex,
      initialVehicleSpec.accentHex
    );
    scene.add(sportsCar.root);

    // Load one shared car GLB once and reuse clones across player car and traffic sedans.
    void attachCarConceptGlbToSportsCar(
      sportsCar,
      new THREE.Color(initialVehicleSpec.colorHex).getHex(),
      () => glbMountDisposed
    );

    // Persistent World Parked Vehicle Fleet Meshes (16 classes across Vice Bay parking bays & Marina slip)
    const parkedFleetGroup = new THREE.Group();
    parkedFleetGroup.name = 'persistent_world_vehicle_fleet';
    scene.add(parkedFleetGroup);
    const parkedVehicleMeshes = new Map<string, THREE.Group>();
    for (const rec of useGameStore.getState().persistentVehicleFleet) {
      const spec = GARAGE_VEHICLES.find((v) => v.id === rec.specId) ?? GARAGE_VEHICLES[0];
      const variant =
        spec.category === 'Taxi'
          ? 'taxi'
          : spec.category === 'Emergency Vehicle'
            ? 'emergency'
            : spec.category === 'SUV' || spec.category === 'Off-Road Vehicle' || spec.category === 'Pickup Truck'
              ? 'suv'
              : spec.category === 'Van' || spec.category === 'Delivery Truck' || spec.category === 'Bus'
                ? 'van'
                : 'sedan';
      const mesh = createCivilianTrafficCar(
        new THREE.Color(rec.customization.paintHex).getHex(),
        variant
      );
      mesh.position.set(rec.x, rec.y, rec.z);
      mesh.rotation.y = rec.heading;
      mesh.visible = rec.specId !== initialVehicleSpec.id;
      parkedFleetGroup.add(mesh);
      parkedVehicleMeshes.set(rec.specId, mesh);
    }

    // Interactive 3D Showroom Display Vehicles (Vice Bay Apex Showroom & Regional Showrooms)
    const showroomDisplayGroup = new THREE.Group();
    showroomDisplayGroup.name = 'urbanverse_3d_showroom_vehicles';
    scene.add(showroomDisplayGroup);
    const showroomBayMeshes: Array<{
      bay: (typeof SHOWROOM_DISPLAY_BAYS)[number];
      root: THREE.Group;
      dispose: () => void;
    }> = [];
    for (const bay of SHOWROOM_DISPLAY_BAYS) {
      const baySpec = GARAGE_VEHICLES.find((v) => v.id === bay.specId) ?? GARAGE_VEHICLES[0];
      const bayRig = createSportsCarRig(baySpec.colorHex, baySpec.accentHex, true);
      bayRig.applyVehicleCategory(baySpec.category, baySpec.colorHex, baySpec.accentHex);
      const bayY = bay.isIndoor ? 0.16 : groundHeightAt(bay.x, bay.z);
      bayRig.root.position.set(bay.x, bayY, bay.z);
      bayRig.root.rotation.y = bay.heading;
      bayRig.root.visible = bay.showroomId === 'showroom_apex_vice_bay';
      showroomDisplayGroup.add(bayRig.root);
      showroomBayMeshes.push({ bay, root: bayRig.root, dispose: () => bayRig.dispose() });
    }
    const vehicleLightsState = createDefaultLightingControlState();
    const dynamicColliders: DynamicObstacleCollider[] = [];
    const actorSpatialGrid = new SpatialHashGrid2D<DynamicObstacleCollider>(4.5);
    const envAndNpcSpatialColliders: DynamicObstacleCollider[] = [];
    const candidateEnterableVehicles: VehicleInteractablePose[] = [];
    const playerLocomotion = new CharacterLocomotionController();
    const vehicleEntryExitCtrl = new VehicleEntryExitController();

    // Phase 6: 3D For-Sale Signs, Property Information Boards, Real-Estate Office Kiosk & Customisable Residence Furniture
    const realEstateWorldGroup = new THREE.Group();
    scene.add(realEstateWorldGroup);
    const propertySignMaterials = new Map<string, THREE.MeshStandardMaterial>();
    const signPostGeo = new THREE.CylinderGeometry(0.055, 0.065, 2.2, 8);
    const signArmGeo = new THREE.BoxGeometry(1.15, 0.08, 0.08);
    const signPlaqueGeo = new THREE.BoxGeometry(1.02, 0.68, 0.06);
    const signPostMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.35,
      metalness: 0.4,
    });

    for (const prop of PHASE6_PROPERTY_DATABASE) {
      const signGroup = new THREE.Group();
      signGroup.position.set(prop.forSaleSignPos.x, prop.forSaleSignPos.y, prop.forSaleSignPos.z);

      const post = new THREE.Mesh(signPostGeo, signPostMat);
      post.position.set(-0.45, 1.1, 0);
      post.castShadow = true;
      signGroup.add(post);

      const arm = new THREE.Mesh(signArmGeo, signPostMat);
      arm.position.set(0.05, 2.12, 0);
      signGroup.add(arm);

      const plaqueMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xd97706,
        emissiveIntensity: 0.32,
        roughness: 0.3,
        metalness: 0.2,
      });
      const plaque = new THREE.Mesh(signPlaqueGeo, plaqueMat);
      plaque.position.set(0.08, 1.68, 0);
      plaque.castShadow = true;
      signGroup.add(plaque);

      propertySignMaterials.set(prop.id, plaqueMat);
      realEstateWorldGroup.add(signGroup);
    }

    // Central Real-Estate Office Kiosk & Property Registry Board at (-14, 0, -16)
    const reOfficeGroup = new THREE.Group();
    reOfficeGroup.position.set(-14, 0, -16);
    const kioskBase = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 1.1, 1.1),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.5 })
    );
    kioskBase.position.y = 0.55;
    reOfficeGroup.add(kioskBase);
    const kioskBoard = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 1.35, 0.14),
      new THREE.MeshStandardMaterial({
        color: 0x0284c7,
        emissive: 0x0369a1,
        emissiveIntensity: 0.45,
        roughness: 0.25,
      })
    );
    kioskBoard.position.set(0, 1.85, -0.35);
    reOfficeGroup.add(kioskBoard);
    realEstateWorldGroup.add(reOfficeGroup);

    // Customisable Personal Residence Interior Meshes inside Veridian Lofts & Aethelgard Penthouse
    const customSofaMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.48,
      metalness: 0.1,
    });
    const customLightingMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfef08a,
      emissiveIntensity: 0.65,
      roughness: 0.2,
    });
    const customArtMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      roughness: 0.25,
      metalness: 0.65,
    });
    const customWorkstationMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.35,
      metalness: 0.4,
    });

    // Veridian Lofts Master Bed (-51.5, 0, -15.5), Wardrobe (-43.5, 0, -15.5), Safe (-43.5, 0, -24.5), Custom Sofa (-49.5, 0, -20), Custom Art & Workstation
    const veridianBed = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.55, 2.5),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 })
    );
    veridianBed.position.set(-51.5, 0.28, -15.5);
    realEstateWorldGroup.add(veridianBed);

    const veridianWardrobe = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 2.3, 0.75),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.3 })
    );
    veridianWardrobe.position.set(-43.5, 1.15, -15.5);
    realEstateWorldGroup.add(veridianWardrobe);

    const veridianSafe = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 1.15, 0.85),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25, metalness: 0.85 })
    );
    veridianSafe.position.set(-43.5, 0.58, -24.5);
    realEstateWorldGroup.add(veridianSafe);

    const veridianCustomSofa = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.78, 2.8),
      customSofaMat
    );
    veridianCustomSofa.position.set(-49.5, 0.39, -20);
    realEstateWorldGroup.add(veridianCustomSofa);

    const veridianCustomArt = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.55, 0),
      customArtMat
    );
    veridianCustomArt.position.set(-47.2, 1.35, -20);
    realEstateWorldGroup.add(veridianCustomArt);

    const veridianCustomLight = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.55, 0.22, 12),
      customLightingMat
    );
    veridianCustomLight.position.set(-47.5, 3.45, -20);
    realEstateWorldGroup.add(veridianCustomLight);

    const veridianCustomWorkstation = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.82, 0.9),
      customWorkstationMat
    );
    veridianCustomWorkstation.position.set(-46.8, 0.41, -24.5);
    realEstateWorldGroup.add(veridianCustomWorkstation);

    // Zero-GC Pooled Precipitation Particle System (Rain Streaks & Winter Snowflakes)
    const maxRainCount = 280;
    const rainGeo = new THREE.BoxGeometry(0.035, 0.85, 0.035);
    const rainMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.52,
    });
    const rainInst = new THREE.InstancedMesh(rainGeo, rainMat, maxRainCount);
    rainInst.visible = false;
    rainInst.frustumCulled = false;
    scene.add(rainInst);
    const rainPositions = new Float32Array(maxRainCount * 3);
    const rainDummy = new THREE.Object3D();
    for (let i = 0; i < maxRainCount; i++) {
      rainPositions[i * 3] = (Math.random() - 0.5) * 52;
      rainPositions[i * 3 + 1] = Math.random() * 22;
      rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 52;
    }

    // Environmental Post-Processing Pipeline (Bloom + Weather Color Grading + Rain Mist) & Cloud Canopy
    const weatherPostFX = createWeatherPostProcessingPipeline(
      renderer,
      scene,
      camera,
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight,
      isSoftwareGl && !forceSunRays
    );
    bindColorGradeController({
      toggleCompare: () => weatherPostFX.toggleColorGradeCompare(),
      setCompare: (opts) => weatherPostFX.setColorGradeCompare(opts),
      getStats: () => weatherPostFX.getColorGradeStats(),
    });
    const weatherCloudCanopy = createWeatherCloudCanopy(scene);

    // Phase 2 shadow & reflection audit:
    //  - People, cars, tyres, trees, poles, buildings cast shadows; ground, roads, pavements, walls receive shadows
    //  - Very small non-instanced objects (< 0.22 m radius) do NOT cast shadows
    //  - alphaTest materials (leaves, fences) receive matching customDepthMaterial for shaped shadows
    //  - Glossy surfaces (paint, glass, water, metal) show sky reflections; asphalt, cloth, walls stay mostly matte
    const autoAlphaDepthMatCache = new Map<string, THREE.MeshDepthMaterial>();
    const ensureAlphaCutoutDepthMaterial = (obj: THREE.Mesh, mat: THREE.Material) => {
      if (obj.customDepthMaterial || !(mat.alphaTest > 0)) return;
      const std = mat as THREE.MeshStandardMaterial;
      if (!std.map && !std.alphaMap) return;
      let depthMat = autoAlphaDepthMatCache.get(std.uuid);
      if (!depthMat) {
        depthMat = new THREE.MeshDepthMaterial({
          depthPacking: THREE.RGBADepthPacking,
          map: std.map ?? undefined,
          alphaMap: std.alphaMap ?? undefined,
          alphaTest: std.alphaTest,
          side: std.side,
        });
        autoAlphaDepthMatCache.set(std.uuid, depthMat);
      }
      obj.customDepthMaterial = depthMat;
    };

    const isVerySmallMesh = (obj: THREE.Mesh): boolean => {
      if (obj instanceof THREE.InstancedMesh) return false;
      const geo = obj.geometry;
      if (!geo) return true;
      if (!geo.boundingSphere) geo.computeBoundingSphere();
      const baseR = geo.boundingSphere?.radius ?? 0;
      const maxScale = Math.max(Math.abs(obj.scale.x), Math.abs(obj.scale.y), Math.abs(obj.scale.z));
      return baseR * maxScale < 0.22;
    };

    const ensureShadows = (root: THREE.Object3D, cast: boolean, receive: boolean) => {
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
          if (!mat || mat instanceof THREE.MeshBasicMaterial || mat instanceof THREE.ShaderMaterial) return;
          ensureAlphaCutoutDepthMaterial(obj, mat);
          if (cast && !isVerySmallMesh(obj)) obj.castShadow = true;
          if (receive) obj.receiveShadow = true;
        }
      });
    };
    ensureShadows(phoenixRig.root, true, true);
    ensureShadows(celesteRig.root, true, true);
    ensureShadows(sportsCar.root, true, true);
    ensureShadows(parkedFleetGroup, true, true);
    ensureShadows(stage5World.group, true, true);
    ensureShadows(stage6Nature.group, true, true);

    // Upgrade flat-color scene materials to real 2K CC0 Poly Haven PBR (colour + roughness),
    // with pale stone on bridges (2 m/tile), bark & leaves on trees, soil on banks,
    // SRGBColorSpace on colour maps only, RepeatWrapping, and anisotropy 8.
    const polyHavenPbrUpgrader = createPolyHavenPbrSceneUpgrader(maxAniso);
    terrainChunkManager.applyPolyHavenPbrMaterials(polyHavenPbrUpgrader);
    polyHavenPbrUpgrader.upgradeSceneFlatColors(scene);

    scene.traverse((obj: THREE.Object3D) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      const primaryMat = mats[0];
      if (!primaryMat || primaryMat instanceof THREE.MeshBasicMaterial || primaryMat instanceof THREE.ShaderMaterial) return;
      ensureAlphaCutoutDepthMaterial(obj, primaryMat);

      const nameLower = `${obj.name} ${obj.parent?.name ?? ''}`.toLowerCase();
      const isSkyOrFx =
        nameLower.includes('sky') ||
        nameLower.includes('star') ||
        nameLower.includes('rain') ||
        nameLower.includes('cloud') ||
        nameLower.includes('pool_glow') ||
        nameLower.includes('lamp_pool') ||
        nameLower.includes('halo') ||
        nameLower.includes('reflection') ||
        nameLower.includes('spray') ||
        nameLower.includes('droplet') ||
        nameLower.includes('splash');

      // Reflection response balance: glossy paint/glass/water/metal reflect sky; asphalt/cloth/walls stay matte
      const isWater = nameLower.includes('ocean') || nameLower.includes('water');
      const isGlassOrPaint =
        nameLower.includes('glass') ||
        nameLower.includes('window') ||
        nameLower.includes('windshield') ||
        nameLower.includes('body_paint') ||
        nameLower.includes('car_paint');
      const isMatteSurface =
        nameLower.includes('road') ||
        nameLower.includes('asphalt') ||
        nameLower.includes('sidewalk') ||
        nameLower.includes('pavement') ||
        nameLower.includes('ground') ||
        nameLower.includes('marking') ||
        nameLower.includes('crosswalk') ||
        nameLower.includes('zebra') ||
        nameLower.includes('lane') ||
        nameLower.includes('brick') ||
        nameLower.includes('plaster') ||
        nameLower.includes('concrete') ||
        nameLower.includes('wall') ||
        nameLower.includes('cloth') ||
        nameLower.includes('fabric') ||
        nameLower.includes('shirt') ||
        nameLower.includes('pants') ||
        nameLower.includes('shorts');

      for (const m of mats) {
        if (!(m instanceof THREE.MeshStandardMaterial)) continue;
        const isPhys = m instanceof THREE.MeshPhysicalMaterial;
        const hasClearcoat = isPhys && m.clearcoat > 0.25;
        if (isWater || isGlassOrPaint || hasClearcoat || m.metalness >= 0.55) {
          m.envMapIntensity = Math.max(m.envMapIntensity, 1.05);
        } else if (isMatteSurface) {
          m.envMapIntensity = Math.min(m.envMapIntensity, 0.28);
          if (nameLower.includes('asphalt') || nameLower.includes('road') || nameLower.includes('wall') || nameLower.includes('cloth')) {
            m.roughness = Math.max(m.roughness, 0.72);
          }
        }
      }

      if (isSkyOrFx || isWater) return;
      if (primaryMat.transparent && primaryMat.opacity < 0.75 && !(primaryMat.alphaTest > 0)) return;

      const isGroundSurface =
        nameLower.includes('road') ||
        nameLower.includes('asphalt') ||
        nameLower.includes('sidewalk') ||
        nameLower.includes('pavement') ||
        nameLower.includes('ground') ||
        nameLower.includes('beach') ||
        nameLower.includes('sand') ||
        nameLower.includes('grass') ||
        nameLower.includes('marking') ||
        nameLower.includes('crosswalk') ||
        nameLower.includes('zebra') ||
        nameLower.includes('lane') ||
        nameLower.includes('terrain');
      obj.receiveShadow = true;
      if (isVerySmallMesh(obj)) {
        obj.castShadow = false;
      } else if (!isGroundSurface && !obj.castShadow) {
        obj.castShadow = true;
      }
    });

    // Exclude small props & transient detail meshes from the lagoon planar mirror pass using layer 1
    // (main camera has layer 1 enabled; virtual mirror camera renders layer 0 only)
    const excludeFromLagoonMirror = (root: THREE.Object3D) => {
      root.traverse((child) => {
        if (child instanceof THREE.Mesh || child instanceof THREE.Points || child instanceof THREE.Line) {
          child.layers.set(LAGOON_REFLECTION_EXCLUDED_LAYER);
        }
      });
    };
    const isExcludedSmallPropName = (name: string): boolean => {
      const n = name.toLowerCase();
      return (
        n === 'stage6_swaying_grass_60k' ||
        n === 'stage6_park_flowers' ||
        n === 'stage6_fountain_spray'
      );
    };
    excludeFromLagoonMirror(rainInst);
    excludeFromLagoonMirror(stage7LampPools.group);
    excludeFromLagoonMirror(wetSplashSpray.group);
    const staticSmallPropRoots: THREE.Object3D[] = [
      stage5World.group,
      stage6Nature.group,
      realEstateWorldGroup,
    ];
    for (const root of staticSmallPropRoots) {
      root.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        if (isExcludedSmallPropName(obj.name) || isVerySmallMesh(obj)) {
          obj.layers.set(LAGOON_REFLECTION_EXCLUDED_LAYER);
        }
      });
    }
    const viceBayDistrictRoot = scene.getObjectByName('vice_bay_district');
    viceBayDistrictRoot?.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      if (isVerySmallMesh(obj)) {
        obj.layers.set(LAGOON_REFLECTION_EXCLUDED_LAYER);
      }
    });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // 5. Simulation State
    const sim = {
      phoenix: { x: 0, y: 0, z: 14, vy: 0, heading: Math.PI, grounded: true },
      celeste: { x: 14, y: 0, z: 16, vy: 0, heading: -Math.PI / 2, grounded: true },
      car: {
        x: 2.6,
        y: 0,
        z: 11.2,
        heading: Math.PI,
        speed: 0,
        steerAngle: 0,
        wheelRotation: 0,
      },
      inVehicle: false,
      camYaw: 0,
      camPitch: 0.28,
      camZoomDist: DEFAULT_CHARACTER_ZOOM_M,
      targetCamZoomDist: DEFAULT_CHARACTER_ZOOM_M,
      footstepTimer: 0,
      footstepSideSign: 1,
      crowdLastPos: new Map<string, { x: number; z: number; dist: number; side: number }>(),
      engineSoundTimer: 0,
      telemetryTimer: 0.1,
      lastVehicleId: initialVehicleSpec.id,
      lastCatalogVehicleId: useGameStore.getState().activeCatalogVehicleId,
      lastCustomPaintKey: '',
      doorAnimTimer: 0,
      fuelSyncTimer: 0,
      incidentCooldownTimer: 0,
      coyoteTimer: 0,
      isSeated: false,
      isCrouching: false,
      walkToggleActive: false,
      isClimbingLadder: false,
      activeLadder: null as ClimbableLadderZone | null,
      climbVerticalSpeed: 0,
      isCarryingCargo: false,
      activeCargoId: null as string | null,
      reachingTimer: 0,
      standingUpTimer: 0,
      lastLocalFwdSpeed: 0,
      lastLocalRightSpeed: 0,
      isTransitioningVehicle: false,
      interactAnimTimer: 0,
      greetAnimTimer: 0,
      vehicleEntryAnimTimer: 0,
      vehicleExitAnimTimer: 0,
      lastTurnRate: 0,
      lastCelesteWardrobe: 'casual' as CelesteWardrobeId | 'custom_override',
      lastCustomCelesteKey: '',
      interiorFloorY: 0,
      openDoorIds: new Set<string>(),
      fpsSmoothed: 60,
      cachedRenderedObjects: 0,
      objectCountTimer: 0.5,
    };

    phoenixRig.root.position.set(sim.phoenix.x, sim.phoenix.y, sim.phoenix.z);
    phoenixRig.root.rotation.y = sim.phoenix.heading;
    celesteRig.root.position.set(sim.celeste.x, sim.celeste.y, sim.celeste.z);
    celesteRig.root.rotation.y = sim.celeste.heading;
    sportsCar.root.position.set(sim.car.x, sim.car.y, sim.car.z);
    sportsCar.root.rotation.y = sim.car.heading;

    // 6. Keyboard, Pointer & Resize Event Listeners
    const onKeyDown = (e: KeyboardEvent) => {
      const store = useGameStore.getState();

      if (store.screen === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        store.startGame();
        return;
      }

      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        store.togglePause();
        return;
      }

      if (e.code === 'F3') {
        e.preventDefault();
        store.togglePhysicsDebug();
        return;
      }

      if (
        e.code === 'KeyM' &&
        !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)
      ) {
        e.preventDefault();
        store.toggleAudioMute();
        soundEngine.setMuted(useGameStore.getState().audioMuted);
        return;
      }

      if (
        e.code === 'KeyT' &&
        store.screen === 'playing' &&
        !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)
      ) {
        e.preventDefault();
        const nextHour = skipAheadTimeOfDay(liveTimeOfDay);
        liveTimeOfDay = nextHour;
        lastSyncedStoreHour = nextHour;
        timeSyncTimer = 0;
        useGameStore.getState().setTimeOfDay(nextHour);
        return;
      }

      if (
        e.code === GTAO_DEBUG_KEY_CODE &&
        !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)
      ) {
        e.preventDefault();
        weatherPostFX.toggleAoDebugView();
        return;
      }

      if (
        e.code === VOLUMETRIC_TOGGLE_KEY_CODE &&
        !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)
      ) {
        e.preventDefault();
        weatherPostFX.toggleVolumetricLight();
        return;
      }

      if (
        e.code === COLOR_GRADE_TOGGLE_KEY_CODE &&
        !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)
      ) {
        e.preventDefault();
        toggleColorGradeCompareOverlay();
        return;
      }

      if (!inputHub.keysHeld.has(e.code)) {
        inputHub.keysJustPressed.add(e.code);
      }
      inputHub.keysHeld.add(e.code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      inputHub.keysHeld.delete(e.code);
    };

    let activeCameraPointerId: number | null = null;
    let prevPointerX = 0;
    let prevPointerY = 0;
    const activeTouchPointers = new Map<number, { x: number; y: number }>();
    let prevPinchDist: number | null = null;

    const onPointerDown = (e: PointerEvent) => {
      if (e.target !== renderer.domElement) return;
      if (e.pointerType === 'touch') {
        activeTouchPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (activeTouchPointers.size === 2) {
          const pts = Array.from(activeTouchPointers.values());
          prevPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
          activeCameraPointerId = null;
          return;
        }
      }
      if (activeCameraPointerId !== null) return;
      activeCameraPointerId = e.pointerId;
      prevPointerX = e.clientX;
      prevPointerY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch' && activeTouchPointers.has(e.pointerId)) {
        activeTouchPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (activeTouchPointers.size === 2) {
          const pts = Array.from(activeTouchPointers.values());
          const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
          if (prevPinchDist !== null) {
            const pinchDelta = prevPinchDist - dist;
            inputHub.cameraZoomDelta += pinchDelta * 0.045;
          }
          prevPinchDist = dist;
          return;
        }
      }
      if (activeCameraPointerId === null || e.pointerId !== activeCameraPointerId) return;
      const dx = e.clientX - prevPointerX;
      const dy = e.clientY - prevPointerY;
      prevPointerX = e.clientX;
      prevPointerY = e.clientY;
      const state = useGameStore.getState();
      const sens = state.cameraSensitivity * 0.0045;
      const ySign = state.invertCameraY ? -1 : 1;
      inputHub.cameraYawDelta -= dx * sens;
      inputHub.cameraPitchDelta = THREE.MathUtils.clamp(
        inputHub.cameraPitchDelta + dy * sens * ySign,
        -0.55,
        0.55
      );
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        activeTouchPointers.delete(e.pointerId);
        if (activeTouchPointers.size < 2) {
          prevPinchDist = null;
        }
      }
      if (e.pointerId === activeCameraPointerId) {
        activeCameraPointerId = null;
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (e.target !== renderer.domElement) return;
      e.preventDefault();
      inputHub.cameraZoomDelta += Math.sign(e.deltaY) * Math.min(2.8, Math.abs(e.deltaY) * 0.015);
    };

    const onBlur = () => {
      inputHub.clearAll();
      activeCameraPointerId = null;
      activeTouchPointers.clear();
      prevPinchDist = null;
    };

    let activePostFXEnabled = !isSoftwareGl;
    let hasRenderedOnce = false;
    let lastResizeW = Math.max(1, container.clientWidth || window.innerWidth);
    let lastResizeH = Math.max(1, container.clientHeight || window.innerHeight);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth || window.innerWidth);
      const h = Math.max(1, container.clientHeight || window.innerHeight);
      if (w === lastResizeW && h === lastResizeH) return;
      lastResizeW = w;
      lastResizeH = h;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.setViewport(0, 0, w, h);
      weatherPostFX.resize(w, h);
      if (hasRenderedOnce) {
        weatherPostFX.render(activePostFXEnabled);
      }
    };

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            onResize();
          })
        : null;
    resizeObserver?.observe(container);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('blur', onBlur);
    window.addEventListener('resize', onResize);

    // 7. Software-WebGL Paced afterDraw() Helper + Main Simulation Loop (performance.now avoids THREE.Clock deprecation)
    let frameId = 0;
    let isDisposed = false;
    const startTimeMs = performance.now();
    let lastFrameMs = startTimeMs;
    let lastOutfitKey = '';
    let lastSignsKey = '';
    let lastInteriorKey = '';
    let lastSeasonApplied = '';
    let lastQualityKey = '';
    let liveTimeOfDay = useGameStore.getState().timeOfDay;
    let lastSyncedStoreHour = liveTimeOfDay;
    let timeSyncTimer = 0;
    let activeChunkRadius = isSoftwareGl ? 2 : 4;
    let activeMaxRainParticles = 240;
    let cachedBuildingX = Number.NaN;
    let cachedBuildingZ = Number.NaN;
    const BASE_COLLIDABLE_BUILDINGS = [
      ...VICE_BAY_BUILDINGS,
      ...ALL_METROVALE_BUILDINGS,
      ...ALL_SUNRIDGE_BUILDINGS,
      ...ALL_IRONRIDGE_BUILDINGS,
      ...ALL_PARADISE_BUILDINGS,
      ...ALL_EVERGREEN_BUILDINGS,
      ...ALL_FROSTPEAK_BUILDINGS,
      ...ALL_ZENITH_BUILDINGS,
      ...ALL_RIVERVIEW_BUILDINGS,
      ...ALL_AIRPORT_BUILDINGS,
      ...ALL_WESTRIDGE_BUILDINGS,
      ...ALL_OCEANVIEW_BUILDINGS,
      ...ALL_SILVER_SANDS_BUILDINGS,
      ...ALL_DREAMLAND_BUILDINGS,
      ...ALL_GREENFIELD_BUILDINGS,
      ...ALL_PORT_ROYALE_BUILDINGS,
      ...ALL_EASTERN_FRONTIER_BUILDINGS,
    ];
    const cachedCollidableBuildings = [...BASE_COLLIDABLE_BUILDINGS];

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (isDisposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 16);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (isDisposed) return;

      const nowMs = performance.now();
      const rawDt = Math.max(0.0001, (nowMs - lastFrameMs) * 0.001);
      lastFrameMs = nowMs;
      const dt = Math.min(rawDt, isSoftwareGl ? 0.14 : 0.05);
      const elapsed = (nowMs - startTimeMs) * 0.001;
      const store = useGameStore.getState();

      soundEngine.setMuted(store.audioMuted);
      globalWeatherManager.autoCycle = store.autoWeatherCycle;

      const isSimulationFrozen =
        store.screen === 'paused' ||
        (store.screen === 'playing' && store.activeModal !== 'none');

      // Handle Showroom Purchase / Test-Drive Delivery Outside Showroom
      if (store.pendingShowroomSpawn && store.screen === 'playing') {
        const spawn = store.pendingShowroomSpawn;
        const spawnSpec =
          GARAGE_VEHICLES.find((v) => v.id === spawn.specId) || GARAGE_VEHICLES[0];
        const spawnCust = store.vehicleCustomizations[spawnSpec.id];
        const sPaint = spawnCust?.paintHex ?? spawnSpec.colorHex;
        const sAccent = spawnCust?.accentHex ?? spawnSpec.accentHex;
        const sWheel = spawnCust?.wheelStyle ?? 'Stock Alloy';
        sim.lastVehicleId = spawnSpec.id;
        sim.lastCustomPaintKey = `${spawnSpec.id}|${sPaint}|${sAccent}|${sWheel}`;
        sportsCar.applyVehicleCategory(spawnSpec.category, sPaint, sAccent);
        sportsCar.applyWheelStyle(sWheel);

        const spawnY = spawnSpec.isWatercraft ? -0.35 : groundHeightAt(spawn.x, spawn.z);
        sim.car.x = spawn.x;
        sim.car.y = spawnY;
        sim.car.z = spawn.z;
        sim.car.heading = spawn.heading;
        sim.car.speed = 0;
        sim.car.steerAngle = 0;
        sportsCar.root.position.set(sim.car.x, sim.car.y, sim.car.z);
        sportsCar.root.rotation.y = sim.car.heading;

        const act = store.activeCharacter === 'celeste' ? sim.celeste : sim.phoenix;
        act.x = spawn.x - 2.8;
        act.z = spawn.z + 2.0;
        act.y = groundHeightAt(act.x, act.z);
        act.heading = spawn.heading;
        sim.inVehicle = false;
        sim.isSeated = false;
        sim.isClimbingLadder = false;
        sim.activeLadder = null;
        sim.isTransitioningVehicle = false;
        sim.interiorFloorY = 0;
        playerLocomotion.reset();
        vehicleEntryExitCtrl.forceResetOnFoot('player');
        sim.camYaw = spawn.heading + Math.PI;
        const immPose = globalCameraManager.computeDesiredPose({
          inVehicle: false,
          insideBuildingName: null,
          actorPos: { x: act.x, y: act.y, z: act.z },
          carPos: { x: sim.car.x, y: sim.car.y, z: sim.car.z },
          carHeading: sim.car.heading,
          carSpeed: 0,
          vehicleCategory: spawnSpec.category,
          perspective: store.cameraPerspective,
          camYaw: sim.camYaw,
          camPitch: sim.camPitch,
          moveSpeed: 0,
          isSprinting: false,
          grounded: true,
          isSwimming: false,
          buildings: VICE_BAY_BUILDINGS,
        });
        globalCameraManager.snapCamera(camera, immPose);
        sim.telemetryTimer = 0.2;
        store.clearPendingShowroomSpawn();
      }

      // Sync vehicle paint, category 3D silhouette, wheel style & damage wear visuals
      const activeSpec =
        GARAGE_VEHICLES.find((v) => v.id === store.selectedVehicleId) || GARAGE_VEHICLES[0];
      const activeCust = store.vehicleCustomizations[activeSpec.id];
      const paintHex = activeCust?.paintHex ?? activeSpec.colorHex;
      const accentHex = activeCust?.accentHex ?? activeSpec.accentHex;
      const wheelStyle = activeCust?.wheelStyle ?? 'Stock Alloy';
      const customKey = `${store.selectedVehicleId}|${paintHex}|${accentHex}|${wheelStyle}`;

      if (store.selectedVehicleId !== sim.lastVehicleId || customKey !== sim.lastCustomPaintKey) {
        const vehicleSwitched = store.selectedVehicleId !== sim.lastVehicleId;
        sim.lastVehicleId = store.selectedVehicleId;
        sim.lastCustomPaintKey = customKey;
        sportsCar.applyVehicleCategory(activeSpec.category, paintHex, accentHex);
        sportsCar.applyWheelStyle(wheelStyle);
        // Preserve saved/parked world coordinates when loading saves or switching selection without delivery
        if (vehicleSwitched && !sim.inVehicle) {
          const persisted = store.vehiclePos;
          if (Number.isFinite(persisted.x) && Number.isFinite(persisted.z)) {
            sim.car.x = persisted.x;
            sim.car.z = persisted.z;
            sim.car.y = activeSpec.isWatercraft ? -0.35 : groundHeightAt(persisted.x, persisted.z);
            sim.car.heading = store.vehicleHeading;
          }
          sim.car.speed = 0;
          sportsCar.root.position.set(sim.car.x, sim.car.y, sim.car.z);
          sportsCar.root.rotation.y = sim.car.heading;
        }
      } else if (store.activeCatalogVehicleId !== sim.lastCatalogVehicleId) {
        sim.lastCatalogVehicleId = store.activeCatalogVehicleId;
        const catVeh = getVehicleById(store.activeCatalogVehicleId);
        sportsCar.applyCatalogDomain(
          catVeh.physicsDomain,
          catVeh.primaryColorHex,
          catVeh.secondaryColorHex
        );
      }

      const activeFinishId = store.vehiclePaintFinishes[store.selectedVehicleId] ?? 'metallic';
      sportsCar.applyPaintFinish(activeFinishId);
      sportsCar.applyExtendedDamageVisuals(
        computeVisualDamageDescriptors(
          store.activeVehicleExtendedCondition ?? fromLegacyDamageState(store.activeVehicleDamage)
        ),
        activeFinishId
      );

      // Update door open/close swing animation (Phase 55 driver/passenger hinged doors + legacy timer fallback)
      if (!isSimulationFrozen) {
        if (vehicleEntryExitCtrl.isBusy() || vehicleEntryExitCtrl.doorOpenRatio > 0.01) {
          sportsCar.setDoorOpenAmount(
            vehicleEntryExitCtrl.doorOpenRatio,
            vehicleEntryExitCtrl.doorSide
          );
        } else if (sim.doorAnimTimer > 0) {
          sim.doorAnimTimer = Math.max(0, sim.doorAnimTimer - dt);
          const swingRatio = Math.sin((sim.doorAnimTimer / 0.65) * Math.PI);
          sportsCar.setDoorOpenAmount(swingRatio, 'both');
        } else {
          sportsCar.setDoorOpenAmount(0, 'both');
        }
      }

      // Sync persistent world parked vehicles visibility & distance simulation tier
      for (const rec of store.persistentVehicleFleet) {
        const pMesh = parkedVehicleMeshes.get(rec.specId);
        if (!pMesh) continue;
        if (rec.specId === store.selectedVehicleId || rec.simulationTier === 'unloaded_persistent') {
          pMesh.visible = false;
        } else {
          pMesh.visible = true;
          pMesh.position.set(rec.x, rec.y, rec.z);
          pMesh.rotation.y = rec.heading;
        }
      }

      // Dirty-checked Shop/Wardrobe/Customisation outfit for Phoenix & dynamic/custom outfit for Celeste
      const invBonuses = computeInventoryBonuses(store.purchasedItemIds);
      const pCust = store.characterCustomisation.phoenix;
      const pCustKey =
        store.activeOutfitId === 'custom_wardrobe'
          ? `custom|${pCust.activePresetId}|${pCust.hairStyle}|${pCust.hairColorHex}|${pCust.upperStyle}|${pCust.lowerStyle}|${pCust.footwearStyle}|${pCust.accessory}|${pCust.upperColorHex}|${pCust.lowerColorHex}`
          : `${store.activeOutfitId}|${invBonuses.activeJacketColorHex ?? 'none'}`;
      if (pCustKey !== lastOutfitKey) {
        lastOutfitKey = pCustKey;
        if (store.activeOutfitId === 'custom_wardrobe') {
          phoenixRig.applyCustomAppearance(pCust);
        } else {
          const activeWardrobeOutfit = RESIDENCE_WARDROBE_OUTFITS.find(
            (o) => o.id === store.activeOutfitId
          );
          if (activeWardrobeOutfit) {
            phoenixRig.applyWardrobeOutfit(
              activeWardrobeOutfit.id,
              activeWardrobeOutfit.jacketColorHex,
              activeWardrobeOutfit.trouserColorHex,
              activeWardrobeOutfit.accentColorHex
            );
          } else if (invBonuses.activeJacketColorHex !== null) {
            phoenixRig.applyWardrobeOutfit(
              null,
              invBonuses.activeJacketColorHex,
              0x0f172a,
              0x38bdf8
            );
          }
        }
      }

      const cCust = store.characterCustomisation.celeste;
      const isCelesteCustom = cCust.activePresetId !== 'celeste_signature';
      if (isCelesteCustom) {
        const cCustKey = `${cCust.activePresetId}|${cCust.hairStyle}|${cCust.hairColorHex}|${cCust.upperStyle}|${cCust.lowerStyle}|${cCust.footwearStyle}|${cCust.accessory}|${cCust.upperColorHex}|${cCust.lowerColorHex}`;
        if (cCustKey !== sim.lastCustomCelesteKey || sim.lastCelesteWardrobe !== 'custom_override') {
          sim.lastCustomCelesteKey = cCustKey;
          sim.lastCelesteWardrobe = 'custom_override';
          celesteRig.applyCustomAppearance(cCust);
        }
      } else {
        const desiredCelesteWardrobe: CelesteWardrobeId = store.activeMissionAccepted
          ? 'story_event'
          : store.timeOfDay >= 9 && store.timeOfDay < 17
          ? store.weather === 'rain' || store.weather === 'heavy_rain' || store.weather === 'storm'
            ? 'outdoor'
            : 'office'
          : store.timeOfDay >= 17 && store.timeOfDay < 19
          ? 'architecture_site'
          : 'casual';
        if (desiredCelesteWardrobe !== sim.lastCelesteWardrobe) {
          sim.lastCelesteWardrobe = desiredCelesteWardrobe;
          celesteRig.applyCelesteWardrobe(desiredCelesteWardrobe);
        }
      }

      // Sync For-Sale sign plaque colors only when ownership or rental changes
      const signsKey = `${store.ownedPropertyIds.join(',')}|${Object.keys(store.rentalAgreements)
        .filter((k) => store.rentalAgreements[k]?.active)
        .join(',')}`;
      if (signsKey !== lastSignsKey) {
        lastSignsKey = signsKey;
        for (const prop of PHASE6_PROPERTY_DATABASE) {
          const pMat = propertySignMaterials.get(prop.id);
          if (!pMat) continue;
          const isOwned = store.ownedPropertyIds.includes(prop.id);
          const isLeased = Boolean(store.rentalAgreements[prop.id]?.active);
          if (isOwned) {
            pMat.color.setHex(0x10b981);
            pMat.emissive.setHex(0x059669);
          } else if (isLeased) {
            pMat.color.setHex(0x8b5cf6);
            pMat.emissive.setHex(0x6d28d9);
          } else {
            pMat.color.setHex(0xf59e0b);
            pMat.emissive.setHex(0xd97706);
          }
        }
      }

      // Sync customisable 3D interior furniture inside preferred residence only on change
      const activeInterior =
        store.propertyInteriorCustomizations[store.preferredResidenceId] ??
        store.propertyInteriorCustomizations['prop_veridian_lofts_suite'] ??
        createDefaultInteriorCustomization(store.preferredResidenceId);
      const interiorKey = `${store.preferredResidenceId}|${activeInterior.sofaId}|${activeInterior.lightingId}|${activeInterior.artId}|${activeInterior.workstationId}`;
      if (interiorKey !== lastInteriorKey) {
        lastInteriorKey = interiorKey;
        const sofaOpt = INTERIOR_FURNITURE_CATALOG.find((f) => f.id === activeInterior.sofaId);
        if (sofaOpt) customSofaMat.color.setHex(sofaOpt.colorHex);
        const lightOpt = INTERIOR_FURNITURE_CATALOG.find((f) => f.id === activeInterior.lightingId);
        if (lightOpt) {
          customLightingMat.color.setHex(lightOpt.colorHex);
          customLightingMat.emissive.setHex(lightOpt.colorHex);
        }
        const artOpt = INTERIOR_FURNITURE_CATALOG.find((f) => f.id === activeInterior.artId);
        if (artOpt) customArtMat.color.setHex(artOpt.colorHex);
        const workOpt = INTERIOR_FURNITURE_CATALOG.find((f) => f.id === activeInterior.workstationId);
        if (workOpt) customWorkstationMat.color.setHex(workOpt.colorHex);
      }

      const isMobileQuality = store.selectedPlatform === 'mobile' || store.showTouchControls;
      const qualityKey = `${store.graphicsPreset}|${isMobileQuality ? 1 : 0}`;
      if (qualityKey !== lastQualityKey) {
        lastQualityKey = qualityKey;
        const quality = resolveQualityProfile(store.graphicsPreset, isSoftwareGl, isMobileQuality);
        const targetPR = isSoftwareGl
          ? 0.75
          : Math.min(
              window.devicePixelRatio || 1,
              store.graphicsPreset === 'High' || store.graphicsPreset === 'Ultra'
                ? 2.0
                : quality.pixelRatioCap
            );
        if (Math.abs(renderer.getPixelRatio() - targetPR) > 0.05) {
          renderer.setPixelRatio(targetPR);
        }
        lagoonPlanarReflection.setPhoneMode(isPhoneDevice());
        twinTowerWaterfall.setPhoneMode(isPhoneDevice());
        currentDualShadowConfig = resolveDualSunShadowConfig(
          store.graphicsPreset,
          isSoftwareGl,
          isMobileQuality,
          forceShadows
        );
        currentShadowConfig = currentDualShadowConfig.near;
        applyDualShadowConfigToSunLights(sunLight, sunLightWide, renderer, currentDualShadowConfig);
        if (camera.far !== 600) {
          camera.far = 600;
          camera.updateProjectionMatrix();
        }
        activePostFXEnabled = quality.postProcessingEnabled;
        activeChunkRadius = quality.chunkStreamRadius;
        activeMaxRainParticles = quality.maxRainParticles;
      }

      // Global WeatherManager, Four-Season Environment & Dynamic Day/Night Cycle
      if (store.screen === 'playing' && !isSimulationFrozen) {
        globalWeatherManager.tick(dt, store.weather, (nextWeather) => {
          store.setWeather(nextWeather);
        });
      }

      const seasonParams = globalWeatherManager.getSeasonParams(store.season);
      if (store.season !== lastSeasonApplied) {
        lastSeasonApplied = store.season;
        applySeasonalEnvironment(viceBay, seasonParams);
      }

      // Smooth live day-night clock (snaps immediately when user edits Settings/HUD time, syncs to store at ~2.5 Hz)
      if (Math.abs(store.timeOfDay - lastSyncedStoreHour) > 0.08) {
        liveTimeOfDay = store.timeOfDay;
        lastSyncedStoreHour = store.timeOfDay;
      }
      if (
        store.screen === 'playing' &&
        !isSimulationFrozen &&
        store.autoTimeCycle &&
        !store.timeProgressionPaused
      ) {
        liveTimeOfDay = advanceTimeOfDay(liveTimeOfDay, dt);
        timeSyncTimer += dt;
        if (timeSyncTimer >= 0.4) {
          timeSyncTimer = 0;
          lastSyncedStoreHour = liveTimeOfDay;
          store.setTimeOfDay(liveTimeOfDay);
        }
      }
      const activeHour =
        store.screen === 'startup'
          ? 17.5 + Math.min(3.1, elapsed * 0.34)
          : liveTimeOfDay;

      const weatherParams = globalWeatherManager.getParams(store.weather);
      const blendedWeather = globalWeatherManager.stepAtmosphere(isSimulationFrozen ? 0 : dt, store.weather);

      const atmoActor = store.activeCharacter === 'celeste' ? sim.celeste : sim.phoenix;
      const atmoWorldX = store.screen === 'playing' ? (sim.inVehicle ? sim.car.x : atmoActor.x) : 0;
      const atmoWorldY = store.screen === 'playing' ? (sim.inVehicle ? sim.car.y : atmoActor.y) : 0;
      const atmoWorldZ = store.screen === 'playing' ? (sim.inVehicle ? sim.car.z : atmoActor.z) : 14;

      // Phase 49 — Dynamic Weather Simulation (11 conditions, 17 location profiles, global 2D wind, indoor shelter)
      const weatherFrame = dynamicWeatherEngine.step({
        dt: isSimulationFrozen ? 0 : dt,
        elapsedSec: elapsed,
        worldX: atmoWorldX,
        worldZ: atmoWorldZ,
        elevationM: atmoWorldY,
        worldHour: activeHour,
        daySeed: Math.max(1, Math.floor(elapsed / 1800) + 1),
        season: store.season,
        userWeatherState: store.weather,
        insideBuildingName: lastInsideBuildingName,
        isMobileOrSoftwareGl: isSoftwareGl || isMobileQuality,
        maxRainParticlesCap: activeMaxRainParticles,
      });
      latestWeatherFrame = weatherFrame;

      // Phase 48 — Global Natural Lighting, Shadows & Shared PMREM Reflections
      const lightingFrame = computeGlobalLightingFrame({
        worldHour: activeHour,
        cloudCoverage: weatherFrame.cloudCoverage,
        rainIntensity: weatherFrame.rainIntensity,
        fogDensityNorm: Math.min(1, weatherFrame.fogDensity / 0.008),
        lightningFlash: Math.max(blendedWeather.lightningFlash, weatherFrame.lightningFlash),
        forceSunsetMood: store.weather === 'sunset',
        insideBuildingType: lastIndoorBuildingType,
      });
      latestLightingFrame = lightingFrame;

      const nightFactor = lightingFrame.nightFactor;

      const isRainingNow =
        store.weather === 'rain' ||
        store.weather === 'heavy_rain' ||
        store.weather === 'storm' ||
        weatherFrame.rainIntensity > 0.15;
      viceBay.roadMaterial.roughness = isRainingNow
        ? STAGE7_RAIN_ROAD_ROUGHNESS
        : blendedWeather.roadRoughness;
      viceBay.roadMaterial.metalness = isRainingNow
        ? STAGE7_RAIN_ROAD_METALNESS
        : blendedWeather.roadMetalness;
      const surfaceWetness = weatherFrame.surfaceWetness;
      terrainChunkManager.setWeatherWetness(surfaceWetness);
      environmentDetails.applyWeatherWetness(surfaceWetness);

      // Phase 50 — Authoritative Sky Dome, Horizon Blending & Location-Specific Atmosphere
      worldAtmosphere.update({
        dt: isSimulationFrozen ? 0.016 : dt,
        camera,
        worldX: atmoWorldX,
        worldZ: atmoWorldZ,
        lighting: lightingFrame,
        weather: weatherFrame,
      });

      const colorBlendAlpha = 1 - Math.exp(-3.5 * dt);
      if (goldenHdriActive) {
        sunLight.intensity = POLY_HAVEN_GOLDEN_HOUR_SUN_INTENSITY;
        sunLight.color.setHex(POLY_HAVEN_GOLDEN_HOUR_SUN_COLOR_HEX);
        _targetHemiSky.setHex(SKY_BLUE_SHADOW_TINT_HEX);
        _targetHemiGround.setHex(SKY_BLUE_SHADOW_GROUND_HEX);
        hemiLight.color.lerp(_targetHemiSky, colorBlendAlpha);
        hemiLight.groundColor.lerp(_targetHemiGround, colorBlendAlpha);
        hemiLight.intensity = SKY_BLUE_SHADOW_HEMI_INTENSITY;
        scene.environmentIntensity = POLY_HAVEN_GOLDEN_HOUR_ENV_INTENSITY;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = POLY_HAVEN_GOLDEN_HOUR_EXPOSURE;
        if (scene.fog instanceof THREE.Fog || scene.fog instanceof THREE.FogExp2) {
          scene.fog.color.setHex(goldenHorizonColor);
        }
      } else {
        sunLight.intensity = lightingFrame.sunIntensity;
        _targetSunColor.setHex(lightingFrame.sunColorHex);
        sunLight.color.lerp(_targetSunColor, colorBlendAlpha);

        _targetHemiSky.setHex(
          nightFactor > 0.45 ? lightingFrame.hemiSkyColorHex : SKY_BLUE_SHADOW_TINT_HEX
        );
        _targetHemiGround.setHex(lightingFrame.hemiGroundColorHex);
        hemiLight.color.lerp(_targetHemiSky, colorBlendAlpha);
        hemiLight.groundColor.lerp(_targetHemiGround, colorBlendAlpha);
        hemiLight.intensity = Math.max(
          lightingFrame.hemiIntensity,
          nightFactor > 0.4
            ? 0.34 + weatherFrame.rainIntensity * 0.08
            : SKY_BLUE_SHADOW_HEMI_INTENSITY * 0.85
        );

        // Lazy cached PMREM reflection bucket switch (day_clear / day_overcast / sunset_golden / night_urban)
        if (lightingFrame.reflectionBucket !== lastReflectionBucket) {
          lastReflectionBucket = lightingFrame.reflectionBucket;
          const nextEnv = reflectionEnvManager.getEnvironmentTexture(lastReflectionBucket);
          if (nextEnv) {
            scene.environment = nextEnv;
            if (sharedWindowGlassMatRef) {
              sharedWindowGlassMatRef.envMap = nextEnv;
              sharedWindowGlassMatRef.needsUpdate = true;
            }
          }
        }
        scene.environmentIntensity = THREE.MathUtils.lerp(
          scene.environmentIntensity,
          lightingFrame.environmentIntensity,
          colorBlendAlpha
        );

        renderer.toneMappingExposure = lightingFrame.exposure;
      }

      weatherCloudCanopy.update(
        blendedWeather,
        weatherParams,
        isSimulationFrozen ? 0 : dt,
        camera.position.x,
        camera.position.z,
        camera.position.y
      );
      weatherPostFX.applyWeather(blendedWeather, elapsed);

      // Modulate artificial lighting and controlled emissives strictly by Phase 48 night targets
      const lampOnFactor = Math.max(
        nightFactor,
        weatherFrame.rainIntensity > 0.1 ? 0.55 : weatherFrame.cloudCoverage > 0.72 ? 0.25 : 0
      );
      viceBay.streetLightBulbs.emissiveIntensity = Math.max(
        lightingFrame.nightTargets.streetlightsEmissive,
        lampOnFactor * 1.45
      );
      stage6Nature.setLampGlowFactor(lampOnFactor);
      stage7LampPools.setIntensity(lampOnFactor);

      const winGlow = lightingFrame.nightTargets.buildingWindowsEmissive;
      for (const wMat of viceBay.windowMaterials) {
        wMat.emissiveIntensity = winGlow;
      }
      facadeLibrary.updateNightIllumination(nightFactor);
      const signGlow = computeShopEmissiveIntensity(
        lightingFrame.nightTargets.shopsBusinessesEmissive
      );
      for (const sMat of viceBay.emissiveSignMaterials) {
        sMat.emissiveIntensity = signGlow;
      }
      const ferrisGlow = lightingFrame.nightTargets.parksPublicEmissive;
      for (const fMat of viceBay.ferrisEmissiveMaterials) {
        fMat.emissiveIntensity = ferrisGlow;
      }
      viceBay.buoyBeaconMaterial.emissiveIntensity = lightingFrame.nightTargets.airportHarbourEmissive;
      worldStreaming.setNightFactor(nightFactor);

      // Update 3-Phase Traffic Signal LEDs & Additive Glow Halos (Green / Amber / Red) using cached array
      for (let si = 0; si < cachedTrafficSignals.length; si++) {
        const sig = cachedTrafficSignals[si];
        const phase =
          sig.axis === 'NS' ? livingCity.nsSignalState : livingCity.ewSignalState;
        const gState = computeTrafficSignalGlowState('green', phase);
        const aState = computeTrafficSignalGlowState('amber', phase);
        const rState = computeTrafficSignalGlowState('red', phase);
        sig.greenMat.emissiveIntensity = gState.lensEmissive;
        sig.amberMat.emissiveIntensity = aState.lensEmissive;
        sig.redMat.emissiveIntensity = rState.lensEmissive;
        if (sig.greenGlowMat) sig.greenGlowMat.opacity = gState.haloOpacity;
        if (sig.amberGlowMat) sig.amberGlowMat.opacity = aState.haloOpacity;
        if (sig.redGlowMat) sig.redGlowMat.opacity = rState.haloOpacity;
        if (sig.greenHalos) for (const h of sig.greenHalos) h.visible = gState.haloVisible;
        if (sig.amberHalos) for (const h of sig.amberHalos) h.visible = aState.haloVisible;
        if (sig.redHalos) for (const h of sig.redHalos) h.visible = rState.haloVisible;
      }

      // Animate coastal ocean waves near Vice Bay, world mission trigger pads & Vice Bay wildlife ONLY when unpaused
      const preFrameActor = store.activeCharacter === 'celeste' ? sim.celeste : sim.phoenix;
      const preFrameX = sim.inVehicle ? sim.car.x : preFrameActor.x;
      const preFrameZ = sim.inVehicle ? sim.car.z : preFrameActor.z;
      const isNearViceBayCore =
        store.screen !== 'playing' || Math.hypot(preFrameX, preFrameZ) <= 420;
      const isNearMetrovaleCore =
        store.screen === 'playing' && Math.hypot(preFrameX - -2400, preFrameZ - -5400) <= 550;
      const isNearSunridgeCore =
        store.screen === 'playing' && Math.hypot(preFrameX - -13600, preFrameZ - 5400) <= 550;
      const isNearIronridgeCore =
        store.screen === 'playing' && Math.hypot(preFrameX - -1100, preFrameZ - -3300) <= 550;
      const isNearParadiseCore =
        store.screen === 'playing' && Math.hypot(preFrameX - -1550, preFrameZ - -7500) <= 550;
      const isNearEvergreenCore =
        store.screen === 'playing' && Math.hypot(preFrameX - -6400, preFrameZ - -7200) <= 550;
      const isNearFrostpeakCore =
        store.screen === 'playing' && Math.hypot(preFrameX - -11400, preFrameZ - -8900) <= 550;
      const distToZenith = Math.hypot(preFrameX - -10400, preFrameZ - -5350);
      const distToRiverview = Math.hypot(preFrameX - -17200, preFrameZ - -7050);
      const distToAirport = Math.hypot(preFrameX - -17400, preFrameZ - -2400);
      const distToWestridge = Math.hypot(preFrameX - -21400, preFrameZ - -800);
      const distToOceanview = Math.hypot(preFrameX - -19200, preFrameZ - 5200);
      const distToSilverSands = Math.hypot(preFrameX - -10200, preFrameZ - 9600);
      const distToDreamland = Math.hypot(preFrameX - -6600, preFrameZ - 4600);
      const distToGreenfield = Math.hypot(preFrameX - -3600, preFrameZ - 6600);
      const distToPortRoyale = Math.hypot(preFrameX - -100, preFrameZ - 7400);
      const distToEasternFrontier = Math.hypot(preFrameX - 420, preFrameZ - 3600);
      const isNearZenithCore = store.screen === 'playing' && distToZenith <= 550;
      const isNearRiverviewCore = store.screen === 'playing' && distToRiverview <= 550;
      const isNearAirportCore = store.screen === 'playing' && distToAirport <= 820;
      const isNearWestridgeCore = store.screen === 'playing' && distToWestridge <= 550;
      const isNearOceanviewCore = store.screen === 'playing' && distToOceanview <= 550;
      const isNearSilverSandsCore = store.screen === 'playing' && distToSilverSands <= 550;
      const isNearDreamlandCore = store.screen === 'playing' && distToDreamland <= 600;
      const isNearGreenfieldCore = store.screen === 'playing' && distToGreenfield <= 620;
      const isNearPortRoyaleCore = store.screen === 'playing' && distToPortRoyale <= 620;
      const isNearEasternFrontierCore = store.screen === 'playing' && distToEasternFrontier <= 620;

      metrovaleCity.update(preFrameX, preFrameZ, nightFactor, elapsed);
      sunridgeHills.update(preFrameX, preFrameZ, nightFactor, elapsed);
      ironridgeZone.update(preFrameX, preFrameZ, nightFactor, elapsed);
      paradiseBeach.update(preFrameX, preFrameZ, nightFactor, elapsed);
      evergreenForest.update(elapsed, dt, preFrameX, preFrameZ, nightFactor);
      frostpeakMountains.update(elapsed, dt, preFrameX, preFrameZ, nightFactor);
      zenithLake.group.visible = distToZenith <= 1050;
      riverviewTown.group.visible = distToRiverview <= 1050;
      urbanverseAirport.group.visible = distToAirport <= 1450;
      westridgeCliffs.group.visible = distToWestridge <= 1050;
      oceanviewBay.group.visible = distToOceanview <= 1050;
      silverSandsBeach.group.visible = distToSilverSands <= 1050;
      dreamlandEntertainment.group.visible = distToDreamland <= 1150;
      greenfieldFarms.group.visible = distToGreenfield <= 1150;
      portRoyaleHarbor.group.visible = distToPortRoyale <= 1150;
      easternFrontier.group.visible = distToEasternFrontier <= 1150;
      if (isNearZenithCore) zenithLake.update(elapsed, dt);
      if (isNearRiverviewCore) riverviewTown.update(elapsed, dt);
      if (isNearAirportCore) urbanverseAirport.update(elapsed, dt);
      if (isNearWestridgeCore) westridgeCliffs.update(elapsed, dt);
      if (isNearOceanviewCore) oceanviewBay.update(elapsed, dt);
      if (isNearSilverSandsCore) silverSandsBeach.update(elapsed, dt);
      if (isNearDreamlandCore) dreamlandEntertainment.update(elapsed, dt, dreamlandOps);
      if (isNearGreenfieldCore) greenfieldFarms.update(elapsed, dt, greenfieldOps);
      if (isNearPortRoyaleCore) portRoyaleHarbor.update(elapsed, dt, portRoyaleOps);
      if (isNearEasternFrontierCore) easternFrontier.update(elapsed, dt, easternFrontierOps);

      // Toggle 3D showroom display cars visibility by proximity for clean performance
      for (const entry of showroomBayMeshes) {
        entry.root.visible =
          Math.hypot(entry.bay.x - preFrameX, entry.bay.z - preFrameZ) <= 280;
      }

      if (!isSimulationFrozen) {
        const activeSeaState = getSeaStateFromWeather(store.weather, latestWeatherFrame.wind.speedMs * 3.6);
        if (isNearViceBayCore) {
          updateOceanWaves(viceBay.waterMesh, viceBay.shorelineFoamMesh, elapsed, activeSeaState.waveScale);
        }
        twinTowerWaterfall.update(elapsed, {
          sunColorHex: goldenHdriActive
            ? POLY_HAVEN_GOLDEN_HOUR_SUN_COLOR_HEX
            : latestLightingFrame.sunColorHex,
          ambientColorHex: latestLightingFrame.hemiSkyColorHex,
          fogColorHex:
            scene.fog instanceof THREE.Fog || scene.fog instanceof THREE.FogExp2
              ? scene.fog.color.getHex()
              : undefined,
          fogDensity:
            scene.fog instanceof THREE.FogExp2
              ? scene.fog.density
              : scene.fog instanceof THREE.Fog
                ? 1.4 / Math.max(90, scene.fog.far)
                : undefined,
        });
        oceanSunDirVec.set(
          latestLightingFrame.sunDirection.x,
          Math.max(0.08, latestLightingFrame.sunDirection.y),
          latestLightingFrame.sunDirection.z
        ).normalize();
        const celStats = worldAtmosphere.getCelestialStats();
        oceanMoonDirVec.set(
          celStats.moon.direction.x,
          Math.max(0.06, celStats.moon.direction.y),
          celStats.moon.direction.z
        ).normalize();
        oceanSunColor.setHex(latestLightingFrame.sunColorHex);
        oceanSkyColor.setHex(latestLightingFrame.hemiSkyColorHex);
        if (scene.fog instanceof THREE.Fog || scene.fog instanceof THREE.FogExp2) {
          oceanHorizonColor.copy(scene.fog.color);
        } else {
          oceanHorizonColor.copy(oceanSkyColor);
        }
        unifiedOceanShader.update({
          elapsedSec: elapsed,
          sunDir: oceanSunDirVec,
          sunColor: oceanSunColor,
          skyColor: oceanSkyColor,
          horizonColor: oceanHorizonColor,
          seaState: activeSeaState,
          cameraPos: camera.position,
          moonDir: oceanMoonDirVec,
          moonIntensity: celStats.moon.moonlightIntensity * latestLightingFrame.nightFactor,
          cloudCoverage: latestWeatherFrame.cloudCoverage,
        });
        const weatherAudioTargets = computeWeatherAudioTargets({
          rainIntensity: latestWeatherFrame.rainIntensity,
          windStrength01: Math.min(1, latestWeatherFrame.wind.normalizedStrength),
          lightningFlash: latestWeatherFrame.lightningFlash,
          isIndoors: latestWeatherFrame.isIndoorsSheltered,
          nearWater: atmoWorldX > 45 || Math.hypot(atmoWorldX - 2800, atmoWorldZ + 2200) < 1200,
          inForest: atmoWorldX < -5500 && atmoWorldZ < -6000,
        });
        if (weatherAudioTargets.rainVolume >= 0.05) {
          soundEngine.playRainAmbiencePulse(
            weatherAudioTargets.rainVolume,
            weatherAudioTargets.rainSurfaceMode
          );
        }
        if (weatherAudioTargets.windVolume >= 0.08) {
          soundEngine.playWindAmbiencePulse(
            Math.max(0.16, weatherAudioTargets.windVolume),
            weatherAudioTargets.windBiomeMode
          );
        } else {
          // Gentle coastal breeze ambient bed
          soundEngine.playWindAmbiencePulse(0.16, 'coastal');
        }
        if (shouldPlayDaytimeBirds(nightFactor, latestWeatherFrame.rainIntensity)) {
          soundEngine.playDaytimeBirdChirp();
        }
        const fountainDistM = Math.hypot(
          atmoWorldX - BAYVIEW_FOUNTAIN_POS.x,
          atmoWorldZ - BAYVIEW_FOUNTAIN_POS.z
        );
        soundEngine.playFountainAmbiencePulse(fountainDistM);
        if (weatherAudioTargets.thunderVolume >= 0.15) {
          const stormDiag = evaluateActiveStormCell(
            atmoWorldX,
            atmoWorldZ,
            elapsed,
            latestWeatherFrame.rainIntensity
          );
          soundEngine.playThunderPulse(1 - stormDiag.lightningProximity01);
        }
        terrainChunkManager.updateWaterSurface(elapsed, activeSeaState.waveScale, activeSeaState.chopIntensity);

        // Phase 75 deduplicated disturbance sync + smooth underwater transition
        if (latestWeatherFrame.rainIntensity > 0.15) {
          waterDisturbances.upsert({
            sourceId: 'global_rain',
            kind: 'rain',
            x: camera.position.x,
            z: camera.position.z,
            radiusM: 45,
            strength: latestWeatherFrame.rainIntensity * 0.4,
            forceX: 0,
            forceZ: 0,
            createdAtSec: elapsed,
            ttlSec: 0.6,
          });
        }
        waterDisturbances.prune(elapsed);
        const uwState = computeUnderwaterAtmosphere(
          camera.position.y,
          -0.38,
          Math.max(0, -0.38 - camera.position.y),
          store.timeOfDay
        );
        if (uwState.isSubmerged) {
          if (scene.fog instanceof THREE.FogExp2) {
            scene.fog.color.setHex(uwState.fogColorHex);
            scene.fog.density = Math.max(scene.fog.density, uwState.fogDensity);
          } else if (scene.fog instanceof THREE.Fog) {
            scene.fog.color.setHex(uwState.fogColorHex);
            scene.fog.near = Math.min(scene.fog.near, 4);
            scene.fog.far = Math.min(scene.fog.far, 28);
          }
        }
        missionTriggerRenderer.update(elapsed);
      }

      // Active Mission Objective Beacon (visible only when a mission objective is accepted)
      const activeMission =
        INITIAL_MISSIONS.find((m) => m.id === store.activeMissionId) || INITIAL_MISSIONS[0];
      const activeStep = activeMission.steps[store.activeStepIndex] || activeMission.steps[0];
      const activeCampaignSess =
        store.campaign.activeSession?.status === 'in_progress'
          ? store.campaign.activeSession
          : null;
      const activeCampaignMissionObj = activeCampaignSess
        ? getPlayableCampaignMission(activeCampaignSess.missionId)?.objectives[
            activeCampaignSess.currentObjectiveIndex
          ] ?? null
        : null;

      viceBay.beaconGroup.visible =
        Boolean(activeCampaignMissionObj) || store.activeMissionAccepted;
      if (activeCampaignMissionObj) {
        const beaconGroundY = groundHeightAt(
          activeCampaignMissionObj.coordinates.x,
          activeCampaignMissionObj.coordinates.z
        );
        viceBay.beaconGroup.position.set(
          activeCampaignMissionObj.coordinates.x,
          beaconGroundY,
          activeCampaignMissionObj.coordinates.z
        );
      } else {
        viceBay.beaconGroup.position.set(
          activeStep.targetPos.x,
          activeStep.targetPos.y,
          activeStep.targetPos.z
        );
      }
      if (!isSimulationFrozen) {
        viceBay.beaconGroup.rotation.y = elapsed * 0.8;
      }

      const isCelesteActive = store.activeCharacter === 'celeste';
      const activeActor = isCelesteActive ? sim.celeste : sim.phoenix;
      const companionActor = isCelesteActive ? sim.phoenix : sim.celeste;

      // Apply fast-travel or residence interior teleport cleanly
      if (store.pendingTeleportTarget && store.screen === 'playing') {
        const { x: tx, y: targetY, z: tz, withVehicle } = store.pendingTeleportTarget;
        const teleportRoadSample = Math.hypot(tx, tz) > 260 ? sampleBiomeAndHeight(tx, tz) : null;
        const ty =
          typeof targetY === 'number'
            ? targetY
            : teleportRoadSample?.onRoad
            ? teleportRoadSample.height + 0.16
            : groundHeightAt(tx, tz);
        const isShowroomEntrance =
          (Math.hypot(tx - 16.5, tz - -20) < 6) ||
          (Math.hypot(tx - -2375, tz - -5400) < 6) ||
          (Math.hypot(tx - -13575, tz - 5400) < 6) ||
          (Math.hypot(tx - -80, tz - 7400) < 6);
        const isFrostpeakRegion =
          tx < -9000 && tz < -7000 && Math.hypot(tx - -17200, tz - -7050) > 650;
        const isWestridgeRegion = Math.hypot(tx - -21400, tz - -800) <= 450;
        const isOceanviewRegion = Math.hypot(tx - -19200, tz - 5200) <= 450;
        const isSilverSandsRegion = Math.hypot(tx - -10200, tz - 9600) <= 450;
        const isDreamlandRegion = Math.hypot(tx - -6600, tz - 4600) <= 480;
        const isGreenfieldRegion = Math.hypot(tx - -3600, tz - 6600) <= 500;
        const isPortRoyaleRegion = Math.hypot(tx - -100, tz - 7400) <= 480;
        const isEasternFrontierRegion = Math.hypot(tx - 420, tz - 3600) <= 480;
        const scenicHeading = isShowroomEntrance
          ? Math.PI * 0.5
          : isFrostpeakRegion
          ? 0.25
          : isWestridgeRegion || isOceanviewRegion
          ? -Math.PI * 0.55
          : isSilverSandsRegion || isDreamlandRegion || isGreenfieldRegion || isPortRoyaleRegion || isEasternFrontierRegion
          ? 0.0
          : Math.PI;
        activeActor.x = tx;
        activeActor.y = ty;
        activeActor.z = tz;
        activeActor.vy = 0;
        activeActor.heading = scenicHeading;
        activeActor.grounded = true;
        zenithLake.group.visible = Math.hypot(tx - -10400, tz - -5350) <= 1050;
        riverviewTown.group.visible = Math.hypot(tx - -17200, tz - -7050) <= 1050;
        urbanverseAirport.group.visible = Math.hypot(tx - -17400, tz - -2400) <= 1450;
        westridgeCliffs.group.visible = Math.hypot(tx - -21400, tz - -800) <= 1050;
        oceanviewBay.group.visible = Math.hypot(tx - -19200, tz - 5200) <= 1050;
        silverSandsBeach.group.visible = Math.hypot(tx - -10200, tz - 9600) <= 1050;
        dreamlandEntertainment.group.visible = Math.hypot(tx - -6600, tz - 4600) <= 1150;
        greenfieldFarms.group.visible = Math.hypot(tx - -3600, tz - 6600) <= 1150;
        portRoyaleHarbor.group.visible = Math.hypot(tx - -100, tz - 7400) <= 1150;
        easternFrontier.group.visible = Math.hypot(tx - 420, tz - 3600) <= 1150;
        if (zenithLake.group.visible) zenithLake.update(elapsed, dt);
        if (riverviewTown.group.visible) riverviewTown.update(elapsed, dt);
        if (urbanverseAirport.group.visible) urbanverseAirport.update(elapsed, dt);
        if (westridgeCliffs.group.visible) {
          westridgeCliffs.update(elapsed, dt);
        }
        if (oceanviewBay.group.visible) {
          oceanviewBay.update(elapsed, dt);
        }
        if (silverSandsBeach.group.visible) {
          silverSandsBeach.update(elapsed, dt);
        }
        if (dreamlandEntertainment.group.visible) {
          dreamlandEntertainment.update(elapsed, dt, dreamlandOps);
        }
        if (greenfieldFarms.group.visible) {
          greenfieldFarms.update(elapsed, dt, greenfieldOps);
        }
        if (portRoyaleHarbor.group.visible) {
          portRoyaleHarbor.update(elapsed, dt, portRoyaleOps);
        }
        if (easternFrontier.group.visible) {
          easternFrontier.update(elapsed, dt, easternFrontierOps);
        }
        if (withVehicle !== false) {
          if (sim.inVehicle) {
            sim.car.x = tx;
            sim.car.y = ty;
            sim.car.z = tz;
            sim.car.heading = scenicHeading;
            sim.car.speed = 0;
            sportsCar.root.position.set(sim.car.x, sim.car.y, sim.car.z);
            sportsCar.root.rotation.y = sim.car.heading;
          } else {
            sim.car.x = tx + 3.2;
            sim.car.z = tz + 2.4;
            sim.car.y = groundHeightAt(sim.car.x, sim.car.z);
            sim.car.heading = scenicHeading;
            sim.car.speed = 0;
            sportsCar.root.position.set(sim.car.x, sim.car.y, sim.car.z);
            sportsCar.root.rotation.y = sim.car.heading;
          }
        } else if (sim.inVehicle) {
          sim.inVehicle = false;
        }
        sim.camYaw = scenicHeading + Math.PI;
        sim.interiorFloorY = typeof targetY === 'number' && targetY > 1 ? targetY : 0;
        sim.isSeated = false;
        sim.isClimbingLadder = false;
        sim.activeLadder = null;
        sim.isTransitioningVehicle = false;
        playerLocomotion.reset();
        if (sim.inVehicle) {
          vehicleEntryExitCtrl.forceSnapSeated(store.selectedVehicleId, 'driver', 'player');
        } else {
          vehicleEntryExitCtrl.forceResetOnFoot('player');
        }

        const currentVeh =
          GARAGE_VEHICLES.find((v) => v.id === store.selectedVehicleId) || GARAGE_VEHICLES[0];
        const immediatePose = globalCameraManager.computeDesiredPose({
          inVehicle: sim.inVehicle,
          insideBuildingName: null,
          actorPos: { x: activeActor.x, y: activeActor.y, z: activeActor.z },
          carPos: { x: sim.car.x, y: sim.car.y, z: sim.car.z },
          carHeading: sim.car.heading,
          carSpeed: sim.car.speed,
          vehicleCategory: currentVeh.category,
          perspective: store.cameraPerspective,
          camYaw: sim.camYaw,
          camPitch: sim.camPitch,
          moveSpeed: 0,
          isSprinting: false,
          grounded: true,
          isSwimming: false,
          buildings: VICE_BAY_BUILDINGS,
        });
        globalCameraManager.snapCamera(camera, immediatePose);
        sim.telemetryTimer = 0.2;
        store.clearPendingTeleport();
      }

      const playerWorldX = sim.inVehicle ? sim.car.x : activeActor.x;
      const playerWorldY = sim.inVehicle ? sim.car.y : activeActor.y;
      const playerWorldZ = sim.inVehicle ? sim.car.z : activeActor.z;

      // Phase 1 sun anchor: target = player (texel-snapped to eliminate shimmer), daytime offset = (28, 24, 12)
      const focusX = store.screen === 'playing' ? playerWorldX : 0;
      const focusY = store.screen === 'playing' ? playerWorldY : 0;
      const focusZ = store.screen === 'playing' ? playerWorldZ : 14;
      const arcBlend = Math.min(1, lightingFrame.sunsetFactor * 0.9 + lightingFrame.nightFactor);
      const p1Len = Math.hypot(PHASE1_SUN_OFFSET.x, PHASE1_SUN_OFFSET.y, PHASE1_SUN_OFFSET.z) || 1;
      const dirX = THREE.MathUtils.lerp(PHASE1_SUN_OFFSET.x / p1Len, lightingFrame.sunDirection.x, arcBlend);
      const dirY = THREE.MathUtils.lerp(
        PHASE1_SUN_OFFSET.y / p1Len,
        Math.max(0.32, lightingFrame.sunDirection.y),
        arcBlend
      );
      const dirZ = THREE.MathUtils.lerp(PHASE1_SUN_OFFSET.z / p1Len, lightingFrame.sunDirection.z, arcBlend);
      const dirLen = Math.hypot(dirX, dirY, dirZ) || 1;
      const rawSx = goldenHdriActive ? goldenSunDir.x : dirX / dirLen;
      const rawSy = goldenHdriActive ? goldenSunDir.y : dirY / dirLen;
      const rawSz = goldenHdriActive ? goldenSunDir.z : dirZ / dirLen;
      // Keep daytime sun strictly between 15° and 20° above the horizon for grounded long shadows
      const clampedSun =
        nightFactor > 0.45
          ? { x: rawSx, y: rawSy, z: rawSz }
          : clampSunDirectionElevation(
              { x: rawSx, y: rawSy, z: rawSz },
              SUN_SHADOW_MIN_ELEVATION_DEG,
              SUN_SHADOW_MAX_ELEVATION_DEG
            );
      const sx = clampedSun.x;
      const sy = clampedSun.y;
      const sz = clampedSun.z;
      latestSunDir.x = sx;
      latestSunDir.y = sy;
      latestSunDir.z = sz;
      worldAtmosphere.setVisualSunDirection(latestSunDir);

      // Fit near & wide shadow frustums tightly around what the camera actually sees
      camera.getWorldDirection(_camFwdDir);
      const nearFitted = computeCameraFittedShadowFocus(
        focusX,
        focusY,
        focusZ,
        _camFwdDir.x,
        _camFwdDir.z,
        currentDualShadowConfig.near.frustumRadiusM * 0.55
      );
      const shadowAnchor = computeTexelSnappedShadowAnchor(
        nearFitted.x,
        nearFitted.y,
        nearFitted.z,
        currentDualShadowConfig.near,
        latestSunDir
      );
      sunLight.target.position.set(shadowAnchor.x, shadowAnchor.y, shadowAnchor.z);
      sunLight.target.updateMatrixWorld();
      const nearSunArm = currentDualShadowConfig.near.frustumRadiusM * 1.9;
      sunLight.position.set(
        shadowAnchor.x + sx * nearSunArm,
        shadowAnchor.y + sy * nearSunArm,
        shadowAnchor.z + sz * nearSunArm
      );

      if (sunLightWide.visible) {
        const wideFitted = computeCameraFittedShadowFocus(
          focusX,
          focusY,
          focusZ,
          _camFwdDir.x,
          _camFwdDir.z,
          115
        );
        const wideAnchor = computeTexelSnappedShadowAnchor(
          wideFitted.x,
          wideFitted.y,
          wideFitted.z,
          currentDualShadowConfig.wide,
          latestSunDir
        );
        sunLightWide.target.position.set(wideAnchor.x, wideAnchor.y, wideAnchor.z);
        sunLightWide.target.updateMatrixWorld();
        const sunArmWide = currentDualShadowConfig.wide.frustumRadiusM * 1.65;
        sunLightWide.position.set(
          wideAnchor.x + sx * sunArmWide,
          wideAnchor.y + sy * sunArmWide,
          wideAnchor.z + sz * sunArmWide
        );
      }
      hemiLight.position.set(shadowAnchor.x, shadowAnchor.y + 60, shadowAnchor.z);

      // Snap single pooled streetlamp point light to nearest lamp at dusk/night
      if (lampOnFactor > 0.12 && viceBay.streetLampPositions.length > 0) {
        let bestDistSq = 28 * 28;
        let bestLamp: { x: number; y: number; z: number } | null = null;
        for (const lamp of viceBay.streetLampPositions) {
          const dx = lamp.x - playerWorldX;
          const dz = lamp.z - playerWorldZ;
          const d2 = dx * dx + dz * dz;
          if (d2 < bestDistSq) {
            bestDistSq = d2;
            bestLamp = lamp;
          }
        }
        if (bestLamp) {
          streetPoolLight.position.set(bestLamp.x, bestLamp.y, bestLamp.z);
          streetPoolLight.intensity = lampOnFactor * 42;
        } else {
          streetPoolLight.intensity = 0;
        }
      } else {
        streetPoolLight.intensity = 0;
      }

      // Position single pooled vehicle headlight spotlight ahead of the active car when headlights are ON
      const carSin = Math.sin(sim.car.heading);
      const carCos = Math.cos(sim.car.heading);
      vehicleHeadlightSpot.position.set(
        sim.car.x + carSin * 2.15,
        sim.car.y + 0.92,
        sim.car.z + carCos * 2.15
      );
      vehicleHeadlightSpot.target.position.set(
        sim.car.x + carSin * 20,
        sim.car.y + 0.15,
        sim.car.z + carCos * 20
      );
      vehicleHeadlightSpot.target.updateMatrixWorld();
      const headlightsEffect =
        store.headlightsOn && (nightFactor > 0.15 || weatherParams.rainStreakCount > 0 || sim.inVehicle)
          ? (0.28 + nightFactor * 0.72) * 34
          : 0;
      vehicleHeadlightSpot.intensity = headlightsEffect;

      // Position pooled crimson brake-light point light directly behind the sports car rear bumper to redden PBR asphalt
      const activeBrakeState = computeBrakeLightState({
        isBraking: sim.inVehicle && vehicleLightsState.isBraking,
        isReversing: sim.inVehicle && vehicleLightsState.isReversing,
        isStoppedOrSlow: sim.inVehicle && Math.abs(sim.car.speed) < 0.8,
        isParkedRunning: !sim.inVehicle,
        nightFactor,
      });
      brakeRoadPointLight.position.set(
        sim.car.x - carSin * 2.75,
        sim.car.y + 0.56,
        sim.car.z - carCos * 2.75
      );
      brakeRoadPointLight.intensity = activeBrakeState.pointLightIntensity;
      if (!sim.inVehicle) {
        sportsCar.brakeLightMat.emissiveIntensity = activeBrakeState.emissiveIntensity;
        sportsCar.brakeGlow?.applyState(activeBrakeState);
      }

      // Update Living City Traffic, Named Daily-Schedule NPCs, City Safety Patrol, 512m Terrain Chunks & Region Streaming (frozen on pause)
      let closestNamedNPC = null;
      let currentSafetyAlert = policeManager.safetyAlertLevel;
      if (!isSimulationFrozen) {
        const streamX = store.screen === 'playing' ? playerWorldX : 0;
        const streamZ = store.screen === 'playing' ? playerWorldZ : 14;
        terrainChunkManager.update(streamX, streamZ, isSoftwareGl, elapsed, activeChunkRadius);
        environmentDetails.update(
          streamX,
          streamZ,
          isSoftwareGl || isMobileQuality,
          groundHeightAt
        );
        interiorStreaming.update(
          streamX,
          streamZ,
          isSoftwareGl || isMobileQuality
        );
        treeSpeciesSystem.update(
          streamX,
          streamZ,
          elapsed,
          weatherFrame.wind.normalizedStrength,
          store.season,
          isSoftwareGl || isMobileQuality,
          groundHeightAt
        );
        biomeVegetationSystem.update(
          streamX,
          streamZ,
          elapsed,
          weatherFrame.wind.normalizedStrength,
          surfaceWetness,
          isSoftwareGl || isMobileQuality,
          groundHeightAt
        );
        worldStreaming.update(dt, elapsed, playerWorldX, playerWorldZ);
        railwayEngine.step(dt, activeHour);
        railwayVisuals.update(railwayEngine, streamX, streamZ, elapsed);
        aviationAtc.step(dt, activeHour);
        aviationVisuals.update(aviationAtc, streamX, streamZ);
        marineEngine.step(dt, activeHour);
        marineVisuals.update(marineEngine, streamX, streamZ, elapsed);
        publicTransportVisuals.update(dt, activeHour, { x: streamX, z: streamZ }, livingCity.nsSignalState);
        globalCoordinatedTraffic.step(dt, activeHour);
        if (
          isNearViceBayCore ||
          isNearMetrovaleCore ||
          isNearSunridgeCore ||
          isNearIronridgeCore ||
          isNearWestridgeCore ||
          isNearOceanviewCore ||
          isNearSilverSandsCore ||
          isNearDreamlandCore ||
          isNearGreenfieldCore ||
          isNearPortRoyaleCore ||
          isNearEasternFrontierCore
        ) {
          livingCity.update(
            dt,
            playerWorldX,
            playerWorldZ,
            activeHour,
            stage3Crowd.actors.map((a) => ({
              x: a.rig.root.position.x,
              z: a.rig.root.position.z,
            }))
          );
        }

        // Wet-surface footstep drop rings (crowd) & vehicle tire spray (player + traffic fleet)
        const outdoorsWetness = Math.max(
          0.42,
          surfaceWetness,
          weatherFrame.rainIntensity,
          isRainingNow ? 0.95 : 0
        );
        const roadWetness = Math.max(
          0.52,
          surfaceWetness,
          weatherFrame.rainIntensity,
          isRainingNow ? 1.0 : 0
        );

        // Moving crowd pedestrians: throw a ring of drops wherever each foot lands (stride-locked)
        for (let ci = 0; ci < stage3Crowd.actors.length; ci++) {
          const act = stage3Crowd.actors[ci];
          const role = act.spec.role;
          if (role !== 'walker' && role !== 'stroller' && role !== 'jogger') continue;
          const ax = act.rig.root.position.x;
          const ay = act.rig.root.position.y;
          const az = act.rig.root.position.z;
          if (Math.hypot(ax - camera.position.x, az - camera.position.z) > 38) continue;
          const prev = sim.crowdLastPos.get(act.spec.id);
          if (!prev) {
            sim.crowdLastPos.set(act.spec.id, { x: ax, z: az, dist: 0, side: ci % 2 === 0 ? 1 : -1 });
            continue;
          }
          const stepDist = Math.hypot(ax - prev.x, az - prev.z);
          prev.x = ax;
          prev.z = az;
          prev.dist += stepDist;
          const strideLen = role === 'jogger' ? 0.95 : role === 'walker' ? 0.68 : 0.56;
          if (stepDist > 0.002 && stepDist < 2.0 && prev.dist >= strideLen) {
            prev.dist -= strideLen;
            prev.side *= -1;
            const yaw = act.rig.root.rotation.y;
            const fx = ax + Math.cos(yaw) * prev.side * 0.14;
            const fz = az - Math.sin(yaw) * prev.side * 0.14;
            wetSplashSpray.spawnFootstepRing(
              fx,
              ay,
              fz,
              outdoorsWetness * (role === 'jogger' ? 1.0 : 0.85),
              role === 'jogger' ? 0.7 : 0
            );
          }
        }

        // Player vehicle tire spray (twin rear rooster tails + lighter front mist)
        if (Math.abs(sim.car.speed) > 0.7 && !activeSpec.isWatercraft) {
          const cSin = Math.sin(sim.car.heading);
          const cCos = Math.cos(sim.car.heading);
          const rightX = cCos;
          const rightZ = -cSin;
          const rearBack = -1.48;
          const frontFwd = 1.38;
          const halfTrack = 1.02;
          const cY = sim.car.y;
          // Rear tires
          wetSplashSpray.spawnTireSprayBurst(
            {
              x: sim.car.x + rightX * halfTrack + cSin * rearBack,
              y: cY,
              z: sim.car.z + rightZ * halfTrack + cCos * rearBack,
              fwdX: cSin,
              fwdZ: cCos,
              speedMps: sim.car.speed * 1.4,
              widthScale: 1.05,
              isRear: true,
            },
            dt,
            roadWetness
          );
          wetSplashSpray.spawnTireSprayBurst(
            {
              x: sim.car.x - rightX * halfTrack + cSin * rearBack,
              y: cY,
              z: sim.car.z - rightZ * halfTrack + cCos * rearBack,
              fwdX: cSin,
              fwdZ: cCos,
              speedMps: sim.car.speed * 1.4,
              widthScale: 1.05,
              isRear: true,
            },
            dt,
            roadWetness
          );
          // Front tires (subtle lower mist)
          wetSplashSpray.spawnTireSprayBurst(
            {
              x: sim.car.x + rightX * halfTrack + cSin * frontFwd,
              y: cY,
              z: sim.car.z + rightZ * halfTrack + cCos * frontFwd,
              fwdX: cSin,
              fwdZ: cCos,
              speedMps: sim.car.speed * 1.2,
              widthScale: 0.85,
              isRear: false,
            },
            dt,
            roadWetness
          );
          wetSplashSpray.spawnTireSprayBurst(
            {
              x: sim.car.x - rightX * halfTrack + cSin * frontFwd,
              y: cY,
              z: sim.car.z - rightZ * halfTrack + cCos * frontFwd,
              fwdX: cSin,
              fwdZ: cCos,
              speedMps: sim.car.speed * 1.2,
              widthScale: 0.85,
              isRear: false,
            },
            dt,
            roadWetness
          );
        }

        // Moving Living City traffic fleet tire spray (within 85 m of camera)
        const fleet = livingCity.getTrafficFleet();
        for (let vi = 0; vi < fleet.length; vi++) {
          const tc = fleet[vi];
          const spd = Math.abs(tc.currentSpeed);
          if (spd < 0.7) continue;
          const vx = tc.mesh.position.x;
          const vy = tc.mesh.position.y;
          const vz = tc.mesh.position.z;
          if (Math.hypot(vx - camera.position.x, vz - camera.position.z) > 85) continue;
          const fwdZ = tc.dirZ >= 0 ? 1 : -1;
          const isBike = tc.vehicleClass === 'motorcycle';
          const isHeavy =
            tc.vehicleClass === 'bus' ||
            tc.vehicleClass === 'delivery_van' ||
            tc.vehicleClass === 'municipal_service';
          const rearZOffset = isHeavy ? -2.85 : isBike ? -0.75 : -1.55;
          const trackX = isBike ? 0 : isHeavy ? 1.12 : 0.88;
          const widthScale = isBike ? 0.55 : isHeavy ? 1.32 : 0.96;

          if (isBike) {
            wetSplashSpray.spawnTireSprayBurst(
              {
                x: vx,
                y: vy,
                z: vz + rearZOffset * fwdZ,
                fwdX: 0,
                fwdZ,
                speedMps: spd,
                widthScale,
                isRear: true,
              },
              dt,
              roadWetness
            );
          } else {
            wetSplashSpray.spawnTireSprayBurst(
              {
                x: vx - trackX,
                y: vy,
                z: vz + rearZOffset * fwdZ,
                fwdX: 0,
                fwdZ,
                speedMps: spd,
                widthScale,
                isRear: true,
              },
              dt,
              roadWetness
            );
            wetSplashSpray.spawnTireSprayBurst(
              {
                x: vx + trackX,
                y: vy,
                z: vz + rearZOffset * fwdZ,
                fwdX: 0,
                fwdZ,
                speedMps: spd,
                widthScale,
                isRear: true,
              },
              dt,
              roadWetness
            );
          }
        }

        wetSplashSpray.update(dt, camera);
        npcSystem.setTalkingNpcId(store.activeConversationNpcId);
        closestNamedNPC = npcSystem.update(
          dt,
          activeHour,
          store.weather,
          playerWorldX,
          playerWorldZ,
          livingCity.nsGreenLight,
          elapsed
        );
        stage3Crowd.update(dt, elapsed, playerWorldX, playerWorldZ);
        stage6Nature.update(elapsed, dt, 1.0);
        npcEcosystem.stepFrame({
          dtSec: dt,
          gameHour: activeHour,
          weather: store.weather,
          season: store.season,
          playerX: playerWorldX,
          playerZ: playerWorldZ,
          isMobileOrSoftwareGl: isSoftwareGl || store.selectedPlatform === 'mobile',
        });
        getWorldEconomyEcosystem().observeGameClock(activeHour, {
          season: store.season,
          weather: store.weather,
          primaryBankBalance: store.bankBalance,
        });
        getWorldEcosystemPhase106To110().observeGameClock(activeHour, {
          season: store.season,
          weather: store.weather,
        });
        getWorldEcosystemPhase111To115().observeGameClock(activeHour, {
          season: store.season,
          weather: store.weather,
        });
        getWorldEcosystemPhase116To120().observeGameClock(activeHour, {
          weather: store.weather,
        });
        const playerHorizSpeedMps = sim.inVehicle
          ? Math.abs(sim.car.speed)
          : Math.hypot(
              globalPhysicsManager.characterController.velocity.x,
              globalPhysicsManager.characterController.velocity.z
            );
        const isWatercraft = sim.inVehicle && Boolean(activeSpec.isWatercraft);
        const isRoadVehicle = sim.inVehicle && !isWatercraft;
        animalManager.update(
          dt,
          elapsed,
          playerWorldX,
          playerWorldZ,
          activeHour,
          store.weather,
          playerHorizSpeedMps,
          store.season,
          {
            isDrivingRoadVehicle: isRoadVehicle,
            isDrivingWatercraft: isWatercraft,
          }
        );
        const currentSpeedKmh = sim.inVehicle ? Math.round(Math.abs(sim.car.speed) * 8.0) : 0;
        if (store.pendingEmergencyDispatch) {
          policeManager.triggerDispatchResponse(store.pendingEmergencyDispatch);
          livingCity.dispatchEmergencyService(store.pendingEmergencyDispatch);
          store.clearPendingEmergencyDispatch();
        }
        if (sim.incidentCooldownTimer > 0) {
          sim.incidentCooldownTimer = Math.max(0, sim.incidentCooldownTimer - dt);
        }
        if (isNearViceBayCore || policeManager.wantedLevel > 0 || policeManager.wantedStatus === 'busted') {
          currentSafetyAlert = policeManager.update(
            dt,
            elapsed,
            currentSpeedKmh,
            playerWorldX,
            playerWorldZ
          );
          // Play distance-attenuated police siren while pursuit is active
          if (policeManager.isSirenActive()) {
            const closestCruiserDist = policeManager.getClosestActiveCruiserDistance(
              playerWorldX,
              playerWorldZ
            );
            if (closestCruiserDist < 120) {
              soundEngine.playEmergencySirenPulse(
                policeManager.getSirenHighTone(),
                closestCruiserDist
              );
            }
          }
          // Handle one-shot bust / escape transitions cleanly
          const bustEvt = policeManager.consumePendingBustEvent();
          if (bustEvt) {
            store.resolvePoliceBust(bustEvt.fine, bustEvt.reason, bustEvt.stars);
            if (sim.inVehicle) {
              sim.car.speed = 0;
            }
            sim.incidentCooldownTimer = Math.max(sim.incidentCooldownTimer, 8);
          } else if (policeManager.consumePendingEscapeEvent()) {
            store.notifyPoliceEscaped();
          }
        }
      }

      const activeWindSpeedMs = weatherFrame.wind.speedMs;
      const activeWindDirX = Math.cos(weatherFrame.wind.directionRad);
      const activeWindDirZ = Math.sin(weatherFrame.wind.directionRad);
      const activeIsIndoors = lastIndoorBuildingType !== null;

      // STARTUP / PLATFORM_SELECT / TITLE CAMERA TOUR
      if (
        store.screen === 'startup' ||
        store.screen === 'platform_select' ||
        store.screen === 'title'
      ) {
        if (store.screen === 'title') {
          // Screen 1 Main Menu Hero Shot: Frame Phoenix Carter (left) and his sports car (right) overlooking Ocean Drive, Vice Bay skyline & coastal Ferris wheel
          const subtleSway = Math.sin(elapsed * 0.45) * 0.45;
          const subtleBob = Math.cos(elapsed * 0.35) * 0.12;
          phoenixRig.root.visible = true;
          phoenixRig.root.position.set(-2.3, sim.phoenix.y, 13.5);
          phoenixRig.root.rotation.y = Math.PI;
          animateCharacterRig(phoenixRig, 0, true, elapsed, dt, true, false, {
            bodyLanguage: 'confident',
            expression: 'neutral',
            windSpeedMs: activeWindSpeedMs,
            windDirX: activeWindDirX,
            windDirZ: activeWindDirZ,
            heading: Math.PI,
            distanceMeters: 0,
          });

          sportsCar.root.position.set(3.2, sim.car.y, 11.5);
          sportsCar.root.rotation.y = Math.PI + 0.14;

          camera.position.set(0.3 + subtleSway, 2.35 + subtleBob, 20.4);
          camera.lookAt(1.2, 1.65, -12);
        } else {
          // Scene 2 Cinematic Aerial Flyover above coastal bay framing skyscrapers, highway, harbour & suspension bridge
          const sway = Math.sin(elapsed * 0.22);
          camera.position.set(
            sway * 28,
            32 + Math.cos(elapsed * 0.3) * 3.0,
            56 + Math.cos(elapsed * 0.18) * 8
          );
          camera.lookAt(sway * 4, 7.5, -18);
        }

        if (store.screen !== 'title') {
          animateCharacterRig(phoenixRig, 0, true, elapsed, dt, true, false, {
            windSpeedMs: activeWindSpeedMs,
            windDirX: activeWindDirX,
            windDirZ: activeWindDirZ,
            distanceMeters: 0,
          });
        }
        animateCharacterRig(celesteRig, 0, true, elapsed, dt, false, false, {
          windSpeedMs: activeWindSpeedMs,
          windDirX: activeWindDirX,
          windDirZ: activeWindDirZ,
          distanceMeters: 4,
        });

        planarRoadReflections.render(renderer, scene, camera, {
          elapsed,
          rainIntensity: latestWeatherFrame.rainIntensity,
          nightFactor,
          fogColor:
            scene.fog instanceof THREE.Fog || scene.fog instanceof THREE.FogExp2
              ? scene.fog.color
              : undefined,
          fogDensity:
            scene.fog instanceof THREE.FogExp2
              ? scene.fog.density
              : scene.fog instanceof THREE.Fog
                ? 1.4 / Math.max(90, scene.fog.far)
                : undefined,
        });
        lagoonPlanarReflection.render(renderer, scene, camera, lagoonHiddenObjects);
        camera.updateMatrixWorld();
        weatherPostFX.applySunLight({
          sunDirection: latestSunDir,
          sunColorHex: goldenHdriActive
            ? POLY_HAVEN_GOLDEN_HOUR_SUN_COLOR_HEX
            : latestLightingFrame.sunColorHex,
          cloudCoverage: goldenHdriActive ? 0.1 : latestWeatherFrame.cloudCoverage,
          rainIntensity: latestWeatherFrame.rainIntensity,
          nightFactor: goldenHdriActive ? 0 : nightFactor,
          sunsetFactor: goldenHdriActive ? 0.72 : latestLightingFrame.sunsetFactor,
          isIndoors: Boolean(latestWeatherFrame.isIndoorsSheltered),
        });
        weatherPostFX.applyMotionBlur({
          dt,
          enabled: false,
          resetHistory: true,
          runner: {
            feetX: sim.inVehicle ? sim.car.x : activeActor.x,
            feetY: sim.inVehicle ? sim.car.y : activeActor.y,
            feetZ: sim.inVehicle ? sim.car.z : activeActor.z,
            heightM: sim.inVehicle ? 1.55 : 1.75,
            innerRadiusM: sim.inVehicle ? 2.35 : 0.72,
            outerRadiusM: sim.inVehicle ? 3.35 : 1.32,
          },
        });
        weatherPostFX.applyAmbientOcclusion({
          isIndoors: Boolean(latestWeatherFrame.isIndoorsSheltered),
        });
        weatherPostFX.applyVolumetricLight({
          sunDirection: latestSunDir,
          sunColorHex: goldenHdriActive
            ? POLY_HAVEN_GOLDEN_HOUR_SUN_COLOR_HEX
            : latestLightingFrame.sunColorHex,
          skyColorHex: hemiLight.color.getHex(),
          sunLight,
          sunLightWide,
          cloudCoverage: goldenHdriActive ? 0.1 : latestWeatherFrame.cloudCoverage,
          rainIntensity: latestWeatherFrame.rainIntensity,
          nightFactor: goldenHdriActive ? 0 : nightFactor,
          sunsetFactor: goldenHdriActive ? 0.72 : latestLightingFrame.sunsetFactor,
          isIndoors: Boolean(latestWeatherFrame.isIndoorsSheltered),
        });
        weatherPostFX.render(activePostFXEnabled);
        hasRenderedOnce = true;
        if (isSoftwareGl) afterDraw(tick);
        else frameId = requestAnimationFrame(tick);
        return;
      }

      // ACTIVE GAMEPLAY UPDATE (strictly frozen during Pause or blocking Modals)
      if (store.screen === 'playing' && !isSimulationFrozen) {
        sim.camYaw += inputHub.cameraYawDelta;
        sim.camPitch = clampCameraPitchRad(sim.camPitch + inputHub.cameraPitchDelta);
        if (Math.abs(inputHub.cameraZoomDelta) > 1e-4) {
          sim.targetCamZoomDist = clampCameraZoomDist(
            sim.targetCamZoomDist + inputHub.cameraZoomDelta
          );
          inputHub.cameraZoomDelta = 0;
        }
        sim.camZoomDist = THREE.MathUtils.damp(sim.camZoomDist, sim.targetCamZoomDist, 10, dt);
        inputHub.cameraYawDelta = 0;
        inputHub.cameraPitchDelta = 0;

        if (inputHub.keysHeld.has('KeyQ')) sim.camYaw += 1.8 * dt;
        if (inputHub.keysHeld.has('KeyR')) sim.camYaw -= 1.8 * dt;

        if (inputHub.consumeJustPressed('KeyH')) {
          store.toggleHeadlights();
        }
        if (inputHub.consumeJustPressed('KeyV')) {
          store.cycleCameraPerspective();
        }
        if (inputHub.consumeJustPressed('KeyC')) {
          if (sim.isSeated) {
            sim.isSeated = false;
            sim.standingUpTimer = 0.42;
            soundEngine.playFootstep(false);
          } else if (sim.inVehicle && !vehicleEntryExitCtrl.isBusy() && !sim.isTransitioningVehicle) {
            const beganExit = vehicleEntryExitCtrl.beginExit({
              car: {
                vehicleId: store.selectedVehicleId,
                specId: store.selectedVehicleId,
                x: sim.car.x,
                y: sim.car.y,
                z: sim.car.z,
                heading: sim.car.heading,
                physicsDomain: getVehicleById(store.activeCatalogVehicleId).physicsDomain,
                speed: sim.car.speed,
              },
              buildings: cachedCollidableBuildings,
              dynamicObstacles: dynamicColliders,
              allowWaterExit: Boolean(activeSpec.isWatercraft),
            });
            if (beganExit) {
              sim.isTransitioningVehicle = true;
              sim.vehicleExitAnimTimer = 0.85;
              playerLocomotion.reset();
              soundEngine.playVehicleDoor(false);
            }
          } else if (!sim.inVehicle && !vehicleEntryExitCtrl.isBusy() && !sim.isTransitioningVehicle) {
            const nearBench = findNearestStage8Bench(activeActor.x, activeActor.z, 2.8);
            const distCar = Math.hypot(activeActor.x - sim.car.x, activeActor.z - sim.car.z);
            if (nearBench && distCar > 3.2) {
              activeActor.x = nearBench.x;
              activeActor.z = nearBench.z;
              activeActor.heading = nearBench.facingRad;
              sim.isSeated = true;
              sim.isCrouching = false;
              playerLocomotion.reset();
              soundEngine.playFootstep(false);
            } else if (distCar <= 4.8) {
              const beganEntry = vehicleEntryExitCtrl.beginEntry({
                actor: activeActor,
                vehicle: {
                  vehicleId: store.selectedVehicleId,
                  specId: store.selectedVehicleId,
                  name: activeSpec.name,
                  x: sim.car.x,
                  y: sim.car.y,
                  z: sim.car.z,
                  heading: sim.car.heading,
                  physicsDomain: getVehicleById(store.activeCatalogVehicleId).physicsDomain,
                },
                seatRole: 'driver',
                occupantId: 'player',
              });
              if (beganEntry) {
                sim.isSeated = false;
                sim.isCrouching = false;
                sim.isTransitioningVehicle = true;
                sim.vehicleEntryAnimTimer = 0.85;
                playerLocomotion.reset();
                soundEngine.playVehicleDoor(true);
              }
            }
          }
        }
        if (inputHub.consumeJustPressed('KeyI') && !sim.inVehicle) {
          const people = stage3Crowd.getActorPositions();
          let bestPerson: { id: string; name: string; x: number; z: number; dist: number } | null = null;
          for (const p of people) {
            const d = Math.hypot(p.x - activeActor.x, p.z - activeActor.z);
            if (d <= 12 && (!bestPerson || d < bestPerson.dist)) {
              bestPerson = { id: p.id, name: p.name, x: p.x, z: p.z, dist: d };
            }
          }
          const speakerName =
            bestPerson?.name ??
            STAGE8_RESIDENT_NAMES[Math.floor(elapsed) % STAGE8_RESIDENT_NAMES.length];
          if (bestPerson) {
            stage3Crowd.triggerGreetWave(bestPerson.id, activeActor.x, activeActor.z, 3.6);
          }
          sim.greetAnimTimer = 0.9;
          const greeting = buildStage8ShopDirection(activeActor.x, activeActor.z, speakerName, 'BAKERY');
          (window as unknown as { __URBANVERSE_STAGE8_EVENT__?: (p: typeof greeting) => void })
            .__URBANVERSE_STAGE8_EVENT__?.(greeting);
        }
        if (inputHub.consumeJustPressed('KeyZ') || inputHub.consumeJustPressed('ControlLeft')) {
          if (!sim.inVehicle && !sim.isSeated && !sim.isClimbingLadder && !sim.isTransitioningVehicle) {
            sim.isCrouching = !sim.isCrouching;
          }
        }
        if (inputHub.consumeJustPressed('AltLeft') || inputHub.consumeJustPressed('CapsLock')) {
          sim.walkToggleActive = !sim.walkToggleActive;
        }
        if (inputHub.consumeJustPressed('KeyT')) {
          liveTimeOfDay = skipAheadTimeOfDay(liveTimeOfDay);
          lastSyncedStoreHour = liveTimeOfDay;
          timeSyncTimer = 0;
          store.setTimeOfDay(liveTimeOfDay);
        }
        sim.interactAnimTimer = Math.max(0, sim.interactAnimTimer - dt);
        sim.reachingTimer = Math.max(0, sim.reachingTimer - dt);
        sim.standingUpTimer = Math.max(0, sim.standingUpTimer - dt);
        sim.greetAnimTimer = Math.max(0, sim.greetAnimTimer - dt);
        sim.vehicleEntryAnimTimer = Math.max(0, sim.vehicleEntryAnimTimer - dt);
        sim.vehicleExitAnimTimer = Math.max(0, sim.vehicleExitAnimTimer - dt);

        const autoHeadlightsOn = nightFactor > 0.22 || weatherParams.rainStreakCount > 0;
        const headlightsActive = store.headlightsOn || autoHeadlightsOn;
        const showHeadlightCones =
          headlightsActive && (nightFactor > 0.2 || weatherParams.rainStreakCount > 0);
        sportsCar.headlightMat.emissiveIntensity = headlightsActive ? 1.85 : 0.08;
        sportsCar.headlightBeamLeft.visible = showHeadlightCones;
        sportsCar.headlightBeamRight.visible = showHeadlightCones;

        const activeCatalogVeh = getVehicleById(store.activeCatalogVehicleId);

        // Assemble nearby enterable vehicles (active car + persistent fleet) for Phase 55
        candidateEnterableVehicles.length = 0;
        candidateEnterableVehicles.push({
          vehicleId: store.selectedVehicleId,
          specId: store.selectedVehicleId,
          name: activeSpec.name,
          x: sim.car.x,
          y: sim.car.y,
          z: sim.car.z,
          heading: sim.car.heading,
          physicsDomain: activeCatalogVeh.physicsDomain,
          seatCount: activeSpec.isWatercraft || activeSpec.category === 'Motorcycle' ? 1 : 2,
          speed: sim.car.speed,
        });
        let nearestParkedVehicleRecord = null as (typeof store.persistentVehicleFleet)[number] | null;
        let nearestParkedDist = 5.4;
        if (!sim.inVehicle) {
          for (const rec of store.persistentVehicleFleet) {
            if (rec.specId === store.selectedVehicleId) continue;
            const d = Math.hypot(activeActor.x - rec.x, activeActor.z - rec.z);
            if (d < 8.5) {
              candidateEnterableVehicles.push({
                vehicleId: rec.specId,
                specId: rec.specId,
                name: rec.name,
                x: rec.x,
                y: rec.y,
                z: rec.z,
                heading: rec.heading,
                physicsDomain: 'road_4wheel',
                seatCount: 2,
                speed: rec.speed,
              });
            }
            if (d < nearestParkedDist) {
              nearestParkedDist = d;
              nearestParkedVehicleRecord = rec;
            }
          }
        }
        const distToCar = Math.hypot(activeActor.x - sim.car.x, activeActor.z - sim.car.z);
        const nearestEnterableVeh =
          !sim.inVehicle && !sim.isTransitioningVehicle
            ? findNearestEnterableVehicle(
                activeActor.x,
                activeActor.z,
                candidateEnterableVehicles,
                vehicleEntryExitCtrl.occupancy,
                5.5,
                'player',
                'driver'
              )
            : null;

        const nearbyLadder =
          !sim.inVehicle && !sim.isTransitioningVehicle
            ? sim.isClimbingLadder && sim.activeLadder
              ? sim.activeLadder
              : findNearbyLadderZone(activeActor.x, activeActor.y, activeActor.z)
            : null;
        const nearbyOutdoorSeat =
          !sim.inVehicle && !sim.isSeated && !sim.isClimbingLadder && !sim.isTransitioningVehicle
            ? findNearbyOutdoorSeat(activeActor.x, activeActor.y, activeActor.z)
            : null;
        const nearbyCarryZone =
          !sim.inVehicle && !sim.isSeated && !sim.isClimbingLadder && !sim.isTransitioningVehicle
            ? findNearbyCarryZone(
                activeActor.x,
                activeActor.y,
                activeActor.z,
                sim.isCarryingCargo,
                sim.activeCargoId
              )
            : null;

        const activeTriggerZone = !sim.inVehicle
          ? findActiveMissionTriggerZone(activeActor.x, activeActor.z, store.activeMissionId)
          : null;
        const nearbyShowroomBay = !sim.inVehicle
          ? findNearestShowroomDisplayBay(activeActor.x, activeActor.z, 3.6)
          : null;
        const nearbyShopZone = !sim.inVehicle
          ? findNearbyShopZone(activeActor.x, activeActor.z)
          : null;
        const buildingAccess = !sim.inVehicle
          ? inspectNearbyBuildingAccess(
              activeActor.x,
              activeActor.z,
              store.unlockedBuildingIds
            )
          : null;

        const nearFuelStation = worldStreaming.isNearFuelStation(
          sim.inVehicle ? sim.car.x : activeActor.x,
          sim.inVehicle ? sim.car.z : activeActor.z
        );
        const nearbyViceBayObj = findNearestViceBayInteractable(
          sim.inVehicle ? sim.car.x : activeActor.x,
          sim.inVehicle ? sim.car.y : activeActor.y,
          sim.inVehicle ? sim.car.z : activeActor.z
        );
        const activeViceBayObj = sim.inVehicle
          ? nearbyViceBayObj?.type === 'garage_service'
            ? nearbyViceBayObj
            : null
          : nearbyViceBayObj;

        // Device-neutral contextual prompts (zero hardcoded keyboard hints — desktop HUD adds [E] badge cleanly)
        let interactionPrompt: string | null = null;
        let insideBuildingName: string | null = null;

        const nearbyCrowdNpc = !sim.inVehicle ? npcSystem.lastNearbyCrowdCitizen : null;
        const nearbyFriendlyAnimal = !sim.inVehicle ? animalManager.closestInteractableAnimal : null;

        if (sim.isTransitioningVehicle || vehicleEntryExitCtrl.isBusy()) {
          interactionPrompt = null;
        } else if (sim.isClimbingLadder && sim.activeLadder) {
          interactionPrompt = `Climbing ${sim.activeLadder.label} (Move Up/Down · Jump/E to Dismount)`;
        } else if (sim.isSeated) {
          interactionPrompt = 'Stand Up';
        } else if (nearFuelStation && sim.inVehicle) {
          interactionPrompt = `Refuel & Service ${activeSpec.name}`;
        } else if (sim.inVehicle && activeViceBayObj?.type === 'garage_service') {
          interactionPrompt = activeViceBayObj.promptAction.replace(/^Press \[E\]\s*[—-]?\s*/i, '');
        } else if (nearbyShowroomBay) {
          const baySpec =
            GARAGE_VEHICLES.find((v) => v.id === nearbyShowroomBay.specId) ?? GARAGE_VEHICLES[0];
          const isBayOwned = store.ownedVehicleIds.includes(baySpec.id);
          interactionPrompt = isBayOwned
            ? `Inspect ${baySpec.name} (Owned)`
            : `Inspect ${baySpec.name} ($${(baySpec.price ?? 85000).toLocaleString()})`;
        } else if (nearbyShopZone) {
          const shopHours = isShopOpenAtHour(nearbyShopZone.id, activeHour);
          interactionPrompt = shopHours.isOpen
            ? nearbyShopZone.promptText
            : `${nearbyShopZone.shopName} (Closed · ${shopHours.hoursLabel})`;
        } else if (nearbyCarryZone) {
          interactionPrompt =
            nearbyCarryZone.kind === 'pickup'
              ? `Pick Up ${nearbyCarryZone.zone.label}`
              : `Deliver ${nearbyCarryZone.zone.label} at ${nearbyCarryZone.zone.dropoffLabel}`;
        } else if (activeViceBayObj && activeViceBayObj.type !== 'door') {
          interactionPrompt = activeViceBayObj.promptAction.replace(/^Press \[E\]\s*[—-]?\s*/i, '');
        } else if (nearbyLadder) {
          interactionPrompt = `Climb ${nearbyLadder.label}`;
        } else if (nearbyOutdoorSeat) {
          interactionPrompt = `Sit on ${nearbyOutdoorSeat.label}`;
        } else if (activeTriggerZone) {
          interactionPrompt = activeTriggerZone.promptText;
        } else if (!sim.inVehicle && closestNamedNPC) {
          interactionPrompt = `Talk to ${closestNamedNPC.profile.name}`;
        } else if (!sim.inVehicle && nearestEnterableVeh) {
          interactionPrompt =
            nearestEnterableVeh.vehicle.specId === store.selectedVehicleId
              ? 'Enter Vehicle'
              : `Enter ${nearestEnterableVeh.vehicle.name ?? 'Vehicle'}`;
        } else if (activeViceBayObj && activeViceBayObj.type === 'door') {
          const isOpen = sim.openDoorIds.has(activeViceBayObj.id);
          const cleanBuilding = activeViceBayObj.buildingName.replace(/\s*\(Accessible Interior\)/i, '');
          interactionPrompt = `${isOpen ? 'Close' : 'Open'} ${cleanBuilding} Door`;
        } else if (!sim.inVehicle && nearbyCrowdNpc) {
          interactionPrompt = `Greet ${nearbyCrowdNpc.name ?? 'Resident'}`;
        } else if (!sim.inVehicle && nearbyFriendlyAnimal) {
          interactionPrompt = `Observe / Pet ${nearbyFriendlyAnimal.commonName}`;
        } else if (sim.inVehicle) {
          interactionPrompt = null;
        }

        // Handle Interact action (Transition Lock -> Ladder -> Seated -> Fuel -> Showroom -> Shop -> Cargo -> Vice Bay -> Outdoor Seat -> Mission -> NPC -> Vehicle Entry/Exit -> Door)
        if (inputHub.consumeJustPressed('KeyE') || inputHub.consumeJustPressed('KeyF')) {
          if (vehicleEntryExitCtrl.isBusy() || sim.isTransitioningVehicle) {
            // Lock interact during active non-teleporting entry/exit animation
          } else if (sim.isClimbingLadder && sim.activeLadder) {
            sim.isClimbingLadder = false;
            sim.climbVerticalSpeed = 0;
            activeActor.grounded = true;
            sim.activeLadder = null;
          } else if (sim.isSeated) {
            const safeStand = computeSafeStandUpPosition(
              activeActor.x,
              activeActor.y,
              activeActor.z,
              activeActor.heading,
              BASE_COLLIDABLE_BUILDINGS
            );
            activeActor.x = safeStand.x;
            activeActor.y = safeStand.y;
            activeActor.z = safeStand.z;
            sim.isSeated = false;
            sim.standingUpTimer = 0.42;
            soundEngine.playFootstep(false);
          } else if (nearFuelStation && sim.inVehicle) {
            soundEngine.playMissionChime();
            store.repairAndRefuelVehicle();
          } else if (nearbyShowroomBay) {
            sim.reachingTimer = 0.55;
            soundEngine.playMissionChime();
            store.inspectShowroomBay(nearbyShowroomBay.bayId);
          } else if (nearbyShopZone) {
            const shopHours = isShopOpenAtHour(nearbyShopZone.id, activeHour);
            if (shopHours.isOpen) {
              sim.reachingTimer = 0.55;
              soundEngine.playMissionChime();
              store.setActiveModal('shop');
            }
          } else if (nearbyCarryZone) {
            sim.reachingTimer = 0.54;
            soundEngine.playMissionChime();
            if (nearbyCarryZone.kind === 'pickup') {
              sim.isCarryingCargo = true;
              sim.activeCargoId = nearbyCarryZone.zone.id;
              sim.isCrouching = false;
              store.applyViceBayInteractionEffect({
                speaker: 'UrbanVerse Logistics',
                message: `Picked up ${nearbyCarryZone.zone.label}. Deliver to ${nearbyCarryZone.zone.dropoffLabel}.`,
              });
            } else {
              sim.isCarryingCargo = false;
              sim.activeCargoId = null;
              store.applyViceBayInteractionEffect({
                speaker: 'UrbanVerse Logistics',
                message: `Delivered ${nearbyCarryZone.zone.label} cleanly (+ $120 Logistics Bonus).`,
                creditDelta: 120,
              });
            }
          } else if (activeViceBayObj && activeViceBayObj.type !== 'door') {
            const animKind = resolveObjectInteractionAnimKind(activeViceBayObj.type);
            if (animKind === 'reach_interact') {
              sim.reachingTimer = 0.56;
            } else if (animKind === 'interact') {
              sim.interactAnimTimer = 0.6;
            }
            soundEngine.playMissionChime();
            if (activeViceBayObj.type === 'elevator' && activeViceBayObj.targetPos) {
              activeActor.x = activeViceBayObj.targetPos.x;
              activeActor.y = activeViceBayObj.targetPos.y;
              activeActor.z = activeViceBayObj.targetPos.z;
              sim.interiorFloorY = activeViceBayObj.targetPos.y;
              store.applyViceBayInteractionEffect({
                speaker: activeViceBayObj.buildingName,
                message: `Arrived via Elevator: ${activeViceBayObj.label}`,
              });
            } else if (activeViceBayObj.type === 'seat') {
              activeActor.x = activeViceBayObj.x;
              activeActor.z = activeViceBayObj.z;
              if (typeof activeViceBayObj.facingYaw === 'number') {
                activeActor.heading = activeViceBayObj.facingYaw;
              }
              sim.isSeated = true;
              sim.isCrouching = false;
              store.applyViceBayInteractionEffect({
                speaker: activeViceBayObj.buildingName,
                message: `Seated on ${activeViceBayObj.label}. Move or interact again to stand up.`,
              });
            } else if (activeViceBayObj.type === 'garage_service') {
              store.repairAndRefuelVehicle();
              store.applyViceBayInteractionEffect({
                speaker: activeViceBayObj.buildingName,
                message: activeViceBayObj.detailText ?? 'Vehicle serviced and tuned.',
              });
              store.setActiveModal('garage');
            } else if (activeViceBayObj.type === 'bus_stop') {
              const destStop = getBusStopDestination(activeViceBayObj.id);
              if (destStop) {
                activeActor.x = destStop.pos.x;
                activeActor.y = destStop.pos.y;
                activeActor.z = destStop.pos.z + 2.2;
                sim.interiorFloorY = 0;
                const isMetrovaleBus =
                  activeViceBayObj.id.startsWith('interact_mv_bus_') ||
                  activeViceBayObj.id.startsWith('bus_stop_mv_');
                const isSunridgeBus = activeViceBayObj.id.startsWith('bus_stop_sr_');
                const isIronridgeBus = activeViceBayObj.id.startsWith('bus_stop_ir_');
                store.applyViceBayInteractionEffect({
                  speaker: isIronridgeBus
                    ? 'Ironridge Industrial Shift Shuttle (Route 401)'
                    : isSunridgeBus
                    ? 'Sunridge Hills Suburban Transit (Route 301)'
                    : isMetrovaleBus
                    ? 'Metrovale Metropolitan Transit (Route 201)'
                    : 'Vice Bay Coastal Transit (Route 101)',
                  message: `Arrived at ${destStop.name} (${destStop.district}).`,
                  creditDelta: activeViceBayObj.creditDelta ?? -5,
                });
              }
            } else if (
              activeViceBayObj.type === 'real_estate_office' ||
              activeViceBayObj.type === 'for_sale_sign'
            ) {
              if (activeViceBayObj.propertyId) {
                const prop = PHASE6_PROPERTY_DATABASE.find(
                  (p) => p.id === activeViceBayObj.propertyId
                );
                if (prop) {
                  store.applyViceBayInteractionEffect({
                    speaker: 'Victoria Sterling (Real-Estate Agent)',
                    message: `Inspecting ${prop.name} (${prop.category}) — Price: $${prop.purchasePrice.toLocaleString()} · Daily Rent: $${prop.dailyBaseRent}/day · Maintenance: $${prop.dailyMaintenanceCost}/day.`,
                  });
                }
              } else {
                store.applyViceBayInteractionEffect({
                  speaker: 'Solstice & Aethelgard Real-Estate Office',
                  message:
                    activeViceBayObj.detailText ??
                    'Opened Island Real Estate, Rental & Commercial Property Registry.',
                });
              }
              store.setActiveModal('shop');
            } else if (activeViceBayObj.type === 'residence_bed') {
              store.sleepAtResidence(8);
            } else if (activeViceBayObj.type === 'residence_wardrobe') {
              const curIdx = RESIDENCE_WARDROBE_OUTFITS.findIndex(
                (o) => o.id === store.activeOutfitId
              );
              const nextOutfit =
                RESIDENCE_WARDROBE_OUTFITS[(curIdx + 1) % RESIDENCE_WARDROBE_OUTFITS.length];
              store.equipResidenceOutfit(nextOutfit.id);
              store.setActiveModal('shop');
            } else if (activeViceBayObj.type === 'residence_safe') {
              store.applyViceBayInteractionEffect({
                speaker: activeViceBayObj.buildingName,
                message:
                  activeViceBayObj.detailText ??
                  'Opened Personal Residence Safe & Interior Decor Hub.',
              });
              store.setActiveModal('shop');
            } else if (activeViceBayObj.type === 'court_kiosk') {
              store.applyViceBayInteractionEffect({
                speaker: activeViceBayObj.buildingName,
                message:
                  activeViceBayObj.detailText ??
                  'Opened Vice Bay Municipal Court Docket & Community Service.',
              });
              store.setActiveModal('law');
            } else if (
              activeViceBayObj.id === 'comp_police_cad' ||
              activeViceBayObj.id === 'interact_mv_police_cad' ||
              activeViceBayObj.id === 'int_sr_public_safety_desk' ||
              activeViceBayObj.id === 'comp_fire_alarm'
            ) {
              if (
                activeViceBayObj.id === 'comp_police_cad' ||
                activeViceBayObj.id === 'interact_mv_police_cad' ||
                activeViceBayObj.id === 'int_sr_public_safety_desk'
              ) {
                policeManager.clearPatrolAlert();
                store.clearLocalAlertViaStationInteraction();
              }
              store.applyViceBayInteractionEffect({
                speaker: activeViceBayObj.buildingName,
                message: activeViceBayObj.detailText ?? activeViceBayObj.label,
              });
              store.setActiveModal('law');
            } else if (
              activeViceBayObj.id.startsWith('int_ir_') &&
              activeViceBayObj.type === 'service_desk' &&
              !activeViceBayObj.healthRestore
            ) {
              const opRes = ironridgeOperations.executeInteraction(activeViceBayObj.id);
              if (opRes) {
                store.applyViceBayInteractionEffect({
                  speaker: `${activeViceBayObj.buildingName} — ${opRes.headline}`,
                  message: opRes.detail,
                  creditDelta: opRes.cashReward !== 0 ? opRes.cashReward : activeViceBayObj.creditDelta ?? 0,
                });
              } else {
                store.applyViceBayInteractionEffect({
                  speaker: activeViceBayObj.buildingName,
                  message: activeViceBayObj.detailText ?? activeViceBayObj.label,
                  creditDelta: activeViceBayObj.creditDelta ?? 0,
                });
              }
            } else if (activeViceBayObj.id.startsWith('int_pb_')) {
              const pbRes = paradiseBeachOperations.executeInteraction(activeViceBayObj.id);
              if (pbRes) {
                store.applyViceBayInteractionEffect({
                  speaker: activeViceBayObj.buildingName,
                  message: pbRes.message,
                  creditDelta: pbRes.cashDelta,
                  healthRestore: pbRes.healthRestore || undefined,
                });
              } else {
                store.applyViceBayInteractionEffect({
                  speaker: activeViceBayObj.buildingName,
                  message: activeViceBayObj.detailText ?? activeViceBayObj.label,
                  creditDelta: activeViceBayObj.creditDelta ?? 0,
                  healthRestore: activeViceBayObj.healthRestore,
                });
              }
            } else if (activeViceBayObj.id.startsWith('int_ef_')) {
              const efRes = evergreenForestOperations.executeInteraction(activeViceBayObj.id);
              if (efRes) {
                store.applyViceBayInteractionEffect({
                  speaker: activeViceBayObj.buildingName,
                  message: efRes.message,
                  creditDelta: efRes.cashDelta,
                  healthRestore: efRes.healthRestore || undefined,
                });
              } else {
                store.applyViceBayInteractionEffect({
                  speaker: activeViceBayObj.buildingName,
                  message: activeViceBayObj.detailText ?? activeViceBayObj.label,
                  creditDelta: activeViceBayObj.creditDelta ?? 0,
                  healthRestore: activeViceBayObj.healthRestore,
                });
              }
            } else if (activeViceBayObj.id.startsWith('int_fp_')) {
              const fpRes = frostpeakOperations.executeInteraction(activeViceBayObj.id);
              if (fpRes) {
                if (fpRes.teleportTarget && !sim.inVehicle) {
                  activeActor.x = fpRes.teleportTarget.x;
                  activeActor.y = fpRes.teleportTarget.y;
                  activeActor.z = fpRes.teleportTarget.z;
                }
                store.applyViceBayInteractionEffect({
                  speaker: activeViceBayObj.buildingName,
                  message: fpRes.message,
                  creditDelta: fpRes.cashDelta,
                  healthRestore: fpRes.healthRestore || undefined,
                });
              } else {
                store.applyViceBayInteractionEffect({
                  speaker: activeViceBayObj.buildingName,
                  message: activeViceBayObj.detailText ?? activeViceBayObj.label,
                  creditDelta: activeViceBayObj.creditDelta ?? 0,
                  healthRestore: activeViceBayObj.healthRestore,
                });
              }
            } else if (activeViceBayObj.id.startsWith('int_zl_')) {
              const zlRes = zenithOperations.executeInteraction(activeViceBayObj.id);
              if (zlRes) {
                if (zlRes.teleportTarget && !sim.inVehicle) {
                  activeActor.x = zlRes.teleportTarget.x;
                  activeActor.y = zlRes.teleportTarget.y;
                  activeActor.z = zlRes.teleportTarget.z;
                }
                store.applyViceBayInteractionEffect({
                  speaker: activeViceBayObj.buildingName,
                  message: zlRes.message,
                  creditDelta: zlRes.creditDelta ?? 0,
                  healthRestore: zlRes.healthRestore || undefined,
                });
              } else {
                store.applyViceBayInteractionEffect({
                  speaker: activeViceBayObj.buildingName,
                  message: activeViceBayObj.detailText ?? activeViceBayObj.label,
                  creditDelta: activeViceBayObj.creditDelta ?? 0,
                  healthRestore: activeViceBayObj.healthRestore,
                });
              }
            } else if (activeViceBayObj.id.startsWith('int_rv_')) {
              const rvRes = riverviewOperations.executeInteraction(activeViceBayObj.id);
              if (rvRes) {
                if (rvRes.teleportTarget && !sim.inVehicle) {
                  activeActor.x = rvRes.teleportTarget.x;
                  activeActor.y = rvRes.teleportTarget.y;
                  activeActor.z = rvRes.teleportTarget.z;
                }
                store.applyViceBayInteractionEffect({
                  speaker: activeViceBayObj.buildingName,
                  message: rvRes.message,
                  creditDelta: rvRes.creditDelta ?? 0,
                  healthRestore: rvRes.healthRestore || undefined,
                });
              } else {
                store.applyViceBayInteractionEffect({
                  speaker: activeViceBayObj.buildingName,
                  message: activeViceBayObj.detailText ?? activeViceBayObj.label,
                  creditDelta: activeViceBayObj.creditDelta ?? 0,
                  healthRestore: activeViceBayObj.healthRestore,
                });
              }
            } else if (activeViceBayObj.id.startsWith('int_ap_')) {
              const apRes = airportOperations.executeInteraction(activeViceBayObj.id);
              if (apRes) {
                if (apRes.teleportTarget && !sim.inVehicle) {
                  activeActor.x = apRes.teleportTarget.x;
                  activeActor.y = apRes.teleportTarget.y;
                  activeActor.z = apRes.teleportTarget.z;
                }
                store.applyViceBayInteractionEffect({
                  speaker: activeViceBayObj.buildingName,
                  message: apRes.message,
                  creditDelta: apRes.creditDelta ?? 0,
                  healthRestore: apRes.healthRestore || undefined,
                });
              } else {
                store.applyViceBayInteractionEffect({
                  speaker: activeViceBayObj.buildingName,
                  message: activeViceBayObj.detailText ?? activeViceBayObj.label,
                  creditDelta: activeViceBayObj.creditDelta ?? 0,
                  healthRestore: activeViceBayObj.healthRestore,
                });
              }
            } else if (activeViceBayObj.id.startsWith('int_wc_')) {
              const wcRes = westridgeOps.executeInteraction(activeViceBayObj.id);
              if (wcRes) {
                if (wcRes.teleportTarget && !sim.inVehicle) {
                  activeActor.x = wcRes.teleportTarget.x;
                  activeActor.y = wcRes.teleportTarget.y;
                  activeActor.z = wcRes.teleportTarget.z;
                }
                store.applyViceBayInteractionEffect({
                  speaker: activeViceBayObj.buildingName,
                  message: wcRes.message,
                  creditDelta: wcRes.creditDelta ?? 0,
                  healthRestore: wcRes.healthRestore || undefined,
                });
              } else {
                store.applyViceBayInteractionEffect({
                  speaker: activeViceBayObj.buildingName,
                  message: activeViceBayObj.detailText ?? activeViceBayObj.label,
                  creditDelta: activeViceBayObj.creditDelta ?? 0,
                  healthRestore: activeViceBayObj.healthRestore,
                });
              }
            } else if (activeViceBayObj.id.startsWith('int_ob_')) {
              const obRes = oceanviewOps.executeInteraction(activeViceBayObj.id);
              if (obRes) {
                if (obRes.teleportTarget && !sim.inVehicle) {
                  activeActor.x = obRes.teleportTarget.x;
                  activeActor.y = obRes.teleportTarget.y;
                  activeActor.z = obRes.teleportTarget.z;
                }
                store.applyViceBayInteractionEffect({
                  speaker: activeViceBayObj.buildingName,
                  message: obRes.message,
                  creditDelta: obRes.creditDelta ?? 0,
                  healthRestore: obRes.healthRestore || undefined,
                });
              } else {
                store.applyViceBayInteractionEffect({
                  speaker: activeViceBayObj.buildingName,
                  message: activeViceBayObj.detailText ?? activeViceBayObj.label,
                  creditDelta: activeViceBayObj.creditDelta ?? 0,
                  healthRestore: activeViceBayObj.healthRestore,
                });
              }
            } else if (activeViceBayObj.id.startsWith('int_ss_')) {
              const ssRes = silverSandsOps.executeInteraction(activeViceBayObj.id);
              if (ssRes) {
                if (ssRes.teleportTarget && !sim.inVehicle) {
                  activeActor.x = ssRes.teleportTarget.x;
                  activeActor.y = ssRes.teleportTarget.y;
                  activeActor.z = ssRes.teleportTarget.z;
                }
                store.applyViceBayInteractionEffect({
                  speaker: activeViceBayObj.buildingName,
                  message: ssRes.message,
                  creditDelta: ssRes.creditDelta ?? 0,
                  healthRestore: ssRes.healthRestore || undefined,
                });
              } else {
                store.applyViceBayInteractionEffect({
                  speaker: activeViceBayObj.buildingName,
                  message: activeViceBayObj.detailText ?? activeViceBayObj.label,
                  creditDelta: activeViceBayObj.creditDelta ?? 0,
                  healthRestore: activeViceBayObj.healthRestore,
                });
              }
            } else if (activeViceBayObj.id.startsWith('int_dl_')) {
              const dlRes = dreamlandOps.executeInteraction(activeViceBayObj.id);
              if (dlRes) {
                if (dlRes.teleportTarget && !sim.inVehicle) {
                  activeActor.x = dlRes.teleportTarget.x;
                  activeActor.y = dlRes.teleportTarget.y;
                  activeActor.z = dlRes.teleportTarget.z;
                }
                store.applyViceBayInteractionEffect({
                  speaker: activeViceBayObj.buildingName,
                  message: dlRes.message,
                  creditDelta: dlRes.creditDelta ?? 0,
                  healthRestore: dlRes.healthRestore || undefined,
                });
              } else {
                store.applyViceBayInteractionEffect({
                  speaker: activeViceBayObj.buildingName,
                  message: activeViceBayObj.detailText ?? activeViceBayObj.label,
                  creditDelta: activeViceBayObj.creditDelta ?? 0,
                  healthRestore: activeViceBayObj.healthRestore,
                });
              }
            } else if (activeViceBayObj.id.startsWith('int_gf_')) {
              const gfRes = greenfieldOps.executeInteraction(activeViceBayObj.id);
              if (gfRes) {
                store.applyViceBayInteractionEffect({
                  speaker: activeViceBayObj.buildingName,
                  message: gfRes.message,
                  creditDelta: gfRes.creditDelta ?? 0,
                  healthRestore: gfRes.healthRestore || undefined,
                });
              } else {
                store.applyViceBayInteractionEffect({
                  speaker: activeViceBayObj.buildingName,
                  message: activeViceBayObj.detailText ?? activeViceBayObj.label,
                  creditDelta: activeViceBayObj.creditDelta ?? 0,
                  healthRestore: activeViceBayObj.healthRestore,
                });
              }
            } else if (activeViceBayObj.id.startsWith('int_pr_')) {
              const prRes = portRoyaleOps.executeInteraction(activeViceBayObj.id);
              if (prRes) {
                if (prRes.teleportTarget && !sim.inVehicle) {
                  activeActor.x = prRes.teleportTarget.x;
                  activeActor.y = prRes.teleportTarget.y;
                  activeActor.z = prRes.teleportTarget.z;
                }
                store.applyViceBayInteractionEffect({
                  speaker: activeViceBayObj.buildingName,
                  message: prRes.message,
                  creditDelta: prRes.creditDelta ?? 0,
                  healthRestore: prRes.healthRestore || undefined,
                });
              } else {
                store.applyViceBayInteractionEffect({
                  speaker: activeViceBayObj.buildingName,
                  message: activeViceBayObj.detailText ?? activeViceBayObj.label,
                  creditDelta: activeViceBayObj.creditDelta ?? 0,
                  healthRestore: activeViceBayObj.healthRestore,
                });
              }
            } else if (activeViceBayObj.id.startsWith('int_efr_')) {
              const efrRes = easternFrontierOps.executeInteraction(activeViceBayObj.id);
              if (efrRes) {
                if (efrRes.teleportTarget && !sim.inVehicle) {
                  activeActor.x = efrRes.teleportTarget.x;
                  activeActor.y = efrRes.teleportTarget.y;
                  activeActor.z = efrRes.teleportTarget.z;
                }
                store.applyViceBayInteractionEffect({
                  speaker: activeViceBayObj.buildingName,
                  message: efrRes.message,
                  creditDelta: efrRes.cashDelta ?? 0,
                  healthRestore: (efrRes.healthDelta ?? 0) > 0 ? efrRes.healthDelta : undefined,
                });
              } else {
                store.applyViceBayInteractionEffect({
                  speaker: activeViceBayObj.buildingName,
                  message: activeViceBayObj.detailText ?? activeViceBayObj.label,
                  creditDelta: activeViceBayObj.creditDelta ?? 0,
                  healthRestore: activeViceBayObj.healthRestore,
                });
              }
            } else if (activeViceBayObj.id.startsWith('int_hwy_')) {
              const hwyRes = highwayOps.executeInteraction(activeViceBayObj.id);
              if (hwyRes) {
                store.applyViceBayInteractionEffect({
                  speaker: activeViceBayObj.buildingName,
                  message: hwyRes.message,
                  creditDelta: hwyRes.creditDelta,
                  healthRestore: hwyRes.healthRestore ? 35 : undefined,
                });
              } else {
                store.applyViceBayInteractionEffect({
                  speaker: activeViceBayObj.buildingName,
                  message: activeViceBayObj.detailText ?? activeViceBayObj.label,
                  creditDelta: activeViceBayObj.creditDelta ?? 0,
                  healthRestore: activeViceBayObj.healthRestore,
                });
              }
            } else if (activeViceBayObj.id.startsWith('int_rail_')) {
              const railRes = executeRailInteraction(activeViceBayObj.id);
              if (railRes) {
                if (railRes.teleportTarget && !sim.inVehicle) {
                  activeActor.x = railRes.teleportTarget.x;
                  activeActor.y = railRes.teleportTarget.y;
                  activeActor.z = railRes.teleportTarget.z;
                }
                store.applyViceBayInteractionEffect({
                  speaker: activeViceBayObj.buildingName,
                  message: railRes.message,
                  creditDelta: railRes.creditDelta,
                });
              }
            } else if (activeViceBayObj.id.startsWith('int_air_')) {
              const airRes = executeAviationInteraction(activeViceBayObj.id);
              if (airRes) {
                if (airRes.teleportTarget && !sim.inVehicle) {
                  activeActor.x = airRes.teleportTarget.x;
                  activeActor.y = airRes.teleportTarget.y;
                  activeActor.z = airRes.teleportTarget.z;
                }
                store.applyViceBayInteractionEffect({
                  speaker: activeViceBayObj.buildingName,
                  message: airRes.message,
                  creditDelta: airRes.creditDelta,
                });
              }
            } else if (activeViceBayObj.id.startsWith('int_mar_')) {
              const marRes = executeMarineInteraction(activeViceBayObj.id);
              if (marRes) {
                if (marRes.teleportTarget && !sim.inVehicle) {
                  activeActor.x = marRes.teleportTarget.x;
                  activeActor.y = marRes.teleportTarget.y;
                  activeActor.z = marRes.teleportTarget.z;
                }
                store.applyViceBayInteractionEffect({
                  speaker: activeViceBayObj.buildingName,
                  message: marRes.message,
                  creditDelta: marRes.creditDelta,
                  healthRestore: activeViceBayObj.healthRestore,
                });
              }
            } else if (activeViceBayObj.id.startsWith('int_pt_')) {
              if (activeViceBayObj.targetPos && !sim.inVehicle) {
                activeActor.x = activeViceBayObj.targetPos.x;
                activeActor.y = activeViceBayObj.targetPos.y;
                activeActor.z = activeViceBayObj.targetPos.z;
              }
              store.applyViceBayInteractionEffect({
                speaker: activeViceBayObj.buildingName,
                message: activeViceBayObj.serviceMessage ?? activeViceBayObj.detailText ?? activeViceBayObj.label,
                creditDelta: activeViceBayObj.creditDelta ?? 0,
                healthRestore: activeViceBayObj.healthRestore,
              });
            } else {
              store.applyViceBayInteractionEffect({
                speaker: activeViceBayObj.buildingName,
                message: activeViceBayObj.detailText ?? activeViceBayObj.label,
                creditDelta: activeViceBayObj.creditDelta ?? 0,
                healthRestore: activeViceBayObj.healthRestore,
              });
            }
          } else if (nearbyLadder) {
            sim.isClimbingLadder = true;
            sim.activeLadder = nearbyLadder;
            sim.isCrouching = false;
            sim.isSeated = false;
            activeActor.x = nearbyLadder.x;
            activeActor.z = nearbyLadder.z;
            activeActor.heading = nearbyLadder.facingYaw;
            soundEngine.playFootstep(false);
          } else if (nearbyOutdoorSeat) {
            sim.isSeated = true;
            sim.isCrouching = false;
            activeActor.x = nearbyOutdoorSeat.x;
            activeActor.y = nearbyOutdoorSeat.surfaceY;
            activeActor.z = nearbyOutdoorSeat.z;
            activeActor.heading = nearbyOutdoorSeat.facingYaw;
            soundEngine.playFootstep(false);
          } else if (activeTriggerZone) {
            sim.interactAnimTimer = 0.55;
            soundEngine.playMissionChime();
            store.selectMission(activeTriggerZone.missionId);
            store.acceptActiveWorldMission();
          } else if (
            !sim.inVehicle &&
            closestNamedNPC &&
            Math.hypot(activeActor.x - closestNamedNPC.x, activeActor.z - closestNamedNPC.z) < 5.5
          ) {
            sim.greetAnimTimer = 0.75;
            const chat = npcSystem.interactWithNPC(
              closestNamedNPC,
              activeHour,
              store.weather
            );
            soundEngine.playMissionChime();
            store.setActiveDialogue(chat);
            store.setActiveConversationNpcId(closestNamedNPC.profile.id);
          } else if (sim.inVehicle) {
            // Phase 55 non-teleporting safe door-aligned exit
            const beganExit = vehicleEntryExitCtrl.beginExit({
              car: {
                vehicleId: store.selectedVehicleId,
                specId: store.selectedVehicleId,
                x: sim.car.x,
                y: sim.car.y,
                z: sim.car.z,
                heading: sim.car.heading,
                physicsDomain: activeCatalogVeh.physicsDomain,
                speed: sim.car.speed,
              },
              buildings: cachedCollidableBuildings,
              dynamicObstacles: dynamicColliders,
              allowWaterExit: Boolean(activeSpec.isWatercraft),
            });
            if (beganExit) {
              sim.isCrouching = false;
              sim.interiorFloorY = 0;
              sim.isTransitioningVehicle = true;
              sim.vehicleExitAnimTimer = 0.55;
              playerLocomotion.reset();
              soundEngine.playVehicleDoor(false);
            }
          } else if (nearestEnterableVeh) {
            // Phase 55 non-teleporting door-aligned vehicle entry
            const chosenVeh = nearestEnterableVeh.vehicle;
            if (chosenVeh.specId && chosenVeh.specId !== store.selectedVehicleId) {
              const rec = store.persistentVehicleFleet.find((r) => r.specId === chosenVeh.specId);
              if (rec) {
                store.selectVehicle(rec.specId);
                sim.lastVehicleId = rec.specId;
                sim.car.x = rec.x;
                sim.car.y = rec.y;
                sim.car.z = rec.z;
                sim.car.heading = rec.heading;
                sim.car.speed = 0;
              }
            }
            const beganEntry = vehicleEntryExitCtrl.beginEntry({
              actor: activeActor,
              vehicle: chosenVeh,
              seatRole: nearestEnterableVeh.seatRole,
              occupantId: 'player',
            });
            if (beganEntry) {
              sim.isSeated = false;
              sim.isCrouching = false;
              sim.interiorFloorY = 0;
              sim.isTransitioningVehicle = true;
              sim.vehicleEntryAnimTimer = 0.55;
              playerLocomotion.reset();
              soundEngine.playVehicleDoor(true);
            }
          } else if (activeViceBayObj && activeViceBayObj.type === 'door') {
            sim.interactAnimTimer = 0.55;
            soundEngine.playVehicleDoor(!sim.openDoorIds.has(activeViceBayObj.id));
            if (sim.openDoorIds.has(activeViceBayObj.id)) {
              sim.openDoorIds.delete(activeViceBayObj.id);
            } else {
              sim.openDoorIds.add(activeViceBayObj.id);
            }
          } else if (closestNamedNPC) {
            sim.greetAnimTimer = 0.75;
            const chat = npcSystem.interactWithNPC(
              closestNamedNPC,
              activeHour,
              store.weather
            );
            soundEngine.playMissionChime();
            store.setActiveDialogue(chat);
            store.setActiveConversationNpcId(closestNamedNPC.profile.id);
          } else if (!sim.inVehicle && nearbyCrowdNpc && npcSystem.megaPopulation) {
            sim.greetAnimTimer = 0.65;
            const chat = npcSystem.megaPopulation.interactWithCitizen(
              nearbyCrowdNpc,
              activeHour,
              store.weather
            );
            const deltaRec = npcSystem.megaPopulation.simulation.getPersistentDelta(chat.npcIndex);
            if (deltaRec) {
              store.recordMegaNpcInteractionDelta({ ...deltaRec });
            }
            soundEngine.playMissionChime();
            store.setActiveDialogue({ speaker: chat.speaker, line: chat.line });
          } else if (!sim.inVehicle && nearbyFriendlyAnimal) {
            sim.interactAnimTimer = 0.55;
            const wildDelta = animalManager.interactWithNearestAnimal();
            if (wildDelta) {
              store.recordWildlifeInteractionDelta(wildDelta);
            }
            soundEngine.playMissionChime();
            store.setActiveDialogue({
              speaker: nearbyFriendlyAnimal.commonName,
              line: `The ${nearbyFriendlyAnimal.commonName.toLowerCase()} approaches calmly and enjoys the friendly company.`,
            });
          }
        }

        if (isCelesteActive && sim.inVehicle && !activeStep.requiresVehicle) {
          vehicleEntryExitCtrl.forceResetOnFoot('player');
          sim.inVehicle = false;
          sim.isTransitioningVehicle = false;
        }

        let activeMoveSpeed = 0;
        let activeIsSprinting = false;
        if (
          Number.isNaN(cachedBuildingX) ||
          Math.hypot(playerWorldX - cachedBuildingX, playerWorldZ - cachedBuildingZ) > 4
        ) {
          cachedBuildingX = playerWorldX;
          cachedBuildingZ = playerWorldZ;
          cachedCollidableBuildings.length = BASE_COLLIDABLE_BUILDINGS.length;
          for (let i = 0; i < BASE_COLLIDABLE_BUILDINGS.length; i++) {
            cachedCollidableBuildings[i] = BASE_COLLIDABLE_BUILDINGS[i];
          }
          if (Math.hypot(playerWorldX, playerWorldZ) >= 95) {
            const extraBuildings = queryNearbyCityBuildings(playerWorldX, playerWorldZ, 34);
            for (let i = 0; i < extraBuildings.length; i++) {
              cachedCollidableBuildings.push(extraBuildings[i]);
            }
          }
        }
        const activeCollidableBuildings = cachedCollidableBuildings;

        // Assemble zero-GC dynamic colliders (Traffic cars, Police cruiser, Showroom cars, Parked vehicles)
        dynamicColliders.length = 0;
        if (isNearViceBayCore || isNearMetrovaleCore || isNearSunridgeCore || isNearIronridgeCore) {
          for (const tc of livingCity.getDynamicColliders()) {
            dynamicColliders.push(tc);
          }
          if (isNearViceBayCore || policeManager.wantedLevel > 0) {
            for (const pc of policeManager.getColliders()) {
              dynamicColliders.push(pc);
            }
          }
        } else if (policeManager.wantedLevel > 0) {
          for (const pc of policeManager.getColliders()) {
            dynamicColliders.push(pc);
          }
        }
        for (const entry of showroomBayMeshes) {
          if (Math.hypot(entry.bay.x - playerWorldX, entry.bay.z - playerWorldZ) < 60) {
            dynamicColliders.push({
              id: entry.bay.bayId,
              x: entry.bay.x,
              z: entry.bay.z,
              radius: 2.1,
            });
          }
        }
        for (const rec of store.persistentVehicleFleet) {
          if (
            rec.specId !== store.selectedVehicleId &&
            rec.simulationTier !== 'unloaded_persistent' &&
            Math.hypot(rec.x - playerWorldX, rec.z - playerWorldZ) < 60
          ) {
            dynamicColliders.push({ id: `fleet_${rec.specId}`, x: rec.x, z: rec.z, radius: 2.05 });
          }
        }
        if (!sim.inVehicle) {
          dynamicColliders.push({ id: 'active_parked_car', x: sim.car.x, z: sim.car.z, radius: 2.05 });
        }

        // Phase 54: Populate zero-GC broad-phase SpatialHashGrid2D with LOD-0 trees, rocks/logs & visible NPCs
        envAndNpcSpatialColliders.length = 0;
        if (!sim.inVehicle) {
          treeSpeciesSystem.queryNearbyTreeColliders(
            playerWorldX,
            playerWorldZ,
            26,
            envAndNpcSpatialColliders
          );
          environmentDetails.queryNearbyEnvironmentColliders(
            playerWorldX,
            playerWorldZ,
            26,
            envAndNpcSpatialColliders
          );
          npcSystem.getNearbyColliders(playerWorldX, playerWorldZ, 24, envAndNpcSpatialColliders);
          actorSpatialGrid.clear();
          actorSpatialGrid.insertAll(envAndNpcSpatialColliders);
        } else {
          actorSpatialGrid.clear();
        }

        // Phase 55: Advance non-teleporting Vehicle Entry/Exit state machine & enforce mutually exclusive controls
        const vehTransitionStep = vehicleEntryExitCtrl.step({
          dt,
          actor: activeActor,
          car: {
            vehicleId: store.selectedVehicleId,
            specId: store.selectedVehicleId,
            x: sim.car.x,
            y: sim.car.y,
            z: sim.car.z,
            heading: sim.car.heading,
            physicsDomain: activeCatalogVeh.physicsDomain,
            speed: sim.car.speed,
          },
          occupantId: 'player',
        });
        sim.isTransitioningVehicle = vehTransitionStep.isTransitioning;
        sim.inVehicle = vehTransitionStep.inVehicle;
        if (vehTransitionStep.entryAnimTimer > 0) {
          sim.vehicleEntryAnimTimer = Math.max(sim.vehicleEntryAnimTimer, vehTransitionStep.entryAnimTimer);
        }
        if (vehTransitionStep.exitAnimTimer > 0) {
          sim.vehicleExitAnimTimer = Math.max(sim.vehicleExitAnimTimer, vehTransitionStep.exitAnimTimer);
        }
        if (vehTransitionStep.justCompletedEntry) {
          sim.camYaw = sim.car.heading + Math.PI;
          sim.targetCamZoomDist = DEFAULT_VEHICLE_ZOOM_M;
        }
        if (vehTransitionStep.justCompletedExit) {
          sim.targetCamZoomDist = DEFAULT_CHARACTER_ZOOM_M;
        }

        if (vehTransitionStep.isTransitioning) {
          // Non-teleporting animated transition between exterior door and cabin seat (mutually exclusive input lock)
          const activeRig = isCelesteActive ? celesteRig : phoenixRig;
          const companionRig = isCelesteActive ? phoenixRig : celesteRig;
          animateCharacterRig(activeRig, 0, true, elapsed, dt, true, false, {
            enteringVehicleTimer:
              vehicleEntryExitCtrl.phase === 'entering_seat' ||
              vehicleEntryExitCtrl.phase === 'opening_door' ||
              vehicleEntryExitCtrl.phase === 'approaching_door'
                ? Math.max(0.2, sim.vehicleEntryAnimTimer)
                : 0,
            exitingVehicleTimer:
              vehicleEntryExitCtrl.phase === 'exiting_open_door' ||
              vehicleEntryExitCtrl.phase === 'exiting_to_ground'
                ? Math.max(0.2, sim.vehicleExitAnimTimer)
                : 0,
            expression: 'serious',
          });
          animateCharacterRig(companionRig, 0, true, elapsed, dt, false, false, {
            isArchitectWorking: !isCelesteActive && activeHour >= 9 && activeHour < 17,
          });
        } else if (vehTransitionStep.allowDrivingControls && sim.inVehicle) {
          // --- REALISTIC VEHICLE PHYSICS ENGINE (SPORTS CARS, SEDANS, SUVS, MOTORCYCLES, TRUCKS, EMERGENCY) ---
          const vehicleSpec =
            GARAGE_VEHICLES.find((v) => v.id === store.selectedVehicleId) ||
            GARAGE_VEHICLES[0];

          const forwardInput =
            (inputHub.keysHeld.has('KeyW') ||
            inputHub.keysHeld.has('ArrowUp') ||
            inputHub.touchThrottle ||
            inputHub.joyY > 0.25
              ? 1
              : 0) -
            (inputHub.keysHeld.has('KeyS') ||
            inputHub.keysHeld.has('ArrowDown') ||
            inputHub.touchBrake ||
            inputHub.joyY < -0.25
              ? 1
              : 0);

          const rawSteerInput =
            (inputHub.keysHeld.has('KeyA') ||
            inputHub.keysHeld.has('ArrowLeft') ||
            inputHub.touchSteer < -0.2
              ? 1
              : 0) -
            (inputHub.keysHeld.has('KeyD') ||
            inputHub.keysHeld.has('ArrowRight') ||
            inputHub.touchSteer > 0.2
              ? 1
              : 0) +
            (Math.abs(inputHub.joyX) > 0.15 ? -inputHub.joyX : 0);
          const steerInput =
            Math.max(-1, Math.min(1, rawSteerInput)) * store.vehicleSteeringSensitivity;

          const isBraking =
            inputHub.keysHeld.has('Space') ||
            (forwardInput < 0 && sim.car.speed > 1.5);

          const brakeStateNow = computeBrakeLightState({
            isBraking,
            isReversing: forwardInput < 0,
            isStoppedOrSlow: Math.abs(sim.car.speed) < 0.8,
            isParkedRunning: false,
            nightFactor,
          });
          sportsCar.brakeLightMat.emissiveIntensity = brakeStateNow.emissiveIntensity;
          sportsCar.brakeGlow?.applyState(brakeStateNow);

          const surface = globalPhysicsManager.surfaceManager.getSurfaceAt(
            sim.car.x,
            sim.car.z,
            store.weather,
            store.season
          );

          const dmgMult = getDamagePerformanceMultipliers(store.activeVehicleDamage);
          const upgStats = getCustomizedVehicleEffectiveStats(
            vehicleSpec,
            store.vehicleCustomizations[vehicleSpec.id],
            store.activeVehicleDamage
          );

          const vStep = globalPhysicsManager.vehicleController.stepVehicle({
            car: sim.car,
            spec: vehicleSpec,
            forwardInput,
            steerInput,
            isBraking,
            weatherTraction: weatherParams.tractionMultiplier,
            seasonTraction: seasonParams.seasonTractionModifier,
            inventorySpeedMult: invBonuses.vehicleSpeedMultiplier,
            inventoryWetBonus: invBonuses.wetTractionBonus,
            surface,
            buildings: activeCollidableBuildings,
            dynamicObstacles: dynamicColliders,
            dt,
            damageMultipliers: dmgMult,
            upgradeMultipliers: {
              engineMultiplier: upgStats.engineMultiplier / Math.max(0.1, dmgMult.powerMultiplier),
              brakeMultiplier: upgStats.brakeMultiplier / Math.max(0.1, dmgMult.brakeMultiplier),
              gripMultiplier: upgStats.gripMultiplier / Math.max(0.1, dmgMult.gripMultiplier),
              suspensionMultiplier: upgStats.suspensionMultiplier,
            },
          });

          if (vStep.collided && vStep.impactSpeedMs > 2.4) {
            const closestCruiserDist = policeManager.getClosestActiveCruiserDistance(
              sim.car.x,
              sim.car.z
            );
            if (closestCruiserDist < 5.8) {
              policeManager.reportCrime('ramming_police', sim.car.x, sim.car.z);
            } else if (vStep.impactSpeedMs > 7.5) {
              policeManager.reportCrime('hit_and_run', sim.car.x, sim.car.z);
            } else {
              policeManager.reportCrime('traffic_collision', sim.car.x, sim.car.z);
            }
            store.applyActiveVehicleCollisionDamage(vStep.impactSpeedMs);
            if (vStep.impactSpeedMs > 5.8 && sim.incidentCooldownTimer <= 0) {
              sim.incidentCooldownTimer = 16;
              store.reportOrLogIncident({
                incidentType: 'vehicle_incident',
                title: `High-Speed Traffic Impact (${store.currentDistrict})`,
                departmentId: 'dept_vice_bay_pd',
                locationName: store.currentDistrict || 'Ocean Drive Corridor',
                coordinates: { x: sim.car.x, z: sim.car.z },
                involvedCharacters: ['Phoenix Carter', 'Sgt. Nadia Chen'],
                severity: vStep.impactSpeedMs > 11 ? 'Moderate' : 'Minor',
                witnessName: 'Sgt. Nadia Chen',
                witnessRole: 'Vice Bay Traffic Sergeant',
                witnessStatement:
                  'Traffic telemetry sensor recorded a roadside impact requiring safety inspection.',
                evidenceLabel: 'Roadside Traffic Telemetry Log',
                evidenceCategory: 'Traffic Telemetry',
                evidenceSummary: `Impact velocity ${vStep.impactSpeedMs.toFixed(1)} m/s logged by corridor safety beacon.`,
                fineAmount: vStep.impactSpeedMs > 11 ? 250 : 120,
                storyConsequenceSummary:
                  'Can be resolved at Vice Bay Precinct, Municipal Court, or via Civic Community Service.',
              });
            }
          }

          // Continuous multi-domain vehicle animation & fuel/energy consumption
          sim.fuelSyncTimer += dt;
          if (sim.fuelSyncTimer >= 1.2 && Math.abs(sim.car.speed) > 0.8) {
            sim.fuelSyncTimer = 0;
            const roughSurfaceWear =
              surface.type === 'gravel' || surface.type === 'mud' || surface.type === 'sand'
                ? 0.08
                : 0.02;
            store.consumeVehicleFuelAndCondition(0.18, roughSurfaceWear);
          }

          // Phase 68 & 70: Live driving controls for indicators, hazards, high beams, wipers, horn
          if (inputHub.consumeJustPressed('BracketLeft')) {
            vehicleLightsState.leftIndicatorOn = !vehicleLightsState.leftIndicatorOn;
            if (vehicleLightsState.leftIndicatorOn) vehicleLightsState.rightIndicatorOn = false;
            soundEngine.playVehicleIndicatorClick(vehicleLightsState.leftIndicatorOn);
          }
          if (inputHub.consumeJustPressed('BracketRight')) {
            vehicleLightsState.rightIndicatorOn = !vehicleLightsState.rightIndicatorOn;
            if (vehicleLightsState.rightIndicatorOn) vehicleLightsState.leftIndicatorOn = false;
            soundEngine.playVehicleIndicatorClick(vehicleLightsState.rightIndicatorOn);
          }
          if (inputHub.consumeJustPressed('KeyX')) {
            vehicleLightsState.hazardOn = !vehicleLightsState.hazardOn;
            soundEngine.playVehicleIndicatorClick(vehicleLightsState.hazardOn);
          }
          if (inputHub.consumeJustPressed('KeyU')) {
            vehicleLightsState.wipersOn = !vehicleLightsState.wipersOn;
          }
          if (inputHub.consumeJustPressed('KeyJ')) {
            vehicleLightsState.highBeamsOn = !vehicleLightsState.highBeamsOn;
          }
          if (inputHub.consumeJustPressed('KeyH')) {
            soundEngine.playVehicleHorn(
              vehicleSpec.category === 'Heavy Truck' ||
                vehicleSpec.category === 'Bus' ||
                activeCatalogVeh.physicsDomain === 'industrial_heavy'
            );
          }

          const unifiedRec = getUnifiedVehicleRecord(activeCatalogVeh.id);
          vehicleLightsState.headlightsOn = store.headlightsOn;
          vehicleLightsState.isBraking = isBraking;
          vehicleLightsState.isReversing = forwardInput < 0 && sim.car.speed < 0.2;
          vehicleLightsState.sirenOn =
            unifiedRec.categoryGroup === 'emergency' && Math.abs(sim.car.speed) > 1.5;

          const animState = updateVehicleAnimationsAndLights({
            rig: sportsCar,
            elapsedSec: elapsed,
            dt,
            speedMps: sim.car.speed,
            steerRad: sim.car.steerAngle,
            wheelRotationRad: sim.car.wheelRotation,
            attachmentRatio: store.vehicleAttachmentRatio,
            lights: vehicleLightsState,
            nightFactor,
            isRaining: weatherParams.rainStreakCount > 0,
            archetype: unifiedRec.archetype,
            categoryGroup: unifiedRec.categoryGroup,
            altitudeMeters: store.vehicleAltitudeMeters,
          });

          const speedKmhNow = Math.abs(sim.car.speed) * 8.0;
          sportsCar.updateDashboard({
            speedKmh: speedKmhNow,
            rpmRatio: Math.min(1, 0.1 + (speedKmhNow % 60) / 60 * 0.72 + Math.abs(forwardInput) * 0.18),
            gear: sim.car.speed < -0.5 ? -1 : speedKmhNow < 2 ? 0 : Math.min(6, Math.max(1, Math.ceil(speedKmhNow / 42))),
            fuelPercent: store.vehicleFuelPercent,
            isElectric: unifiedRec.isElectric,
            headlightsOn: store.headlightsOn,
            highBeamsOn: vehicleLightsState.highBeamsOn,
            leftIndicatorOn: vehicleLightsState.leftIndicatorOn && animState.indicatorBlinkOn,
            rightIndicatorOn: vehicleLightsState.rightIndicatorOn && animState.indicatorBlinkOn,
            hazardOn: vehicleLightsState.hazardOn && animState.indicatorBlinkOn,
            handbrakeOn: isBraking,
            wipersOn: animState.wipersActive,
            warningEngine: store.activeVehicleDamage.engineCondition < 40,
            altitudeMeters: store.vehicleAltitudeMeters,
            depthMeters: store.vehicleSubmergeDepthMeters,
            headingDeg: (((sim.car.heading * 180) / Math.PI) % 360 + 360) % 360,
            attachmentPercent: Math.round(store.vehicleAttachmentRatio * 100),
            sirenActive: vehicleLightsState.sirenOn,
          });

          const domainExtraY =
            activeCatalogVeh.physicsDomain === 'aircraft'
              ? Math.min(28, store.vehicleAltitudeMeters * 0.25)
              : 0;
          const motorcycleLean =
            activeCatalogVeh.physicsDomain === 'motorcycle'
              ? steerInput * Math.min(0.45, Math.abs(sim.car.speed) * 0.03)
              : 0;

          sportsCar.chassisGroup.position.y = 0.36 + vStep.suspensionCompression * 0.45;
          sportsCar.chassisGroup.rotation.x = vStep.pitchRad;
          sportsCar.chassisGroup.rotation.z = vStep.rollRad + motorcycleLean;

          sportsCar.root.position.set(sim.car.x, sim.car.y + domainExtraY, sim.car.z);
          sportsCar.root.rotation.y = sim.car.heading;

          activeActor.x = sim.car.x;
          activeActor.z = sim.car.z;
          activeActor.y = sim.car.y;
          activeActor.heading = sim.car.heading;

          const targetCarYaw = sim.car.heading + Math.PI;
          sim.camYaw = THREE.MathUtils.damp(sim.camYaw, targetCarYaw, 4.5, dt);

          sim.engineSoundTimer += dt;
          if (sim.engineSoundTimer > 0.11 && Math.abs(sim.car.speed) > 0.5) {
            sim.engineSoundTimer = 0;
            const isCockpit = store.cameraPerspective === 'cockpit';
            const audioFrame = computeVehicleAudioFrame({
              propulsion: unifiedRec.propulsion,
              categoryGroup: unifiedRec.categoryGroup,
              speedKmh: speedKmhNow,
              throttle: forwardInput,
              distanceM: 0,
              isInsideCabin: isCockpit,
              isSirenActive: vehicleLightsState.sirenOn,
              isHornActive: false,
            });
            soundEngine.playVehiclePropulsionPulse(audioFrame);
            if (vehicleLightsState.sirenOn) {
              soundEngine.playEmergencySirenPulse(animState.sirenPhase === 0, 0);
            }
          }
          const activeRig = isCelesteActive ? celesteRig : phoenixRig;
          const companionRig = isCelesteActive ? phoenixRig : celesteRig;
          animateCharacterRig(activeRig, 0, true, elapsed, dt, false, true, {
            isDriving: true,
            steeringAngle: sim.car.steerAngle,
            enteringVehicleTimer: sim.vehicleEntryAnimTimer,
            expression: Math.abs(sim.car.speed) > 10 ? 'serious' : 'neutral',
          });
          animateCharacterRig(companionRig, 0, true, elapsed, dt, false, false, {
            isArchitectWorking: !isCelesteActive && activeHour >= 9 && activeHour < 17,
          });
        } else {
          // --- PHASE 52/53/54 THIRD-PERSON ON-FOOT, LADDER & SWIMMING LOCOMOTION + PHYSICS ---
          let rawForward = 0;
          let rawRight = 0;

          if (inputHub.keysHeld.has('KeyW') || inputHub.keysHeld.has('ArrowUp')) rawForward += 1;
          if (inputHub.keysHeld.has('KeyS') || inputHub.keysHeld.has('ArrowDown')) rawForward -= 1;
          if (inputHub.keysHeld.has('KeyD') || inputHub.keysHeld.has('ArrowRight')) rawRight += 1;
          if (inputHub.keysHeld.has('KeyA') || inputHub.keysHeld.has('ArrowLeft')) rawRight -= 1;

          if (Math.abs(inputHub.joyY) > 0.06 || Math.abs(inputHub.joyX) > 0.06) {
            rawForward += inputHub.joyY;
            rawRight += inputHub.joyX;
          }

          if (sim.isClimbingLadder && sim.activeLadder) {
            const climbRes = stepLadderClimb({
              ladder: sim.activeLadder,
              actor: activeActor,
              verticalInput: rawForward,
              dt,
            });
            sim.climbVerticalSpeed = climbRes.climbSpeed;
            if (!climbRes.stillClimbing || inputHub.consumeJustPressed('Space')) {
              sim.isClimbingLadder = false;
              sim.activeLadder = null;
              sim.climbVerticalSpeed = 0;
              activeActor.grounded = true;
            }
            const activeRig = isCelesteActive ? celesteRig : phoenixRig;
            animateCharacterRig(activeRig, Math.abs(sim.climbVerticalSpeed), false, elapsed, dt, true, false, {
              isClimbing: sim.isClimbingLadder,
              climbVerticalSpeed: sim.climbVerticalSpeed,
              expression: 'serious',
            });
          } else {
            const inputMag = Math.hypot(rawForward, rawRight);
            if (sim.isSeated && inputMag > 0.14) {
              const safeStand = computeSafeStandUpPosition(
                activeActor.x,
                activeActor.y,
                activeActor.z,
                activeActor.heading,
                activeCollidableBuildings
              );
              activeActor.x = safeStand.x;
              activeActor.y = safeStand.y;
              activeActor.z = safeStand.z;
              sim.isSeated = false;
              sim.standingUpTimer = 0.42;
            }

            if (sim.isSeated) {
              activeMoveSpeed = 0;
              playerLocomotion.reset();
              const activeRig = isCelesteActive ? celesteRig : phoenixRig;
              const companionRig = isCelesteActive ? phoenixRig : celesteRig;
              animateCharacterRig(activeRig, 0, true, elapsed, dt, true, true, {
                isTalking: Boolean(store.activeConversationNpcId),
                expression: store.activeConversationNpcId ? 'talking' : 'neutral',
              });
              animateCharacterRig(companionRig, 0, true, elapsed, dt, false, false, {
                isArchitectWorking: !isCelesteActive && activeHour >= 9 && activeHour < 17,
                lookTargetWorld: { x: activeActor.x, y: activeActor.y + 1.62, z: activeActor.z },
              });
            } else {
              const sprintHeld =
                inputHub.keysHeld.has('ShiftLeft') ||
                inputHub.keysHeld.has('ShiftRight') ||
                inputHub.touchSprint;

              const currentSurface = globalPhysicsManager.surfaceManager.getSurfaceAt(
                activeActor.x,
                activeActor.z,
                store.weather,
                store.season
              );
              const currentSlopeDeg = getTerrainSlopeDeg(activeActor.x, activeActor.z);
              const nearbyTalkNpc = store.activeConversationNpcId
                ? npcSystem.getNPCPositionById(store.activeConversationNpcId)
                : null;
              const convSync =
                nearbyTalkNpc && inputMag < 0.15
                  ? computeConversationFacingSync(activeActor, nearbyTalkNpc)
                  : null;

              const loco = playerLocomotion.step({
                input: {
                  forward: rawForward,
                  right: rawRight,
                  sprintHeld: sprintHeld && !sim.isCarryingCargo,
                  walkToggleActive: sim.walkToggleActive || sim.isCarryingCargo,
                  crouchActive: sim.isCrouching && !sim.isCarryingCargo,
                  targetFacingAngleRad: convSync?.inConversationRange ? convSync.speakerHeading : null,
                },
                cameraYaw: sim.camYaw,
                currentHeading: activeActor.heading,
                grounded: activeActor.grounded,
                isSwimming: globalPhysicsManager.characterController.isSwimming,
                slopeAngleDeg: currentSlopeDeg,
                surfaceType: currentSurface.type,
                surfaceGrip: currentSurface.grip,
                sprintItemMultiplier: invBonuses.sprintMultiplier,
                dt,
              });

              activeActor.heading = loco.nextHeading;
              sim.lastTurnRate = loco.turnRateRadPerSec;
              sim.lastLocalFwdSpeed = loco.localForwardSpeed;
              sim.lastLocalRightSpeed = loco.localRightSpeed;
              activeMoveSpeed = loco.smoothedSpeedMs;
              activeIsSprinting = loco.isSprinting;

              if (loco.footstepJustTriggered) {
                soundEngine.playFootstep(loco.isSprinting);
                const insideAnyShop = getStage5ShopContainingPoint(activeActor.x, activeActor.z) !== null;
                if (activeActor.grounded && !insideBuildingName && !insideAnyShop) {
                  sim.footstepSideSign *= -1;
                  const fSin = Math.sin(activeActor.heading);
                  const fCos = Math.cos(activeActor.heading);
                  const footX = activeActor.x + fCos * sim.footstepSideSign * 0.16 + fSin * 0.08;
                  const footZ = activeActor.z - fSin * sim.footstepSideSign * 0.16 + fCos * 0.08;
                  const footWet = Math.max(
                    0.58,
                    surfaceWetness,
                    weatherFrame.rainIntensity,
                    isRainingNow ? 1.0 : 0
                  );
                  wetSplashSpray.spawnFootstepRing(
                    footX,
                    activeActor.y,
                    footZ,
                    footWet,
                    loco.isSprinting ? 1.0 : 0.0
                  );
                }
              }

              if (activeActor.grounded) {
                sim.coyoteTimer = 0.12;
              } else {
                sim.coyoteTimer = Math.max(0, sim.coyoteTimer - dt);
              }

              const jumpJustPressed = inputHub.consumeJustPressed('Space');
              const charRes = globalPhysicsManager.characterController.stepCharacter({
                actor: activeActor,
                desiredVx: loco.desiredVx,
                desiredVz: loco.desiredVz,
                jumpJustPressed,
                jumpMultiplier: invBonuses.jumpMultiplier,
                coyoteTimer: sim.coyoteTimer,
                buildings: activeCollidableBuildings,
                dynamicObstacles: dynamicColliders,
                spatialGrid: actorSpatialGrid,
                actorId: 'player',
                externalFloorY: sim.interiorFloorY > 0 ? sim.interiorFloorY : null,
                surfaceMgr: globalPhysicsManager.surfaceManager,
                waterMgr: globalPhysicsManager.waterManager,
                weather: store.weather,
                season: store.season,
                dt,
              });

              // Stage 8 solid collision pass: Stage 5 walls, Stage 6 trees/poles/hydrants/fountain, Stage 3 people & active car hull
              if (!sim.inVehicle) {
                const wallRes = resolveSolidAabbWalls(activeActor.x, activeActor.z, 0.36, stage5WallBoxes);
                activeActor.x = wallRes.x;
                activeActor.z = wallRes.z;
                const solidCircles = [
                  ...stage6Nature.colliders,
                  ...stage3Crowd.getActorPositions(),
                  { id: 's8_player_car', x: sim.car.x, z: sim.car.z, radius: 1.35 },
                ];
                const circRes = resolveSolidCircleObstacles(activeActor.x, activeActor.z, 0.34, solidCircles);
                activeActor.x = circRes.x;
                activeActor.z = circRes.z;
              }

              if (charRes.justJumped) {
                sim.coyoteTimer = 0;
                const activeRig = isCelesteActive ? celesteRig : phoenixRig;
                activeRig.squashY = 1.18;
                soundEngine.playJump();
              }
              if (charRes.justLanded) {
                const activeRig = isCelesteActive ? celesteRig : phoenixRig;
                activeRig.squashY = 0.82;
                soundEngine.playFootstep(false);
              }

              if (charRes.insideBuildingId) {
                const interiorHit = interiorStreaming.resolveInteriorCollision(
                  activeActor.x,
                  activeActor.y,
                  activeActor.z,
                  0.35
                );
                if (interiorHit.collided) {
                  activeActor.x = interiorHit.x;
                  activeActor.z = interiorHit.z;
                }
                const b = BASE_COLLIDABLE_BUILDINGS.find((item) => item.id === charRes.insideBuildingId);
                const stairOrMezY = getInteriorFloorElevationAt(
                  activeActor.x,
                  activeActor.z,
                  Math.max(activeActor.y, sim.interiorFloorY)
                );
                if (stairOrMezY !== null) {
                  sim.interiorFloorY = stairOrMezY;
                  activeActor.y = stairOrMezY;
                  activeActor.vy = 0;
                  activeActor.grounded = true;
                } else if (sim.interiorFloorY > 0) {
                  sim.interiorFloorY = 0;
                }
                const bBaseY =
                  b && (b.id.startsWith('bldg_sr_') || b.id.startsWith('sr_gen_'))
                    ? 28.0
                    : b && (b.id.startsWith('bldg_ir_') || b.id.startsWith('ir_gen_'))
                    ? 6.0
                    : b && b.id.startsWith('bldg_mv_')
                    ? 8.0
                    : b && b.id.startsWith('bldg_wc_')
                    ? 46.0
                    : b && b.id.startsWith('bldg_ob_')
                    ? 4.0
                    : b && b.id.startsWith('bldg_ss_')
                    ? 2.5
                    : b && b.id === 'bldg_sunridge_amphitheatre'
                    ? 0.87
                    : 0.0;
                const isSecondFloor = sim.interiorFloorY >= bBaseY + 2.1;
                insideBuildingName = b
                  ? isSecondFloor
                    ? `${b.name} (Floor 2)`
                    : b.name
                  : 'Building Interior';
                if (b) {
                  const indoorType = inferBuildingInteriorType(
                    b,
                    (weatherFrame.locationId as Parameters<typeof inferBuildingInteriorType>[1]) ||
                      'vice_bay_city'
                  );
                  const indoorProfile = INDOOR_LIGHTING_PROFILES[indoorType] || INDOOR_LIGHTING_PROFILES.residential;
                  lastIndoorBuildingType = indoorType;
                  lastInsideBuildingName = insideBuildingName;
                  interiorPointLight.color.setHex(indoorProfile.fixtureColorHex);
                  interiorPointLight.distance = indoorProfile.distanceM;
                  interiorPointLight.decay = indoorProfile.decay;
                  interiorPointLight.position.set(
                    (b.minX + b.maxX) / 2,
                    bBaseY + (isSecondFloor ? 7.4 : 5.6),
                    (b.minZ + b.maxZ) / 2
                  );
                  interiorPointLight.intensity = indoorProfile.intensity;
                }
              } else {
                lastIndoorBuildingType = null;
                lastInsideBuildingName = null;
                interiorPointLight.intensity = 0;
                if (sim.interiorFloorY > 0) {
                  sim.interiorFloorY = 0;
                }
              }

              if (charRes.isSwimming && !interactionPrompt) {
                interactionPrompt = 'Swimming in Coastal Water · Buoyancy & Hydrodynamic Drag Active';
              }

              const activeRig = isCelesteActive ? celesteRig : phoenixRig;
              const companionRig = isCelesteActive ? phoenixRig : celesteRig;
              const isTalkingNpc = Boolean(store.activeConversationNpcId);
              const companionDistM = Math.hypot(
                activeActor.x - companionActor.x,
                activeActor.z - companionActor.z
              );
              const activeBodyLanguage = isTalkingNpc
                ? 'conversational'
                : store.safetyAlertLevel > 0
                ? 'alert'
                : 'relaxed';
              const activeGesture =
                sim.greetAnimTimer > 0
                  ? 'greet'
                  : isTalkingNpc
                  ? 'explain'
                  : 'none';
              const activeGesturePhase01 =
                sim.greetAnimTimer > 0
                  ? Math.max(0, Math.min(1, 1 - sim.greetAnimTimer / 1.1))
                  : isTalkingNpc
                  ? (elapsed * 0.65) % 1
                  : 0;

              animateCharacterRig(
                activeRig,
                activeMoveSpeed,
                activeActor.grounded,
                elapsed,
                dt,
                true,
                false,
                {
                  isCrouching: sim.isCrouching,
                  isCarrying: sim.isCarryingCargo,
                  interactingTimer: sim.interactAnimTimer,
                  reachingTimer: sim.reachingTimer,
                  standingUpTimer: sim.standingUpTimer,
                  greetTimer: sim.greetAnimTimer,
                  exitingVehicleTimer: sim.vehicleExitAnimTimer,
                  isTalking: isTalkingNpc,
                  localForwardSpeed: sim.lastLocalFwdSpeed,
                  localRightSpeed: sim.lastLocalRightSpeed,
                  turnRateRadPerSec: sim.lastTurnRate,
                  worldX: activeActor.x,
                  worldZ: activeActor.z,
                  heading: activeActor.heading,
                  groundY: activeActor.y,
                  sampleGroundHeightFn:
                    !insideBuildingName && activeActor.grounded ? groundHeightAt : undefined,
                  expression: isTalkingNpc
                    ? 'talking'
                    : sim.isCarryingCargo
                    ? 'concentrating'
                    : store.safetyAlertLevel > 0
                    ? 'worried'
                    : 'neutral',
                  bodyLanguage: activeBodyLanguage,
                  gesture: activeGesture,
                  gesturePhase01: activeGesturePhase01,
                  windSpeedMs: activeWindSpeedMs,
                  windDirX: activeWindDirX,
                  windDirZ: activeWindDirZ,
                  isIndoors: activeIsIndoors,
                  distanceMeters: 0,
                  lookTargetWorld: nearbyTalkNpc
                    ? { x: nearbyTalkNpc.x, y: nearbyTalkNpc.y + 1.62, z: nearbyTalkNpc.z }
                    : { x: companionActor.x, y: companionActor.y + 1.6, z: companionActor.z },
                }
              );
              animateCharacterRig(companionRig, 0, true, elapsed, dt, false, false, {
                isArchitectWorking: !isCelesteActive && activeHour >= 9 && activeHour < 17 && companionDistM > 3.5,
                bodyLanguage: !isCelesteActive && activeHour >= 9 && activeHour < 17 ? 'professional' : 'relaxed',
                windSpeedMs: activeWindSpeedMs,
                windDirX: activeWindDirX,
                windDirZ: activeWindDirZ,
                isIndoors: activeIsIndoors,
                distanceMeters: companionDistM,
                heading: companionActor.heading,
                lookTargetWorld: { x: activeActor.x, y: activeActor.y + 1.62, z: activeActor.z },
              });
            }
          }
        }

        // Step World Fixed-Timestep Physics (Movable Crates, Floating Buoys & Hinged Building Doors)
        const actorVx = sim.inVehicle
          ? Math.sin(sim.car.heading) * sim.car.speed
          : globalPhysicsManager.characterController.velocity.x;
        const actorVz = sim.inVehicle
          ? Math.cos(sim.car.heading) * sim.car.speed
          : globalPhysicsManager.characterController.velocity.z;

        globalPhysicsManager.stepWorldPhysics(
          dt,
          activeActor.x,
          activeActor.z,
          actorVx,
          actorVz,
          elapsed
        );

        for (const body of globalPhysicsManager.bodies) {
          const mesh = viceBay.physicalBodyMeshes.get(body.id);
          if (mesh) {
            const alpha = globalPhysicsManager.interpolationAlpha;
            const ix = body.prevPosition.x + (body.position.x - body.prevPosition.x) * alpha;
            const iy = body.prevPosition.y + (body.position.y - body.prevPosition.y) * alpha;
            const iz = body.prevPosition.z + (body.position.z - body.prevPosition.z) * alpha;
            mesh.position.set(ix, iy, iz);
            mesh.rotation.y = body.rotationY;
          }
        }

        // Animate all Vice Bay, Metrovale & Sunridge Hills Hinged Doors when player is near
        if (isNearViceBayCore) {
          viceBay.hingeDoorMeshes.forEach((doorMesh, doorId) => {
            if (!doorId.startsWith('door_bldg_') && !doorId.startsWith('int_sr_door_')) return;
            const distToDoor = Math.hypot(
              doorMesh.position.x - activeActor.x,
              doorMesh.position.z - activeActor.z
            );
            const shouldOpen = sim.openDoorIds.has(doorId) || (!sim.inVehicle && distToDoor < 3.4);
            const targetAngle = shouldOpen ? 1.42 : 0;
            doorMesh.rotation.y = THREE.MathUtils.damp(doorMesh.rotation.y, targetAngle, 7.5, dt);
          });
        }
        if (isNearMetrovaleCore) {
          metrovaleCity.hingeDoorMeshes.forEach((doorMesh, doorId) => {
            if (!doorId.startsWith('door_bldg_') && !doorId.startsWith('int_mv_door_')) return;
            const distToDoor = Math.hypot(
              doorMesh.position.x - activeActor.x,
              doorMesh.position.z - activeActor.z
            );
            const shouldOpen = sim.openDoorIds.has(doorId) || (!sim.inVehicle && distToDoor < 3.4);
            const targetAngle = shouldOpen ? 1.42 : 0;
            doorMesh.rotation.y = THREE.MathUtils.damp(doorMesh.rotation.y, targetAngle, 7.5, dt);
          });
        }
        if (isNearSunridgeCore) {
          sunridgeHills.hingeDoorMeshes.forEach((doorMesh, doorId) => {
            const distToDoor = Math.hypot(
              doorMesh.position.x - activeActor.x,
              doorMesh.position.z - activeActor.z
            );
            const shouldOpen = sim.openDoorIds.has(doorId) || (!sim.inVehicle && distToDoor < 3.4);
            const targetAngle = shouldOpen ? 1.42 : 0;
            doorMesh.rotation.y = THREE.MathUtils.damp(doorMesh.rotation.y, targetAngle, 7.5, dt);
          });
        }
        if (isNearIronridgeCore) {
          ironridgeZone.hingeDoorMeshes.forEach((doorMesh, doorId) => {
            const distToDoor = Math.hypot(
              doorMesh.position.x - activeActor.x,
              doorMesh.position.z - activeActor.z
            );
            const shouldOpen = sim.openDoorIds.has(doorId) || (!sim.inVehicle && distToDoor < 3.4);
            const targetAngle = shouldOpen ? 1.42 : 0;
            doorMesh.rotation.y = THREE.MathUtils.damp(doorMesh.rotation.y, targetAngle, 7.5, dt);
          });
        }
        if (isNearParadiseCore) {
          paradiseBeach.hingeDoorMeshes.forEach((doorMesh, doorId) => {
            const distToDoor = Math.hypot(
              doorMesh.position.x - activeActor.x,
              doorMesh.position.z - activeActor.z
            );
            const shouldOpen = sim.openDoorIds.has(doorId) || (!sim.inVehicle && distToDoor < 3.4);
            const targetAngle = shouldOpen ? 1.42 : 0;
            doorMesh.rotation.y = THREE.MathUtils.damp(doorMesh.rotation.y, targetAngle, 7.5, dt);
          });
        }
        if (isNearEvergreenCore) {
          evergreenForest.hingeDoorMeshes.forEach((doorEntry, doorId) => {
            const distToDoor = Math.hypot(
              doorEntry.pivot.position.x - activeActor.x,
              doorEntry.pivot.position.z - activeActor.z
            );
            const shouldOpen = sim.openDoorIds.has(doorId) || (!sim.inVehicle && distToDoor < 3.4);
            const targetAngle = shouldOpen ? 1.42 : 0;
            doorEntry.currentAngle = THREE.MathUtils.damp(doorEntry.currentAngle, targetAngle, 7.5, dt);
            doorEntry.pivot.rotation.y = doorEntry.baseYaw + doorEntry.currentAngle;
          });
        }
        if (isNearFrostpeakCore) {
          frostpeakMountains.hingeDoorMeshes.forEach((doorEntry, doorId) => {
            const distToDoor = Math.hypot(
              doorEntry.pivot.position.x - activeActor.x,
              doorEntry.pivot.position.z - activeActor.z
            );
            const shouldOpen = sim.openDoorIds.has(doorId) || (!sim.inVehicle && distToDoor < 3.4);
            const targetAngle = shouldOpen ? 1.42 : 0;
            doorEntry.currentAngle = THREE.MathUtils.damp(doorEntry.currentAngle, targetAngle, 7.5, dt);
            doorEntry.pivot.rotation.y = doorEntry.baseYaw + doorEntry.currentAngle;
          });
        }
        if (isNearZenithCore) {
          const wp = new THREE.Vector3();
          zenithLake.hingeDoorMeshes.forEach((doorEntry, doorId) => {
            doorEntry.pivot.getWorldPosition(wp);
            const distToDoor = Math.hypot(wp.x - activeActor.x, wp.z - activeActor.z);
            const shouldOpen = sim.openDoorIds.has(doorId) || (!sim.inVehicle && distToDoor < 5.6);
            const targetAngle = shouldOpen ? doorEntry.openAngle : doorEntry.closedAngle;
            doorEntry.pivot.rotation.y = THREE.MathUtils.damp(doorEntry.pivot.rotation.y, targetAngle, 7.5, dt);
          });
        }
        if (isNearRiverviewCore) {
          const wp = new THREE.Vector3();
          riverviewTown.hingeDoorMeshes.forEach((doorEntry, doorId) => {
            doorEntry.pivot.getWorldPosition(wp);
            const distToDoor = Math.hypot(wp.x - activeActor.x, wp.z - activeActor.z);
            const shouldOpen = sim.openDoorIds.has(doorId) || (!sim.inVehicle && distToDoor < 5.6);
            const targetAngle = shouldOpen ? doorEntry.openAngle : doorEntry.closedAngle;
            doorEntry.pivot.rotation.y = THREE.MathUtils.damp(doorEntry.pivot.rotation.y, targetAngle, 7.5, dt);
          });
        }
        if (isNearAirportCore) {
          const wp = new THREE.Vector3();
          urbanverseAirport.hingeDoorMeshes.forEach((doorEntry, doorId) => {
            doorEntry.pivot.getWorldPosition(wp);
            const distToDoor = Math.hypot(wp.x - activeActor.x, wp.z - activeActor.z);
            const shouldOpen = sim.openDoorIds.has(doorId) || (!sim.inVehicle && distToDoor < 5.8);
            const targetAngle = shouldOpen ? doorEntry.openAngle : doorEntry.closedAngle;
            doorEntry.pivot.rotation.y = THREE.MathUtils.damp(doorEntry.pivot.rotation.y, targetAngle, 7.5, dt);
          });
        }
        if (isNearWestridgeCore) {
          const wp = new THREE.Vector3();
          westridgeCliffs.hingeDoorMeshes.forEach((doorEntry, doorId) => {
            doorEntry.pivot.getWorldPosition(wp);
            const distToDoor = Math.hypot(wp.x - activeActor.x, wp.z - activeActor.z);
            const shouldOpen = sim.openDoorIds.has(doorId) || (!sim.inVehicle && distToDoor < 5.6);
            const targetAngle = shouldOpen ? doorEntry.openAngle : doorEntry.closedAngle;
            doorEntry.pivot.rotation.y = THREE.MathUtils.damp(doorEntry.pivot.rotation.y, targetAngle, 7.5, dt);
          });
        }
        if (isNearOceanviewCore) {
          const wp = new THREE.Vector3();
          oceanviewBay.hingeDoorMeshes.forEach((doorEntry, doorId) => {
            doorEntry.pivot.getWorldPosition(wp);
            const distToDoor = Math.hypot(wp.x - activeActor.x, wp.z - activeActor.z);
            const shouldOpen = sim.openDoorIds.has(doorId) || (!sim.inVehicle && distToDoor < 5.6);
            const targetAngle = shouldOpen ? doorEntry.openAngle : doorEntry.closedAngle;
            doorEntry.pivot.rotation.y = THREE.MathUtils.damp(doorEntry.pivot.rotation.y, targetAngle, 7.5, dt);
          });
        }
        if (isNearSilverSandsCore) {
          const wp = new THREE.Vector3();
          silverSandsBeach.hingeDoorMeshes.forEach((doorEntry, doorId) => {
            doorEntry.pivot.getWorldPosition(wp);
            const distToDoor = Math.hypot(wp.x - activeActor.x, wp.z - activeActor.z);
            const shouldOpen = sim.openDoorIds.has(doorId) || (!sim.inVehicle && distToDoor < 5.6);
            const targetAngle = shouldOpen ? doorEntry.openAngle : doorEntry.closedAngle;
            doorEntry.pivot.rotation.y = THREE.MathUtils.damp(doorEntry.pivot.rotation.y, targetAngle, 7.5, dt);
          });
        }
        if (isNearDreamlandCore) {
          const wp = new THREE.Vector3();
          dreamlandEntertainment.hingeDoorMeshes.forEach((doorEntry, doorId) => {
            doorEntry.pivot.getWorldPosition(wp);
            const distToDoor = Math.hypot(wp.x - activeActor.x, wp.z - activeActor.z);
            const shouldOpen = sim.openDoorIds.has(doorId) || (!sim.inVehicle && distToDoor < 5.6);
            const targetAngle = shouldOpen ? doorEntry.openAngle : doorEntry.closedAngle;
            doorEntry.pivot.rotation.y = THREE.MathUtils.damp(doorEntry.pivot.rotation.y, targetAngle, 7.5, dt);
          });
        }
        if (isNearGreenfieldCore) {
          const wp = new THREE.Vector3();
          greenfieldFarms.hingeDoorMeshes.forEach((doorEntry, doorId) => {
            doorEntry.pivot.getWorldPosition(wp);
            const distToDoor = Math.hypot(wp.x - activeActor.x, wp.z - activeActor.z);
            const shouldOpen = sim.openDoorIds.has(doorId) || (!sim.inVehicle && distToDoor < 5.6);
            const targetAngle = shouldOpen ? doorEntry.openAngle : doorEntry.closedAngle;
            doorEntry.pivot.rotation.y = THREE.MathUtils.damp(doorEntry.pivot.rotation.y, targetAngle, 7.5, dt);
          });
        }
        if (isNearPortRoyaleCore) {
          const wp = new THREE.Vector3();
          portRoyaleHarbor.hingeDoorMeshes.forEach((doorEntry, doorId) => {
            doorEntry.pivot.getWorldPosition(wp);
            const distToDoor = Math.hypot(wp.x - activeActor.x, wp.z - activeActor.z);
            const shouldOpen = sim.openDoorIds.has(doorId) || (!sim.inVehicle && distToDoor < 5.6);
            const targetAngle = shouldOpen ? doorEntry.openAngle : doorEntry.closedAngle;
            doorEntry.pivot.rotation.y = THREE.MathUtils.damp(doorEntry.pivot.rotation.y, targetAngle, 7.5, dt);
          });
        }
        if (isNearEasternFrontierCore) {
          const wp = new THREE.Vector3();
          easternFrontier.hingeDoorMeshes.forEach((doorEntry, doorId) => {
            doorEntry.pivot.getWorldPosition(wp);
            const distToDoor = Math.hypot(wp.x - activeActor.x, wp.z - activeActor.z);
            const shouldOpen = sim.openDoorIds.has(doorId) || (!sim.inVehicle && distToDoor < 5.6);
            const targetAngle = shouldOpen ? doorEntry.openAngle : doorEntry.closedAngle;
            doorEntry.pivot.rotation.y = THREE.MathUtils.damp(doorEntry.pivot.rotation.y, targetAngle, 7.5, dt);
          });
        }

        const hideDriverForCockpit =
          sim.inVehicle && !sim.isTransitioningVehicle && store.cameraPerspective === 'cockpit';
        phoenixRig.root.visible = !(
          !isCelesteActive &&
          hideDriverForCockpit
        );
        celesteRig.root.visible = !(
          isCelesteActive &&
          hideDriverForCockpit
        );

        if (sim.inVehicle && !sim.isTransitioningVehicle) {
          const seatSide = activeCatalogVeh.physicsDomain === 'motorcycle' ? 0 : 0.42;
          const seatForward = activeCatalogVeh.physicsDomain === 'motorcycle' ? -0.14 : -0.18;
          const seatSin = Math.sin(sim.car.heading);
          const seatCos = Math.cos(sim.car.heading);
          const driverX = sim.car.x + seatCos * seatSide + seatSin * seatForward;
          const driverZ = sim.car.z - seatSin * seatSide + seatCos * seatForward;
          const driverY =
            sim.car.y + (activeCatalogVeh.physicsDomain === 'motorcycle' ? 0.16 : -0.25);

          if (!isCelesteActive) {
            phoenixRig.root.position.set(driverX, driverY, driverZ);
            phoenixRig.root.rotation.y = sim.car.heading;
            celesteRig.root.position.set(sim.celeste.x, sim.celeste.y, sim.celeste.z);
            celesteRig.root.rotation.y = sim.celeste.heading;
          } else {
            celesteRig.root.position.set(driverX, driverY, driverZ);
            celesteRig.root.rotation.y = sim.car.heading;
            phoenixRig.root.position.set(sim.phoenix.x, sim.phoenix.y, sim.phoenix.z);
            phoenixRig.root.rotation.y = sim.phoenix.heading;
          }
        } else {
          phoenixRig.root.position.set(sim.phoenix.x, sim.phoenix.y, sim.phoenix.z);
          phoenixRig.root.rotation.y = sim.phoenix.heading;

          celesteRig.root.position.set(sim.celeste.x, sim.celeste.y, sim.celeste.z);
          celesteRig.root.rotation.y = sim.celeste.heading;
        }

        const distBetweenHeroes = Math.hypot(
          sim.phoenix.x - sim.celeste.x,
          sim.phoenix.z - sim.celeste.z
        );
        if (distBetweenHeroes < 14) {
          companionActor.heading = Math.atan2(
            activeActor.x - companionActor.x,
            activeActor.z - companionActor.z
          );
        }

        // Check Active Mission Objective Completion (Phase 7 Campaign + Legacy 3D Triggers)
        const currentPos = sim.inVehicle
          ? { x: sim.car.x, y: sim.car.y, z: sim.car.z }
          : { x: activeActor.x, y: activeActor.y, z: activeActor.z };

        if (activeCampaignSess && activeCampaignMissionObj) {
          // 1 Hz timer tick for timed missions (never calls setState at 60 Hz)
          if (
            activeCampaignSess.timeRemainingSec !== null &&
            Math.floor(elapsed) !== Math.floor(elapsed - dt)
          ) {
            store.tickCampaignMissionTimer(1);
          }
          const distToCampaignObj = distance2D(currentPos, activeCampaignMissionObj.coordinates);
          if (distToCampaignObj <= activeCampaignMissionObj.radius) {
            if (!activeCampaignMissionObj.requiresVehicle || sim.inVehicle) {
              soundEngine.playMissionChime();
              store.advanceCampaignObjective();
            } else {
              interactionPrompt = 'Bring a vehicle to this mission objective marker!';
            }
          }
        } else if (store.activeMissionAccepted) {
          const distToObjective = distance2D(currentPos, activeStep.targetPos);
          if (distToObjective <= activeStep.radius) {
            if (!activeStep.requiresVehicle || sim.inVehicle) {
              soundEngine.playMissionChime();
              store.advanceMissionStep();
            } else {
              interactionPrompt = 'Bring a vehicle to this objective marker';
            }
          }
        }

        // NPC Dialogue Proximity Guard & Smooth Camera Conversation Framing
        let convNpcPos: { x: number; y: number; z: number } | null = null;
        if (store.activeConversationNpcId) {
          convNpcPos = npcSystem.getNPCPositionById(store.activeConversationNpcId);
          if (
            !convNpcPos ||
            sim.inVehicle ||
            Math.hypot(activeActor.x - convNpcPos.x, activeActor.z - convNpcPos.z) > 6.5
          ) {
            convNpcPos = null;
            store.setActiveDialogue(null);
            store.setActiveConversationNpcId(null);
          } else if (activeMoveSpeed < 0.15) {
            activeActor.heading = Math.atan2(
              convNpcPos.x - activeActor.x,
              convNpcPos.z - activeActor.z
            );
          }
        }

        // --- INTELLIGENT DYNAMIC CAMERA MANAGER (Character, Vehicle, Interior, Dialogue Framing & Wall Collision Pull-In) ---
        const activeVehicleSpec =
          GARAGE_VEHICLES.find((v) => v.id === store.selectedVehicleId) ||
          GARAGE_VEHICLES[0];

        const activeStage5Room = !sim.inVehicle
          ? getStage5ShopContainingPoint(activeActor.x, activeActor.z)
          : null;

        const camPose = globalCameraManager.computeDesiredPose({
          inVehicle: sim.inVehicle,
          insideBuildingName: insideBuildingName || activeStage5Room?.label || null,
          actorPos: { x: activeActor.x, y: activeActor.y, z: activeActor.z },
          carPos: { x: sim.car.x, y: sim.car.y, z: sim.car.z },
          carHeading: sim.car.heading,
          carSpeed: sim.car.speed,
          vehicleCategory: activeVehicleSpec.category,
          perspective: store.cameraPerspective,
          camYaw: sim.camYaw,
          camPitch: sim.camPitch,
          moveSpeed: activeMoveSpeed,
          isSprinting: activeIsSprinting,
          grounded: activeActor.grounded,
          isSwimming: globalPhysicsManager.characterController.isSwimming,
          buildings: activeCollidableBuildings,
          conversationNpcPos: convNpcPos,
          camZoomDist: sim.camZoomDist,
          interiorRoomBounds: activeStage5Room,
        });

        globalCameraManager.applyDampedCamera(
          camera,
          camPose,
          dt,
          convNpcPos ? 5.5 : CAMERA_FOLLOW_LAMBDA
        );
        _camTarget.set(camPose.lookAt.x, camPose.lookAt.y, camPose.lookAt.z);
        _desiredCamPos.set(camPose.position.x, camPose.position.y, camPose.position.z);

        // Update Pooled Precipitation Particle System (Phase 49: 2D wind-directed & sheltered indoors)
        const activeRainCount = weatherFrame.activeRainParticles;
        const isSnowing = weatherFrame.isSnow;
        if (activeRainCount > 0 && !weatherFrame.isIndoorsSheltered) {
          rainInst.visible = true;
          rainInst.count = activeRainCount;
          rainMat.color.setHex(isSnowing ? 0xffffff : 0xe0f2fe);
          rainMat.opacity = isSnowing ? 0.82 : Math.min(0.76, 0.44 + weatherFrame.rainIntensity * 0.3);
          const fallSpeed = isSnowing ? 9.5 : 24.0 + weatherFrame.rainIntensity * 5.0;
          const windDrift = weatherFrame.wind.normalizedStrength * (isSnowing ? 1.4 : 3.2);
          const streakLengthY = isSnowing ? 0.14 : 0.9 + weatherFrame.rainIntensity * 0.48;
          for (let i = 0; i < activeRainCount; i++) {
            rainPositions[i * 3 + 1] -= fallSpeed * dt;
            rainPositions[i * 3] += weatherFrame.wind.dirX * windDrift * dt;
            rainPositions[i * 3 + 2] += weatherFrame.wind.dirZ * windDrift * dt;
            if (
              rainPositions[i * 3 + 1] < 0 ||
              isPointShelteredIndoors(
                rainPositions[i * 3],
                rainPositions[i * 3 + 2],
                insideBuildingName,
                activeCollidableBuildings
              )
            ) {
              rainPositions[i * 3] = _camTarget.x + (Math.random() - 0.5) * 38;
              rainPositions[i * 3 + 1] = 16 + Math.random() * 6;
              rainPositions[i * 3 + 2] = _camTarget.z + (Math.random() - 0.5) * 38;
            }
            rainDummy.position.set(
              rainPositions[i * 3],
              rainPositions[i * 3 + 1],
              rainPositions[i * 3 + 2]
            );
            rainDummy.scale.set(
              isSnowing ? 2.4 : 1.0,
              streakLengthY,
              isSnowing ? 2.4 : 1.0
            );
            rainDummy.rotation.z = -weatherFrame.wind.dirX * weatherFrame.wind.normalizedStrength * 0.14;
            rainDummy.rotation.x = weatherFrame.wind.dirZ * weatherFrame.wind.normalizedStrength * 0.14;
            rainDummy.updateMatrix();
            rainInst.setMatrixAt(i, rainDummy.matrix);
          }
          rainInst.instanceMatrix.needsUpdate = true;
        } else {
          rainInst.visible = false;
        }

        // Smooth FPS tracker & throttled HUD Telemetry Sync (~6 Hz)
        if (rawDt > 0.001 && rawDt < 0.5) {
          sim.fpsSmoothed = THREE.MathUtils.lerp(sim.fpsSmoothed, 1 / rawDt, 0.08);
        }
        sim.telemetryTimer += dt;
        sim.objectCountTimer += dt;
        if (sim.telemetryTimer >= 0.16) {
          sim.telemetryTimer = 0;
          const displayedKmh = sim.inVehicle
            ? Math.round(Math.abs(sim.car.speed) * 8.0)
            : 0;
          const physicsTelemetry = globalPhysicsManager.getDebugTelemetry({
            actorX: activeActor.x,
            actorY: activeActor.y,
            actorZ: activeActor.z,
            inVehicle: sim.inVehicle,
            carSpeed: sim.car.speed,
            carHeading: sim.car.heading,
            grounded: activeActor.grounded,
            weather: store.weather,
            season: store.season,
          });
          if (store.showPhysicsDebug && (sim.cachedRenderedObjects === 0 || sim.objectCountTimer >= 0.6)) {
            sim.objectCountTimer = 0;
            let count = 0;
            scene.traverseVisible((obj) => {
              if ((obj as THREE.Mesh).isMesh) count++;
            });
            sim.cachedRenderedObjects = count;
          }
          const chunkStats = terrainChunkManager.getStats();
          const perfMem = (
            performance as unknown as { memory?: { usedJSHeapSize: number } }
          ).memory;
          const memoryUsedMb = perfMem
            ? Math.round((perfMem.usedJSHeapSize / (1024 * 1024)) * 10) / 10
            : null;
          store.updateTelemetry({
            playerPos: { x: activeActor.x, y: activeActor.y, z: activeActor.z },
            playerHeading: activeActor.heading,
            celestePos: { x: sim.celeste.x, y: sim.celeste.y, z: sim.celeste.z },
            vehiclePos: { x: sim.car.x, y: sim.car.y, z: sim.car.z },
            vehicleHeading: sim.car.heading,
            inVehicle: sim.inVehicle,
            vehicleTransitionActive: sim.isTransitioningVehicle,
            speedKmh: displayedKmh,
            currentDistrict: getDistrictNameAt(activeActor.x, activeActor.z),
            insideBuildingName,
            interactionPrompt,
            nearbyMissionTriggerId: activeTriggerZone?.missionId ?? null,
            nearbyShopName: nearbyShopZone?.shopName ?? null,
            buildingAccessMessage: buildingAccess?.message
              ? buildingAccess.message.replace(/\s*\(Accessible Interior\)/i, '')
              : null,
            safetyAlertLevel: currentSafetyAlert,
            timeOfDay: liveTimeOfDay,
            physicsTelemetry,
            worldDiagnostics: {
              targetLandAreaKm2: ISLAND_GEOGRAPHY_AUDIT.targetLandAreaKm2,
              actualLandAreaKm2: ISLAND_GEOGRAPHY_AUDIT.actualLandAreaKm2,
              actualLandAreaM2: ISLAND_GEOGRAPHY_AUDIT.actualLandAreaM2,
              boundingWidthMeters: ISLAND_GEOGRAPHY_AUDIT.boundingWidthMeters,
              boundingDepthMeters: ISLAND_GEOGRAPHY_AUDIT.boundingDepthMeters,
              playerChunkX: chunkStats.playerChunkX,
              playerChunkZ: chunkStats.playerChunkZ,
              loadedChunksCount: chunkStats.loadedChunksCount,
              lod0Count: chunkStats.lod0Count,
              lod1Count: chunkStats.lod1Count,
              lod2Count: chunkStats.lod2Count,
              playerElevationM: chunkStats.playerElevationM,
              playerBiome: chunkStats.playerBiome,
              fps: Math.round(sim.fpsSmoothed),
              drawCalls: renderer.info.render.calls,
              renderedObjects: sim.cachedRenderedObjects,
              memoryUsedMb,
              roadSegmentsCount: ISLAND_HIGHWAY_SEGMENTS.length,
              connectedRegionsCount: ISLAND_SETTLEMENTS.length,
              totalRegionsCount: ISLAND_SETTLEMENTS.length,
              streamingStatus: chunkStats.loadedChunksCount > 0 ? 'Streaming Active' : 'Initializing',
            },
          });
          const wantedTele = policeManager.getWantedTelemetry(activeActor.x, activeActor.z);
          if (
            wantedTele.wantedLevel !== store.wantedLevel ||
            wantedTele.wantedStatus !== store.wantedStatus ||
            wantedTele.wantedLevel > 0 ||
            store.policeBlips.length !== wantedTele.blips.length ||
            (wantedTele.blips.length > 0 &&
              Math.hypot(
                (wantedTele.blips[0]?.x ?? 0) - (store.policeBlips[0]?.x ?? 999),
                (wantedTele.blips[0]?.z ?? 0) - (store.policeBlips[0]?.z ?? 999)
              ) > 0.5)
          ) {
            store.setWantedTelemetry({
              wantedLevel: wantedTele.wantedLevel,
              wantedStatus: wantedTele.wantedStatus,
              wantedEvadeProgress: wantedTele.wantedEvadeProgress,
              wantedReason: wantedTele.wantedReason,
              activePursuitCruisers: wantedTele.activePursuitCruisers,
              wantedBustProgress: wantedTele.bustProgress,
              policeBlips: wantedTele.blips,
            });
          }
        }
      }

      planarRoadReflections.render(renderer, scene, camera, {
        elapsed,
        rainIntensity: latestWeatherFrame.rainIntensity,
        nightFactor,
        fogColor:
          scene.fog instanceof THREE.Fog || scene.fog instanceof THREE.FogExp2
            ? scene.fog.color
            : undefined,
        fogDensity:
          scene.fog instanceof THREE.FogExp2
            ? scene.fog.density
            : scene.fog instanceof THREE.Fog
              ? 1.4 / Math.max(90, scene.fog.far)
              : undefined,
      });
      lagoonPlanarReflection.render(renderer, scene, camera, lagoonHiddenObjects);
      camera.updateMatrixWorld();
      weatherPostFX.applySunLight({
        sunDirection: latestSunDir,
        sunColorHex: goldenHdriActive
          ? POLY_HAVEN_GOLDEN_HOUR_SUN_COLOR_HEX
          : latestLightingFrame.sunColorHex,
        cloudCoverage: goldenHdriActive ? 0.1 : latestWeatherFrame.cloudCoverage,
        rainIntensity: latestWeatherFrame.rainIntensity,
        nightFactor: goldenHdriActive ? 0 : nightFactor,
        sunsetFactor: goldenHdriActive ? 0.72 : latestLightingFrame.sunsetFactor,
        isIndoors: Boolean(latestWeatherFrame.isIndoorsSheltered),
      });
      weatherPostFX.applyMotionBlur({
        dt,
        enabled: store.screen === 'playing' && !isSimulationFrozen,
        runner: {
          feetX: sim.inVehicle ? sim.car.x : activeActor.x,
          feetY: sim.inVehicle ? sim.car.y : activeActor.y,
          feetZ: sim.inVehicle ? sim.car.z : activeActor.z,
          heightM: sim.inVehicle ? 1.55 : 1.75,
          innerRadiusM: sim.inVehicle ? 2.35 : 0.72,
          outerRadiusM: sim.inVehicle ? 3.35 : 1.32,
        },
      });
      weatherPostFX.applyAmbientOcclusion({
        isIndoors: Boolean(latestWeatherFrame.isIndoorsSheltered),
      });
      weatherPostFX.applyVolumetricLight({
        sunDirection: latestSunDir,
        sunColorHex: goldenHdriActive
          ? POLY_HAVEN_GOLDEN_HOUR_SUN_COLOR_HEX
          : latestLightingFrame.sunColorHex,
        skyColorHex: hemiLight.color.getHex(),
        sunLight,
        sunLightWide,
        cloudCoverage: goldenHdriActive ? 0.1 : latestWeatherFrame.cloudCoverage,
        rainIntensity: latestWeatherFrame.rainIntensity,
        nightFactor: goldenHdriActive ? 0 : nightFactor,
        sunsetFactor: goldenHdriActive ? 0.72 : latestLightingFrame.sunsetFactor,
        isIndoors: Boolean(latestWeatherFrame.isIndoorsSheltered),
      });
      weatherPostFX.render(activePostFXEnabled);
      hasRenderedOnce = true;

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    (window as unknown as Record<string, unknown>).__URBANVERSE_ENV_ARCH_DIAG__ = () => {
      const perfMem = (
        performance as unknown as { memory?: { usedJSHeapSize: number; totalJSHeapSize: number } }
      ).memory;
      return {
        isSoftwareGl,
        drawCalls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        geometries: renderer.info.memory.geometries,
        textures: renderer.info.memory.textures,
        jsHeapMb: perfMem ? Math.round((perfMem.usedJSHeapSize / (1024 * 1024)) * 10) / 10 : null,
        fps: Math.round(sim.fpsSmoothed),
        terrain: terrainChunkManager.getStats(),
        roadReflections: planarRoadReflections.getStats(),
        wetSplashSpray: wetSplashSpray.getStats(),
        sunRaymarch: weatherPostFX.getSunRaymarchStats(),
        bloom: weatherPostFX.getBloomStats(),
        motionBlur: weatherPostFX.getMotionBlurStats(),
        gtao: weatherPostFX.getGtaoStats(),
        volumetricLight: weatherPostFX.getVolumetricLightStats(),
        waterfall: twinTowerWaterfall.getStats(),
        polyHavenHdri: { ...goldenHdriStats },
        polyHavenPbr: polyHavenPbrUpgrader.getStats(),
        stage1LightAndCamera: {
          toneMapping: renderer.toneMapping === THREE.ACESFilmicToneMapping ? 'ACESFilmic' : 'other',
          outputColorSpace: renderer.outputColorSpace,
          exposure: Number(renderer.toneMappingExposure.toFixed(3)),
          sunColorHex: `#${sunLight.color.getHexString()}`,
          sunIntensity: Number(sunLight.intensity.toFixed(3)),
          hemiSkyHex: `#${hemiLight.color.getHexString()}`,
          hemiGroundHex: `#${hemiLight.groundColor.getHexString()}`,
          hemiIntensity: Number(hemiLight.intensity.toFixed(3)),
          shadowMapSize: currentDualShadowConfig.near.mapSize,
          fogType: scene.fog instanceof THREE.Fog ? 'linear' : scene.fog instanceof THREE.FogExp2 ? 'exp2' : 'none',
          fogColorHex: scene.fog ? `#${scene.fog.color.getHexString()}` : null,
          fogNear: scene.fog instanceof THREE.Fog ? Number(scene.fog.near.toFixed(1)) : null,
          fogFar: scene.fog instanceof THREE.Fog ? Number(scene.fog.far.toFixed(1)) : null,
          cameraFov: Number(camera.fov.toFixed(1)),
          cameraZoomDist: Number(sim.camZoomDist.toFixed(2)),
        },
        stage3People: stage3Crowd.getStats(),
        stage5Buildings: {
          shopCount: stage5World.shopCount,
          shopKeys: stage5World.shopKeys,
          houseCount: stage5World.houseCount,
          hasSchool: stage5World.hasSchool,
          hasSportsCentre: stage5World.hasSportsCentre,
        },
        stage6Nature: {
          treeCount: stage6Nature.treeCount,
          treeShapes: stage6Nature.treeShapes,
          grassBladeCount: stage6Nature.grassBladeCount,
          flowerCount: stage6Nature.flowerCount,
          streetPropCount: stage6Nature.streetPropCount,
          fountainPosition: stage6Nature.fountainPosition,
        },
        stage7: {
          hour: Number(liveTimeOfDay.toFixed(2)),
          weather: useGameStore.getState().weather,
          nightFactor: Number(latestLightingFrame.nightFactor.toFixed(3)),
          sunsetFactor: Number(latestLightingFrame.sunsetFactor.toFixed(3)),
          sunColorHex: `#${sunLight.color.getHexString()}`,
          targetSunColorHex: `#${latestLightingFrame.sunColorHex.toString(16).padStart(6, '0')}`,
          roadRoughness: Number(viceBay.roadMaterial.roughness.toFixed(3)),
          roadMetalness: Number(viceBay.roadMaterial.metalness.toFixed(3)),
          lampPoolCount: stage7LampPools.poolCount,
          lampPoolIntensity: Number(stage7LampPools.getIntensity().toFixed(3)),
          rainVisible: rainInst.visible,
          rainCount: rainInst.count,
          audioMuted: useGameStore.getState().audioMuted,
        },
        stage8: {
          walkSpeedMps: STAGE8_WALK_SPEED_MPS,
          runSpeedMps: STAGE8_RUN_SPEED_MPS,
          wallColliderCount: stage5WallBoxes.length,
          propColliderCount: stage6Nature.colliders.length,
          peopleColliderCount: stage3Crowd.getStats().totalPeople,
          isSeated: sim.isSeated,
          inVehicle: sim.inVehicle,
        },
        phase41Environment: environmentDetails.getStats(),
        phase42Showcase: {
          triangleCounts: coastalArchPavilion.triangleCounts,
          meshCounts: coastalArchPavilion.meshCounts,
          collisionBounds: coastalArchPavilion.collisionBounds,
        },
        phase43Facades: facadeLibrary.getMetrics(),
        phase44Interiors: interiorStreaming.getStats(),
        phase45Trees: treeSpeciesSystem.getStats(),
        phase46BiomeVeg: biomeVegetationSystem.getStats(),
        phase47Pbr: unifiedPbrLibrary.getStats(),
        phase48Lighting: {
          activeDirectionalLights: 1,
          activeHemisphereLights: 1,
          activePooledLocalLights: 3,
          shadowCastingLights: (sunLight.castShadow ? 1 : 0) + (sunLightWide.visible && sunLightWide.castShadow ? 1 : 0),
          shadowTier: currentShadowConfig.tier,
          shadowMapSize: currentDualShadowConfig.mapSize,
          shadowFrustumRadiusM: currentDualShadowConfig.wide.frustumRadiusM,
          worldUnitsPerTexel: Number(currentDualShadowConfig.near.worldUnitsPerTexel.toFixed(4)),
          shadowCascadeCount: sunLightWide.visible ? 2 : sunLight.castShadow ? 1 : 0,
          shadowNearMapSize: currentDualShadowConfig.near.mapSize,
          shadowWideMapSize: currentDualShadowConfig.wide.mapSize,
          shadowNearFrustumRadiusM: currentDualShadowConfig.near.frustumRadiusM,
          shadowWideFrustumRadiusM: currentDualShadowConfig.wide.frustumRadiusM,
          shadowPcfKernel: '3x3',
          activeReflectionBucket: reflectionEnvManager.getActiveBucket(),
          cachedReflectionBuckets: reflectionEnvManager.getCachedCount(),
          reflectionTechnique: 'Equirectangular HalfFloat HDRI PMREM Sky Environment',
          hdrEnvironmentActive: reflectionEnvManager.getEnvironmentMetadata().isHdr,
          sunDirectionElevationDeg: Number(
            (Math.asin(Math.max(-1, Math.min(1, latestLightingFrame.sunDirection.y))) * (180 / Math.PI)).toFixed(1)
          ),
          sunColorHex: latestLightingFrame.sunColorHex,
          currentPeriod: latestLightingFrame.period,
          currentSunIntensity: latestLightingFrame.sunIntensity,
          currentEnvIntensity: Number(scene.environmentIntensity.toFixed(3)),
          currentExposure: Number(renderer.toneMappingExposure.toFixed(3)),
          indoorActive: lastIndoorBuildingType !== null,
          activeIndoorBuildingType: lastIndoorBuildingType,
        } satisfies GlobalLightingRuntimeStats,
        phase49Weather: dynamicWeatherEngine.getStats(),
        phase50Atmosphere: worldAtmosphere.getStats(),
        phase51Animations: {
          boneCount: phoenixRig.skeletonInst.boneList.length,
          clipStatesCount: ALL_CHARACTER_ANIM_STATES.length,
          activePlayerAnimState:
            (useGameStore.getState().activeCharacter === 'celeste' ? celesteRig : phoenixRig)
              .animController.currentState,
        },
        phase52Locomotion: {
          currentGait: playerLocomotion.currentGait,
          smoothedSpeedMs: Number(playerLocomotion.smoothedSpeedMs.toFixed(2)),
          sanity: runLocomotionSanityCheck(useGameStore.getState().weather, useGameStore.getState().season),
        },
        phase53Interactions: {
          ladderZonesCount: ACCESSIBLE_LADDER_ZONES.length,
          outdoorSeatsCount: OUTDOOR_SEAT_ZONES.length,
          carryZonesCount: CARRY_PICKUP_ZONES.length,
          isClimbingLadder: sim.isClimbingLadder,
          isSeated: sim.isSeated,
          isCarryingCargo: sim.isCarryingCargo,
        },
        phase54Physics: {
          slopeAngleDeg: Number(globalPhysicsManager.characterController.slopeAngleDeg.toFixed(1)),
          isSteepSliding: globalPhysicsManager.characterController.isSteepSliding,
          spatialGridCells: actorSpatialGrid.cellCount,
          spatialGridItems: actorSpatialGrid.itemCount,
          jumpCooldownTimer: Number(globalPhysicsManager.characterController.jumpCooldownTimer.toFixed(2)),
        },
        phase55VehicleTransition: {
          phase: vehicleEntryExitCtrl.phase,
          seatRole: vehicleEntryExitCtrl.seatRole,
          doorSide: vehicleEntryExitCtrl.doorSide,
          doorOpenRatio: Number(vehicleEntryExitCtrl.doorOpenRatio.toFixed(2)),
          occupiedSeatsTotal: vehicleEntryExitCtrl.occupancy.snapshotOccupiedCount(),
        },
        phase56AnimalLibrary: {
          speciesCount: ANIMAL_SPECIES_CATALOG.length,
          animationClipsCount: ANIMAL_ANIMATION_CLIPS.length,
          cachedGeometries: sharedWildlifeAssetCache.getStats().cachedGeometries,
          cachedMaterials: sharedWildlifeAssetCache.getStats().cachedMaterials,
          cachedTextures: sharedWildlifeAssetCache.getStats().cachedTextures,
          tier1ActiveRigs: animalManager.getMetrics().activeTier1RigCount,
          tier2ActiveLods: animalManager.getMetrics().activeTier2MeshCount,
          tier3InstancedCount: animalManager.getMetrics().activeTier3InstancedCount,
        },
        phase57Population200k: {
          totalIdentities: animalManager.getMetrics().totalIdentities,
          targetTotal: TOTAL_WILDLIFE_ANIMALS,
          soaMemoryMb: Number((animalManager.getMetrics().soaMemoryBytes / (1024 * 1024)).toFixed(2)),
          spatialCells: animalManager.getMetrics().spatialCellCount,
          lastStepMs: animalManager.getMetrics().lastStepDurationMs,
          persistentDeltasCount: animalManager.getMetrics().persistentDeltasCount,
        },
        phase58BehaviorAudio: {
          tier1Count: animalManager.getMetrics().tier1Full3DCount,
          tier2Count: animalManager.getMetrics().tier2Simplified3DCount,
          tier3Count: animalManager.getMetrics().tier3HerdSimulatedCount,
          tier4Count: animalManager.getMetrics().tier4StatisticalCount,
          closestFriendlyAnimal: animalManager.closestInteractableAnimal?.commonName ?? null,
        },
        phase59HabitatsMigration: {
          habitatsCount: URBANVERSE_HABITATS.length,
          migrationRoutesCount: URBANVERSE_MIGRATION_ROUTES.length,
          ecosystem: animalManager.getMetrics().ecosystem,
          compatibilityAudit: validateSpeciesCompatibilityMatrix(),
        },
        phase60LocomotionBoundaries: {
          landSpeciesCount: ANIMAL_SPECIES_CATALOG.filter((s) => s.scientificGroup === 'mammal' || s.scientificGroup === 'reptile' || s.scientificGroup === 'amphibian').length,
          avianSpeciesCount: ANIMAL_SPECIES_CATALOG.filter((s) => s.scientificGroup === 'bird').length,
          marineSpeciesCount: ANIMAL_SPECIES_CATALOG.filter((s) => s.scientificGroup === 'marine').length,
          watercraftActive:
            sim.inVehicle &&
            getVehicleById(useGameStore.getState().selectedVehicleId)?.category === 'B_WATER',
        },
        phase61VehicleRegistry: auditPhase61VehicleRegistry(),
        phase62To67VehicleModels: {
          activeArchetype: sportsCar.activeArchetype,
          activeCategoryGroup: sportsCar.activeCategoryGroup,
          wheelCount: sportsCar.wheels.length,
          hasLod2Proxy: Boolean(sportsCar.attachments.lod2ProxyMesh),
          showroomDisplayRigs: showroomBayMeshes.length,
          registryCacheStats: sharedVehicleAssetCache.getStats(),
        },
        phase68InteriorsDashboards: {
          hasInteriorRig: Boolean(sportsCar.interiorRig),
          hasLiveClusterCanvas: Boolean(sportsCar.interiorRig.clusterCanvas),
          cameraPerspective: useGameStore.getState().cameraPerspective,
          activeSeatsConnected: true,
        },
        phase69UnifiedPhysics: (() => {
          const rec = getUnifiedVehicleRecord(useGameStore.getState().activeCatalogVehicleId);
          const prof = getUnifiedPhysicsProfile(rec);
          return {
            profileId: prof.profileId,
            suspensionType: prof.suspensionType,
            hasAbs: prof.hasAbs,
            hasRegenBraking: prof.hasRegenBraking,
            trailerCapable: prof.trailerCapable,
            currentCompressionM: Number(globalPhysicsManager.vehicleController.suspensionCompression.toFixed(3)),
          };
        })(),
        phase70VehicleAnimAudio: {
          headlightsOn: vehicleLightsState.headlightsOn,
          highBeamsOn: vehicleLightsState.highBeamsOn,
          leftIndicatorOn: vehicleLightsState.leftIndicatorOn,
          rightIndicatorOn: vehicleLightsState.rightIndicatorOn,
          hazardOn: vehicleLightsState.hazardOn,
          wipersOn: vehicleLightsState.wipersOn,
          sirenOn: vehicleLightsState.sirenOn,
          spatialAudioReady: true,
        },
        phase71ConditionCustomisation: (() => {
          const curStore = useGameStore.getState();
          return {
            overallCondition: curStore.activeVehicleExtendedCondition.overall,
            dirtLevel: curStore.activeVehicleExtendedCondition.dirtLevel,
            workshopCount: REPAIR_WORKSHOPS.length,
            historyEntries: curStore.activeVehicleExtendedCondition.maintenanceHistory.length,
            activePaintFinish: curStore.vehiclePaintFinishes[curStore.selectedVehicleId] ?? 'metallic',
          };
        })(),
        phase72VehicleIntegrationAudit: runPhase72VehicleIntegrationAudit(),
        phase73OceanWaveSim: (() => {
          const curStore = useGameStore.getState();
          const diagSea = getSeaStateFromWeather(curStore.weather, latestWeatherFrame.wind.speedMs * 3.6);
          const waterMat = viceBay.waterMesh.material as THREE.MeshPhysicalMaterial;
          return {
            qualityTier: waterQualityTier,
            seaState: diagSea.label,
            sampleWaveAtShore: sampleOceanWaveHeightAndNormal(80, 0, performance.now() * 0.001, diagSea),
            shaderActive: Boolean(waterMat.userData?.isUnifiedLagoonWaterShader),
            lagoonWater: {
              fog: waterMat.fog,
              toneMapped: waterMat.toneMapped,
              receiveShadow: viceBay.waterMesh.receiveShadow,
              shallowColorHex: `#${unifiedOceanShader.uniforms.uShallowColor.value.getHexString()}`,
              deepColorHex: `#${unifiedOceanShader.uniforms.uDeepColor.value.getHexString()}`,
              tileMeters: [
                unifiedOceanShader.uniforms.uTileSizeA.value,
                unifiedOceanShader.uniforms.uTileSizeB.value,
              ],
              scrollSpeedMps: [
                unifiedOceanShader.uniforms.uScrollSpeedA.value,
                unifiedOceanShader.uniforms.uScrollSpeedB.value,
              ],
              fresnelF0: unifiedOceanShader.uniforms.uFresnelF0.value,
              planarReflection: lagoonPlanarReflection.getStats(),
            },
          };
        })(),
        phase74RiversLakesWaterfalls: {
          lakeCount: UNIFIED_LAKES_CATALOG.length,
          waterfallCount: UNIFIED_WATERFALLS_CATALOG.length,
          riverAudit: auditIslandRivers(),
        },
        phase75WaterFoamUnderwater: {
          activeDisturbances: waterDisturbances.getActiveCount(),
          underwaterState: computeUnderwaterAtmosphere(
            camera.position.y,
            -0.38,
            Math.max(0, -0.38 - camera.position.y),
            useGameStore.getState().timeOfDay
          ),
          qualityTier: waterQualityTier,
        },
        phase76SkySunMoonClouds: (() => {
          const celStats = worldAtmosphere.getCelestialStats();
          return {
            sun: celStats.sun,
            moon: celStats.moon,
            cloudStrataCount: 3,
            cloudCoverage: latestWeatherFrame.cloudCoverage,
          };
        })(),
        phase77StarsAtmosphereDayNight: (() => {
          const celStats = worldAtmosphere.getCelestialStats();
          return {
            starCount: celStats.starCount,
            starVisibility: celStats.starVisibility,
            constellationNames: celStats.constellationNames,
            detailedPhase: celStats.detailedPhase,
          };
        })(),
        phase78WeatherStormsWind: (() => {
          const nowSec = performance.now() * 0.001;
          const stormCell = evaluateActiveStormCell(
            camera.position.x,
            camera.position.z,
            nowSec,
            latestWeatherFrame.rainIntensity
          );
          const surfacePuddles = computeSurfacePuddleAndRunoff(
            latestWeatherFrame.surfaceWetness,
            latestWeatherFrame.rainIntensity,
            latestWeatherFrame.isIndoorsSheltered
          );
          const weatherAudioTargets = computeWeatherAudioTargets({
            rainIntensity: latestWeatherFrame.rainIntensity,
            windStrength01: Math.min(1, latestWeatherFrame.wind.normalizedStrength),
            lightningFlash: latestWeatherFrame.lightningFlash,
            isIndoors: latestWeatherFrame.isIndoorsSheltered,
            nearWater: camera.position.x > 45,
            inForest: camera.position.x < -5500 && camera.position.z < -6000,
          });
          return {
            activeCondition: latestWeatherFrame.activeCondition,
            stormCell,
            surfacePuddles,
            weatherAudioTargets,
          };
        })(),
        phase79WorldIntegrationAudit: runPhase79WorldIntegrationAudit(),
        phase80PhysicsValidation: runPhase80PhysicsValidation(),
        phase81AiAndGameplayValidation: runPhase81AiAndGameplayValidation(),
        phase82DeviceAndAdaptiveGraphics: (() => {
          const rendererStr = isSoftwareGl ? 'SwiftShader Software WebGL' : 'Hardware WebGL';
          const caps = detectDeviceCapabilities({ rendererString: rendererStr });
          const profile = resolveExtendedQualityProfile(
            useGameStore.getState().graphicsPreset,
            isSoftwareGl,
            caps.formFactor === 'phone'
          );
          return {
            capabilities: caps,
            activeProfile: profile,
          };
        })(),
        phase83PerformanceStress: runPhase83PerformanceStressBenchmark(),
        phase84SaveIntegrity: {
          firebaseSave: firebaseManager.getSaveDiagnostics(),
          localEnvelope: safeReadLocalSaveWithRecovery().diagnostics,
        },
        phase85FinalReleaseAudit: runPhase85FinalReleaseAudit({
          rendererString: isSoftwareGl ? 'SwiftShader Software WebGL' : 'Hardware WebGL',
        }),
        phase86To90CharacterRealism: {
          audit: buildCharacterRealismAuditPhase90(),
          activeCharacterHairPhysics: (
            useGameStore.getState().activeCharacter === 'celeste' ? celesteRig : phoenixRig
          ).animController.getLatestHairPhysics(),
          phoenixCustomProfile: useGameStore.getState().characterCustomisation.phoenix,
          celesteCustomProfile: useGameStore.getState().characterCustomisation.celeste,
        },
        phase91To95NpcIntelligence: npcEcosystem.getPhase91To95Audit(),
        phase96To100Civilization: npcEcosystem.getPhase96To100Audit(),
        phase101To105Economy: getWorldEconomyEcosystem().getPhase101To105Audit(),
        phase106To110Ecosystem: getWorldEcosystemPhase106To110().getPhase106To110Audit(),
        phase111To115Ecosystem: getWorldEcosystemPhase111To115().getPhase111To115Audit(),
        phase116To120Ecosystem: getWorldEcosystemPhase116To120().getPhase116To120Audit(),
        audits: {
          phase41: auditEnvironmentAll17Locations(),
          phase42: validateBuildingStructuresAll17Locations(),
          phase43: auditBuildingFacadesAll17Locations(),
          phase44: auditBuildingInteriorsPhase44(),
          phase45: auditTreeSpeciesPhase45(),
          phase46: auditBiomeVegetationPhase46(),
          phase47: auditPbrMaterialsPhase47(),
          phase48: auditGlobalLightingPhase48(),
          phase49: auditWeatherSimulationPhase49(),
          phase50: auditWorldAtmospherePhase50(
            (hour) =>
              computeGlobalLightingFrame({
                worldHour: hour,
                cloudCoverage: 0.15,
                rainIntensity: 0,
                fogDensityNorm: 0.06,
              }),
            () => latestWeatherFrame
          ),
        },
      };
    };

    (window as unknown as Record<string, unknown>).__URBANVERSE_POLICE_DIAG__ = () => ({
      ...policeManager.getWantedTelemetry(
        sim.inVehicle ? sim.car.x : sim.phoenix.x,
        sim.inVehicle ? sim.car.z : sim.phoenix.z
      ),
      playerX: sim.inVehicle ? sim.car.x : sim.phoenix.x,
      playerZ: sim.inVehicle ? sim.car.z : sim.phoenix.z,
      inVehicle: sim.inVehicle,
      speedKmh: sim.inVehicle ? Math.round(Math.abs(sim.car.speed) * 8.0) : 0,
    });

    (window as unknown as Record<string, unknown>).__URBANVERSE_SET_NORMAL_MAPS__ = (
      enabled: boolean
    ) => {
      polyHavenPbrUpgrader.setNormalMapsEnabled(enabled);
      return polyHavenPbrUpgrader.getStats();
    };
    (window as unknown as Record<string, unknown>).__URBANVERSE_SET_AO_VIEW__ = (
      mode: GtaoViewMode
    ) => weatherPostFX.setAoViewMode(mode);
    (window as unknown as Record<string, unknown>).__URBANVERSE_SET_VOLUMETRIC_LIGHT__ = (
      opts: boolean | { enabled?: boolean; intensity?: number }
    ) =>
      weatherPostFX.setVolumetricLight(typeof opts === 'boolean' ? { enabled: opts } : opts);

    frameId = requestAnimationFrame(tick);

    return () => {
      isDisposed = true;
      delete (window as unknown as Record<string, unknown>).__URBANVERSE_ENV_ARCH_DIAG__;
      delete (window as unknown as Record<string, unknown>).__URBANVERSE_POLICE_DIAG__;
      delete (window as unknown as Record<string, unknown>).__URBANVERSE_SET_NORMAL_MAPS__;
      delete (window as unknown as Record<string, unknown>).__URBANVERSE_SET_AO_VIEW__;
      delete (window as unknown as Record<string, unknown>).__URBANVERSE_SET_VOLUMETRIC_LIGHT__;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver?.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      renderer.domElement.removeEventListener('wheel', onWheel);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', onResize);
      glbMountDisposed = true;
      disposeGlbAvatarFromRig(phoenixRig);
      disposeGlbAvatarFromRig(celesteRig);
      phoenixRig.dispose();
      celesteRig.dispose();
      sportsCar.dispose();
      for (const sBay of showroomBayMeshes) sBay.dispose();
      sharedVehicleAssetCache.disposeAll();
      npcSystem.dispose(scene);
      stage3Crowd.dispose();
      stage5World.dispose();
      stage6Nature.dispose();
      stage7LampPools.dispose();
      wetSplashSpray.dispose();
      livingCity.dispose(scene);
      animalManager.dispose(scene);
      policeManager.dispose(scene);
      missionTriggerRenderer.dispose(scene);
      worldStreaming.dispose(scene);
      weatherCloudCanopy.dispose();
      weatherPostFX.dispose();
      scene.remove(twinTowerWaterfall.group);
      twinTowerWaterfall.dispose();
      terrainChunkManager.dispose();
      environmentDetails.dispose(scene);
      interiorStreaming.dispose(scene);
      treeSpeciesSystem.dispose(scene);
      biomeVegetationSystem.dispose(scene);
      unifiedPbrLibrary.dispose();
      worldAtmosphere.dispose();
      scene.remove(coastalArchPavilion.lod);
      coastalArchPavilion.dispose();
      viceBayArchMats.foundationMat.dispose();
      viceBayArchMats.trimMat.dispose();
      viceBayArchMats.roofMat.dispose();
      viceBayArchMats.glassMat.dispose();
      viceBayArchMats.frameMat.dispose();
      viceBayArchMats.doorMat.dispose();
      viceBayArchMats.metalMat.dispose();
      facadeLibrary.dispose();
      zenithLake.dispose();
      riverviewTown.dispose();
      urbanverseAirport.dispose();
      westridgeCliffs.dispose();
      oceanviewBay.dispose();
      silverSandsBeach.dispose();
      dreamlandEntertainment.dispose();
      greenfieldFarms.dispose();
      portRoyaleHarbor.dispose();
      easternFrontier.dispose();
      railwayVisuals.dispose();
      aviationVisuals.dispose();
      marineVisuals.dispose();
      publicTransportVisuals.dispose();
      bindColorGradeController(null);
      polyHavenDisposed = true;
      if (goldenEnvRT) {
        goldenEnvRT.dispose();
        goldenEnvRT = null;
      }
      if (goldenHdrTex) {
        setSharedPenthouseHdri(null);
        goldenHdrTex.dispose();
        goldenHdrTex = null;
      }
      reflectionEnvManager.dispose();
      lagoonPlanarReflection.dispose();
      unifiedOceanShader.dispose();
      planarRoadReflections.dispose();
      polyHavenPbrUpgrader.dispose();
      disposeEmissiveGlowCache();
      waterDisturbances.clear();
      scene.environment = null;
      disposeObject3DTree(scene);
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={mountRef}
      data-testid="urbanverse-webgl-mount"
      className="fixed inset-0 w-full h-full overflow-hidden bg-slate-950"
    />
  );
};
