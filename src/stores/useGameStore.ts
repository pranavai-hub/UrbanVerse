import { create } from 'zustand';
import { INITIAL_MISSIONS } from '../game/missions/missionDefinitions';
import {
  GARAGE_VEHICLES,
  ISLAND_GEOGRAPHY_AUDIT,
  VICE_BAY_BUILDINGS,
} from '../game/world/cities/worldData';
import { SHOP_CATALOG } from '../game/shops/shopCatalog';
import {
  REAL_ESTATE_ECONOMY_NPCS,
  VICE_BAY_CITIZENS,
  VICE_BAY_DISTRICT_CITIZENS,
  getNPCConversationOptions,
} from '../game/npcs/NPCSystem';
import { VICE_BAY_BUS_STOPS, getBusScheduleInfo } from '../game/world/viceBayInteractions';
import { firebaseManager } from '../services/FirebaseManager';
import {
  CameraPerspective,
  DeviceDetectionMode,
  GPSRouteResult,
  GameScreenState,
  GraphicsPreset,
  HudScale,
  MinimapMode,
  ModalTab,
  PersistentVehicleRecord,
  PhysicsDebugTelemetry,
  PlatformMode,
  PlayableCharacterId,
  SeasonState,
  Vector3Tuple,
  VehicleCustomizationState,
  VehicleDamageState,
  WeatherState,
  WorldDiagnosticsTelemetry,
} from '../types/game';
import { ISLAND_HIGHWAY_SEGMENTS, globalGPSManager } from '../game/navigation/GPSManager';
import { ISLAND_SETTLEMENTS } from '../game/world/islandGeography';
import { VEHICLE_CATALOG, getVehicleById } from '../game/vehicles/vehicleCatalog';
import {
  SHOWROOM_DISPLAY_BAYS,
  applyVehicleImpactDamage,
  calculateVehicleRepairCost,
  createDefaultCustomization,
  createInitialPersistentVehicleFleet,
  createPristineDamageState,
  getIslandTransportOptions,
  getOverallVehicleCondition,
  syncVehicleStateInPersistentFleet,
  updatePersistentFleetTiers,
} from '../game/vehicles/vehicleEcosystem';
import {
  ExtendedVehicleCondition,
  MaintenanceServiceId,
  PaintFinishId,
  applyExtendedImpactAndWear,
  applyMaintenanceService,
  createPristineExtendedCondition,
  fromLegacyDamageState,
  toLegacyDamageState,
} from '../game/vehicles/vehicleConditionAndCustomisation';
import { ALL_1200_MISSIONS, MissionChoiceOption } from '../game/missions/MissionDatabase';
import {
  HONEST_JOBS_CATALOG,
  LEGITIMATE_BUSINESS_CATALOG,
  REAL_ESTATE_PROPERTIES,
  FinancialTransaction,
  calculateDailyNetBusinessIncome,
  createLedgerEntry,
} from '../game/economy/EconomyManager';
import {
  BusinessOpeningHoursMode,
  CommercialBusinessOperationState,
  INTERIOR_FURNITURE_CATALOG,
  PHASE6_PROPERTY_DATABASE,
  PropertyInteriorCustomizationState,
  PropertyRentalAgreement,
  PropertyTransactionRecord,
  REAL_ESTATE_TENANT_NPCS,
  RESIDENCE_STORAGE_ITEMS,
  RESIDENCE_WARDROBE_OUTFITS,
  calculatePropertyResaleValue,
  createDefaultCommercialOperation,
  createDefaultInteriorCustomization,
  loadPhase6EconomySnapshot,
  runScheduledEconomicSettlement,
  savePhase6EconomySnapshot,
} from '../game/economy/PropertySystem';
import {
  CHARACTER_DISPLAY_NAMES,
  migrateLegacyDisplayName,
} from '../game/characters/characterMigration';
import {
  MissionHistoryEntry,
  appendMissionHistoryEntry,
  createMissionHistoryEntry,
  loadMissionHistory,
  persistMissionHistory,
} from '../game/missions/missionHistory';
import {
  ActiveCampaignSession,
  CampaignProgressState,
  PlayableCampaignMission,
  StoryCharacterId,
  createInitialCampaignState,
  evaluateMissionPrerequisites,
  getPlayableCampaignMission,
  loadPhase7CampaignSnapshot,
  resolveContextualDialogueLine,
  savePhase7CampaignSnapshot,
} from '../game/missions/StoryCampaignEngine';
import {
  EvidenceItemRecord,
  IncidentCategory,
  IncidentSeverity,
  LawAndReputationState,
  POLICE_OFFICER_NPCS,
  PoliceDepartmentId,
  ISLAND_COURTHOUSES,
  createIncidentRecord,
  createInitialLawAndReputationState,
  getOfficerContextDialogue,
  loadPhase8LawSnapshot,
  recalculateLawStateSummary,
  savePhase8LawSnapshot,
} from '../game/law/LawEnforcementSystem';
import {
  DEFAULT_MULTIPLAYER_CONFIG,
  MultiplayerConnectionStatus,
  MultiplayerEventLogEntry,
  MultiplayerRole,
  MultiplayerSessionConfig,
  NetworkDiagnosticsMetrics,
  PlayerPublicIdentity,
  RemotePlayerSnapshot,
  SharedVehicleNetworkState,
} from '../game/multiplayer/MultiplayerProtocol';
import {
  AuthoritativeActionFeedback,
  CoordinatorSnapshotListenerPayload,
  globalMultiplayerCoordinator,
} from '../game/multiplayer/MultiplayerEngine';
import { formatGameHourLabel } from '../game/economy/EconomyManager';
import { soundEngine } from '../game/audio/soundEngine';
import { clampSensitivity, isValidGraphicsPreset } from '../game/engine/PerformanceManager';
import { MegaNPCPersistentDelta } from '../game/npcs/MegaPopulationManager';
import { getUrbanverseNpcEcosystem } from '../game/npcs/urbanverseNpcEcosystem';
import { getWorldEconomyEcosystem } from '../game/economy/worldEconomyEcosystemPhase105';
import { getWorldEcosystemPhase106To110 } from '../game/economy/worldEcosystemPhase106To110';
import { getWorldEcosystemPhase111To115 } from '../game/economy/worldEcosystemPhase111To115';
import { getWorldEcosystemPhase116To120 } from '../game/economy/worldEcosystemPhase116To120';
import { getWorldExpansionPhase121To130 } from '../game/systems121_130/worldExpansionPhase121To130';
import {
  WILDLIFE_DELTAS_STORAGE_KEY,
  WildlifePersistentDelta,
} from '../game/wildlife/WildlifeSimulationManager';
import {
  CharacterCustomisationProfile,
  NamedCustomOutfitPreset,
  PersistedCharacterCustomisationState,
  createDefaultCustomisationProfile,
  loadCharacterCustomisationState,
  saveCharacterCustomisationState,
} from '../game/characters/clothingLibraryPhase89';

export type MissionModalSubTab =
  | 'chapters'
  | 'database'
  | 'romance'
  | 'endings'
  | 'history'
  | 'vice_bay_phase1';

interface ActiveDialogue {
  speaker: string;
  line: string;
}

export type SaveSyncStatus = 'idle' | 'saving' | 'saved_cloud' | 'saved_local' | 'error';

interface GameStoreState {
  screen: GameScreenState;
  selectedPlatform: PlatformMode;
  activeModal: ModalTab;
  activeCharacter: PlayableCharacterId;
  characterTransitionBanner: string | null;

  // Firebase Auth & Cloud Save status
  authUserUid: string | null;
  authUserEmail: string | null;
  authDisplayName: string;
  saveStatus: SaveSyncStatus;
  saveRevision: number;

  // Player & Vehicle runtime telemetry (throttled for HUD)
  playerPos: Vector3Tuple;
  playerHeading: number;
  celestePos: Vector3Tuple;
  vehiclePos: Vector3Tuple;
  vehicleHeading: number;
  inVehicle: boolean;
  vehicleTransitionActive: boolean;
  speedKmh: number;
  selectedVehicleId: string;
  ownedVehicleIds: string[];
  activeCatalogVehicleId: string;
  ownedCatalogVehicleIds: string[];
  vehicleAltitudeMeters: number;
  vehicleSubmergeDepthMeters: number;
  vehicleAttachmentRatio: number;
  vehicleFuelPercent: number;
  vehicleConditionPercent: number;
  activeVehicleDamage: VehicleDamageState;
  activeVehicleExtendedCondition: ExtendedVehicleCondition;
  vehiclePaintFinishes: Record<string, PaintFinishId>;
  vehicleCustomizations: Record<string, VehicleCustomizationState>;
  persistentVehicleFleet: PersistentVehicleRecord[];
  headlightsOn: boolean;
  cameraPerspective: CameraPerspective;
  currentDistrict: string;
  insideBuildingName: string | null;
  interactionPrompt: string | null;
  nearbyMissionTriggerId: string | null;
  nearbyShopName: string | null;
  buildingAccessMessage: string | null;
  safetyAlertLevel: number;
  wantedLevel: number;
  wantedStatus: 'clear' | 'pursuing' | 'searching' | 'evading' | 'busted';
  wantedEvadeProgress: number;
  wantedReason: string;
  activePursuitCruisers: number;
  wantedBustProgress: number;
  wantedLastFine: number;
  policeBlips: Array<{ id: string; x: number; z: number; heading: number; pursuing: boolean }>;
  playerHealth: number;

  // Progression, Economy, Bank, Businesses, Properties & 1,200 Missions
  credits: number; // Wallet Cash
  bankBalance: number; // Urbanverse National Bank Balance
  financialLedger: FinancialTransaction[];
  appliedJobIds: string[];
  activeJobId: string | null;
  reputation: number;
  ownedBusinessIds: string[];
  ownedPropertyIds: string[];
  viewedPropertyIds: string[];
  preferredResidenceId: string;
  propertyPurchaseHistory: PropertyTransactionRecord[];
  propertyInteriorCustomizations: Record<string, PropertyInteriorCustomizationState>;
  rentalAgreements: Record<string, PropertyRentalAgreement>;
  commercialOperations: Record<string, CommercialBusinessOperationState>;
  activeOutfitId: string;
  characterCustomisation: PersistedCharacterCustomisationState;
  storedPersonalItemIds: string[];
  economicDayNumber: number;
  lastEconomicSettlementDay: number;
  completedWorldMissionIds: string[];
  celesteRelationshipScore: number; // 0 .. 100
  underworldLoyaltyScore: number; // 0 .. 100
  communityStandingScore: number; // 0 .. 100
  cooperatedWithInspectorAdrian: boolean;
  purchasedItemIds: string[];
  activeMissionId: string;
  activeStepIndex: number;
  completedMissionIds: string[];
  missionHistory: MissionHistoryEntry[];
  preferredMissionTab: MissionModalSubTab;
  campaign: CampaignProgressState;
  law: LawAndReputationState;
  pendingEmergencyDispatch: 'police' | 'ambulance' | 'fire_engine' | null;
  multiplayer: {
    status: MultiplayerConnectionStatus;
    isSimulated: boolean;
    role: MultiplayerRole;
    sessionId: string | null;
    sessionName: string;
    localIdentity: PlayerPublicIdentity;
    remotePlayers: RemotePlayerSnapshot[];
    sharedVehicles: SharedVehicleNetworkState[];
    activeClaimedVehicleId: string | null;
    recentEvents: MultiplayerEventLogEntry[];
    diagnostics: NetworkDiagnosticsMetrics;
    config: MultiplayerSessionConfig;
    lastActionNotice: string | null;
  };
  unlockedBuildingIds: string[];
  missionBanner: string | null;
  activeDialogue: ActiveDialogue | null;
  activeConversationNpcId: string | null;
  activeMissionAccepted: boolean;
  inspectingShowroomBayId: string | null;
  pendingShowroomSpawn: {
    specId: string;
    x: number;
    z: number;
    heading: number;
    owned: boolean;
  } | null;

  // Environment, Seasons, Navigation, Exploration & Physics Debug
  timeOfDay: number;
  autoTimeCycle: boolean;
  timeProgressionPaused: boolean;
  season: SeasonState;
  weather: WeatherState;
  autoWeatherCycle: boolean;
  graphicsPreset: GraphicsPreset;
  cameraSensitivity: number;
  vehicleSteeringSensitivity: number;
  invertCameraY: boolean;
  audioMuted: boolean;
  showTouchControls: boolean;
  deviceDetectionMode: DeviceDetectionMode;
  hudScale: HudScale;
  reducedMotion: boolean;
  highContrastHud: boolean;
  showFpsCounter: boolean;
  minimapMode: MinimapMode;
  gpsDestination: Vector3Tuple | null;
  gpsRoute: GPSRouteResult | null;
  discoveredDistricts: string[];
  showPhysicsDebug: boolean;
  physicsTelemetry: PhysicsDebugTelemetry;
  worldDiagnostics: WorldDiagnosticsTelemetry;
  pendingTeleportTarget: { x: number; y?: number; z: number; withVehicle?: boolean } | null;
  megaNpcDeltas: MegaNPCPersistentDelta[];
  wildlifeDeltas: WildlifePersistentDelta[];

  // Actions
  setScreen: (screen: GameScreenState) => void;
  selectPlatform: (platform: PlatformMode, goToTitle?: boolean) => void;
  setActiveModal: (modal: ModalTab) => void;
  openMissionsModalAtTab: (tab: MissionModalSubTab) => void;
  startGame: () => void;
  togglePause: () => void;
  setAuthUser: (user: { uid: string; email: string | null; displayName: string | null } | null) => void;
  setActiveDialogue: (dialogue: ActiveDialogue | null) => void;
  setActiveConversationNpcId: (npcId: string | null) => void;
  converseWithNpcOption: (npcId: string, optionId: string) => void;
  boardTransitBusToStop: (stopId: string) => void;
  applyViceBayInteractionEffect: (params: {
    speaker: string;
    message: string;
    creditDelta?: number;
    healthRestore?: number;
  }) => void;
  updateTelemetry: (data: {
    playerPos: Vector3Tuple;
    playerHeading: number;
    celestePos: Vector3Tuple;
    vehiclePos: Vector3Tuple;
    vehicleHeading: number;
    inVehicle: boolean;
    vehicleTransitionActive?: boolean;
    speedKmh: number;
    currentDistrict: string;
    insideBuildingName: string | null;
    interactionPrompt: string | null;
    nearbyMissionTriggerId: string | null;
    nearbyShopName?: string | null;
    buildingAccessMessage: string | null;
    safetyAlertLevel: number;
    timeOfDay?: number;
    physicsTelemetry?: PhysicsDebugTelemetry;
    worldDiagnostics?: WorldDiagnosticsTelemetry;
  }) => void;
  purchaseShopItem: (itemId: string) => { success: boolean; message: string };
  depositToBank: (amount: number) => void;
  withdrawFromBank: (amount: number) => void;
  applyForJob: (jobId: string) => void;
  completeHonestJobShift: (jobId: string) => void;
  buyBusiness: (businessId: string) => void;
  collectBusinessDividends: () => void;
  buyProperty: (propertyId: string) => void;
  visitPropertyForViewing: (propertyId: string) => void;
  purchasePropertyPhase6: (propertyId: string) => { success: boolean; message: string };
  sellPropertyPhase6: (propertyId: string) => { success: boolean; message: string };
  setPreferredResidence: (propertyId: string) => void;
  enterOwnedResidence: (propertyId: string) => { success: boolean; message: string };
  sleepAtResidence: (hours?: number) => void;
  equipResidenceOutfit: (outfitId: string) => void;
  applyCharacterCustomisation: (
    charId: PlayableCharacterId,
    profile: CharacterCustomisationProfile
  ) => void;
  saveCustomOutfitPreset: (name: string, profile: CharacterCustomisationProfile) => void;
  resetCharacterCustomisation: (charId: PlayableCharacterId) => void;
  toggleStorePersonalItem: (itemId: string) => void;
  customizePropertyInterior: (
    propertyId: string,
    furnitureOptionId: string
  ) => { success: boolean; message: string };
  assignTenantToProperty: (
    propertyId: string,
    tenantNpcId: string
  ) => { success: boolean; message: string };
  terminateRentalAgreement: (propertyId: string) => void;
  signPlayerRentalAgreement: (propertyId: string) => { success: boolean; message: string };
  updateCommercialOperation: (
    id: string,
    patch: { assignedEmployees?: number; openingHoursMode?: BusinessOpeningHoursMode }
  ) => void;
  restockCommercialBusiness: (id: string) => { success: boolean; message: string };
  triggerDailyEconomicSettlement: () => void;
  buyOrSpawnCatalogVehicle: (catalogVehicleId: string) => void;
  adjustVehicleControls: (deltaAltitude: number, deltaAttachment: number) => void;
  consumeVehicleFuelAndCondition: (fuelDelta: number, conditionDelta: number) => void;
  applyActiveVehicleCollisionDamage: (impactSpeedMs: number, surfaceWearDelta?: number) => void;
  customizeActiveVehicle: (
    patch: Partial<VehicleCustomizationState>,
    costCredits: number,
    label: string
  ) => void;
  useIslandTransportService: (optionId: string) => void;
  repairAndRefuelVehicle: () => void;
  performVehicleMaintenanceService: (serviceId: MaintenanceServiceId, workshopId?: string) => void;
  setVehiclePaintFinish: (finishId: PaintFinishId, costCredits: number, label: string) => void;
  completeWorldMissionWithChoice: (missionId: string, choice?: MissionChoiceOption) => void;
  spendQualityTimeWithCeleste: (activityTitle: string) => void;
  startCampaignMission: (
    missionId: string,
    teleportToStart?: boolean
  ) => { success: boolean; message: string };
  skipCampaignIntroCinematic: () => void;
  advanceCampaignObjective: () => void;
  selectCampaignDialogueChoice: (choiceId: string) => void;
  failActiveCampaignMission: (reason: string) => void;
  retryActiveCampaignMission: () => void;
  abandonActiveCampaignMission: () => void;
  dismissCampaignCompletionOverlay: () => void;
  dismissChapterTransition: () => void;
  tickCampaignMissionTimer: (dtSeconds: number) => void;
  advanceMissionStep: () => void;
  acceptActiveWorldMission: (missionId?: string) => void;
  selectMission: (missionId: string) => void;
  selectVehicle: (vehicleId: string) => void;
  inspectShowroomBay: (bayId: string | null) => void;
  purchaseShowroomVehicle: (bayId: string) => { success: boolean; message: string };
  testDriveShowroomVehicle: (bayId: string) => void;
  clearPendingShowroomSpawn: () => void;
  toggleHeadlights: () => void;
  cycleCameraPerspective: () => void;
  setTimeOfDay: (hour: number) => void;
  setAutoTimeCycle: (auto: boolean) => void;
  setTimeProgressionPaused: (paused: boolean) => void;
  setSeason: (season: SeasonState) => void;
  setWeather: (weather: WeatherState) => void;
  setAutoWeatherCycle: (auto: boolean) => void;
  setGraphicsPreset: (preset: GraphicsPreset) => void;
  setCameraSensitivity: (sens: number) => void;
  setVehicleSteeringSensitivity: (sens: number) => void;
  setInvertCameraY: (invert: boolean) => void;
  toggleAudioMute: () => void;
  setShowTouchControls: (show: boolean) => void;
  setDeviceDetectionMode: (mode: DeviceDetectionMode) => void;
  syncAutoDevicePlatform: () => void;
  setHudScale: (scale: HudScale) => void;
  setReducedMotion: (reduced: boolean) => void;
  setHighContrastHud: (highContrast: boolean) => void;
  setShowFpsCounter: (show: boolean) => void;
  toggleMinimapMode: () => void;
  setGpsDestination: (dest: Vector3Tuple | null) => void;
  togglePhysicsDebug: () => void;
  fastTravelTo: (x: number, z: number, withVehicle?: boolean) => void;
  clearPendingTeleport: () => void;
  clearBanners: () => void;
  reportOrLogIncident: (params: {
    incidentType: IncidentCategory;
    title: string;
    departmentId: PoliceDepartmentId;
    locationName: string;
    coordinates?: { x: number; z: number };
    involvedCharacters?: string[];
    severity: IncidentSeverity;
    witnessName: string;
    witnessRole: string;
    witnessStatement: string;
    evidenceLabel: string;
    evidenceCategory: EvidenceItemRecord['category'];
    evidenceSummary: string;
    fineAmount: number;
    storyConsequenceSummary: string;
  }) => void;
  payOutstandingFine: (incidentId?: string) => { success: boolean; message: string };
  scheduleLegalAppointment: (courtId: string, purpose: string) => void;
  attendCourtHearing: (
    outcome: 'restitution_settlement' | 'civic_defense' | 'community_order'
  ) => { success: boolean; message: string };
  completeCommunityServiceShift: () => void;
  clearLocalAlertViaStationInteraction: () => void;
  speakWithPoliceOfficer: (officerId: string) => void;
  dispatchEmergencyResponse: (
    serviceType: 'police' | 'ambulance' | 'fire_engine',
    locationName?: string
  ) => void;
  clearPendingEmergencyDispatch: () => void;
  createMultiplayerSession: (sessionId: string, sessionName: string) => Promise<void>;
  joinMultiplayerSession: (sessionId: string) => Promise<void>;
  leaveMultiplayerSession: () => void;
  simulateMultiplayerDisconnect: () => void;
  reconnectMultiplayerSession: () => Promise<void>;
  updateMultiplayerIdentity: (patch: Partial<PlayerPublicIdentity>) => void;
  updateMultiplayerConfig: (patch: Partial<MultiplayerSessionConfig>) => void;
  claimSharedMultiplayerVehicle: (vehicleInstanceId: string) => void;
  releaseSharedMultiplayerVehicle: (vehicleInstanceId?: string) => void;
  claimSharedCoopReward: (rewardEventId: string, creditsDelta: number, label: string) => void;
  sendMultiplayerWorldInteraction: (locationName: string, actionLabel: string) => void;
  syncMultiplayerRuntimeSnapshot: (snap: CoordinatorSnapshotListenerPayload) => void;
  handleMultiplayerActionResult: (
    feedback: AuthoritativeActionFeedback & { actionType: 'vehicle:claim' | 'reward:claim' }
  ) => void;
  recordMegaNpcInteractionDelta: (delta: MegaNPCPersistentDelta) => void;
  recordWildlifeInteractionDelta: (delta: WildlifePersistentDelta) => void;
  setWantedTelemetry: (data: {
    wantedLevel: number;
    wantedStatus: 'clear' | 'pursuing' | 'searching' | 'evading' | 'busted';
    wantedEvadeProgress: number;
    wantedReason: string;
    activePursuitCruisers: number;
    wantedBustProgress: number;
    policeBlips: Array<{ id: string; x: number; z: number; heading: number; pursuing: boolean }>;
  }) => void;
  resolvePoliceBust: (fineAmount: number, reason: string, stars: number) => void;
  notifyPoliceEscaped: () => void;
  clearWantedState: () => void;
  saveGameToStorage: () => Promise<void>;
  loadGameFromStorage: () => Promise<boolean>;
}

const getSavedPlatform = (): PlatformMode | null => {
  if (typeof window === 'undefined') return null;
  const saved = localStorage.getItem('urbanverse_platform_v1');
  if (saved === 'mobile' || saved === 'pc') return saved;
  return null;
};

export function detectDeviceIsMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  const coarsePointer =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  const smallViewport = window.innerWidth <= 960;
  const touchLaptop = navigator.maxTouchPoints > 0 && window.innerWidth <= 1024;
  return Boolean(coarsePointer || smallViewport || touchLaptop);
}

const detectDefaultTouch = (): boolean => {
  const saved = getSavedPlatform();
  if (saved) return saved === 'mobile';
  return detectDeviceIsMobileViewport();
};

const detectDefaultGraphics = (): GraphicsPreset => {
  const saved = getSavedPlatform();
  if (saved === 'mobile') return 'Medium';
  if (typeof window === 'undefined') return 'High';
  return detectDeviceIsMobileViewport() ? 'Medium' : 'High';
};

export interface PersistedSettingsSnapshot {
  graphicsPreset: GraphicsPreset;
  cameraSensitivity: number;
  vehicleSteeringSensitivity: number;
  invertCameraY: boolean;
  audioMuted: boolean;
  autoWeatherCycle: boolean;
  autoTimeCycle?: boolean;
  timeProgressionPaused?: boolean;
  showTouchControls: boolean;
  deviceDetectionMode?: DeviceDetectionMode;
  hudScale?: HudScale;
  reducedMotion?: boolean;
  highContrastHud?: boolean;
  showFpsCounter?: boolean;
  minimapMode: MinimapMode;
}

const SETTINGS_STORAGE_KEY = 'urbanverse_settings_v1';

export function parseSettingsSnapshot(rawJson: string | null): Partial<PersistedSettingsSnapshot> | null {
  if (!rawJson || typeof rawJson !== 'string') return null;
  try {
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const result: Partial<PersistedSettingsSnapshot> = {};
    if (isValidGraphicsPreset(parsed.graphicsPreset)) {
      result.graphicsPreset = parsed.graphicsPreset;
    }
    if (typeof parsed.cameraSensitivity === 'number' && Number.isFinite(parsed.cameraSensitivity)) {
      result.cameraSensitivity = clampSensitivity(parsed.cameraSensitivity, 1.0, 0.5, 2.0);
    }
    if (
      typeof parsed.vehicleSteeringSensitivity === 'number' &&
      Number.isFinite(parsed.vehicleSteeringSensitivity)
    ) {
      result.vehicleSteeringSensitivity = clampSensitivity(
        parsed.vehicleSteeringSensitivity,
        1.0,
        0.5,
        1.8
      );
    }
    if (typeof parsed.invertCameraY === 'boolean') {
      result.invertCameraY = parsed.invertCameraY;
    }
    if (typeof parsed.audioMuted === 'boolean') {
      result.audioMuted = parsed.audioMuted;
    }
    if (typeof parsed.autoWeatherCycle === 'boolean') {
      result.autoWeatherCycle = parsed.autoWeatherCycle;
    }
    if (typeof parsed.autoTimeCycle === 'boolean') {
      result.autoTimeCycle = parsed.autoTimeCycle;
    }
    if (typeof parsed.timeProgressionPaused === 'boolean') {
      result.timeProgressionPaused = parsed.timeProgressionPaused;
    }
    if (typeof parsed.showTouchControls === 'boolean') {
      result.showTouchControls = parsed.showTouchControls;
    }
    if (
      parsed.deviceDetectionMode === 'auto' ||
      parsed.deviceDetectionMode === 'mobile' ||
      parsed.deviceDetectionMode === 'pc'
    ) {
      result.deviceDetectionMode = parsed.deviceDetectionMode;
    }
    if (
      parsed.hudScale === 'compact' ||
      parsed.hudScale === 'standard' ||
      parsed.hudScale === 'large'
    ) {
      result.hudScale = parsed.hudScale;
    }
    if (typeof parsed.reducedMotion === 'boolean') {
      result.reducedMotion = parsed.reducedMotion;
    }
    if (typeof parsed.highContrastHud === 'boolean') {
      result.highContrastHud = parsed.highContrastHud;
    }
    if (typeof parsed.showFpsCounter === 'boolean') {
      result.showFpsCounter = parsed.showFpsCounter;
    }
    if (parsed.minimapMode === 'north_up' || parsed.minimapMode === 'player_heading') {
      result.minimapMode = parsed.minimapMode;
    }
    return result;
  } catch {
    return null;
  }
}

function loadSavedSettingsSnapshot(): Partial<PersistedSettingsSnapshot> {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return {};
  try {
    return parseSettingsSnapshot(localStorage.getItem(SETTINGS_STORAGE_KEY)) ?? {};
  } catch {
    return {};
  }
}

function persistSettingsSnapshot(state: PersistedSettingsSnapshot) {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota / privacy errors
  }
}

function saveSettingsFromStoreState(state: GameStoreState) {
  persistSettingsSnapshot({
    graphicsPreset: state.graphicsPreset,
    cameraSensitivity: state.cameraSensitivity,
    vehicleSteeringSensitivity: state.vehicleSteeringSensitivity,
    invertCameraY: state.invertCameraY,
    audioMuted: state.audioMuted,
    autoWeatherCycle: state.autoWeatherCycle,
    autoTimeCycle: state.autoTimeCycle,
    timeProgressionPaused: state.timeProgressionPaused,
    showTouchControls: state.showTouchControls,
    deviceDetectionMode: state.deviceDetectionMode,
    hudScale: state.hudScale,
    reducedMotion: state.reducedMotion,
    highContrastHud: state.highContrastHud,
    showFpsCounter: state.showFpsCounter,
    minimapMode: state.minimapMode,
  });
}

const INITIAL_SAVED_SETTINGS = loadSavedSettingsSnapshot();

const INITIAL_UNLOCKED_BUILDINGS = VICE_BAY_BUILDINGS.filter((b) => b.initiallyUnlocked).map(
  (b) => b.id
);

const DEFAULT_STARTER_OWNED_VEHICLE_IDS = [
  'valkyrie_gt',
  'metrovale_sedan',
  'vice_yellow_taxi',
  'vice_city_bus',
  'pony_cargo_van',
  'maibatsu_delivery',
  'ironworks_hauler',
  'vice_interceptor',
];

const DEFAULT_STARTER_CATALOG_VEHICLES = [
  VEHICLE_CATALOG.find((v) => v.name === 'Pegassi Solari V12')?.id ?? VEHICLE_CATALOG[0].id,
  VEHICLE_CATALOG.find((v) => v.name === 'Aether Pelagic 210 Seaplane')?.id ?? VEHICLE_CATALOG[0].id,
  VEHICLE_CATALOG.find((v) => v.name === 'Corsair Stinger 380 Speedboat')?.id ?? VEHICLE_CATALOG[24].id,
  VEHICLE_CATALOG.find((v) => v.name === 'HVY Excavator')?.id ?? VEHICLE_CATALOG[93].id,
  VEHICLE_CATALOG.find((v) => v.name === 'Pegassi Bati 801RR Sportbike')?.id ?? VEHICLE_CATALOG[188].id,
];

export const useGameStore = create<GameStoreState>((set, get) => ({
  screen: 'startup',
  selectedPlatform: detectDefaultTouch() ? 'mobile' : 'pc',
  activeModal: 'none',
  activeCharacter: 'phoenix',
  characterTransitionBanner: null,

  authUserUid: null,
  authUserEmail: null,
  authDisplayName: 'Phoenix Carter (Guest Mode)',
  saveStatus: 'idle',
  saveRevision: 1,

  playerPos: { x: 0, y: 0, z: 14 },
  playerHeading: 0,
  celestePos: { x: 14, y: 0, z: 16 },
  vehiclePos: { x: 2, y: 0, z: 12 },
  vehicleHeading: 0,
  inVehicle: false,
  vehicleTransitionActive: false,
  speedKmh: 0,
  selectedVehicleId: GARAGE_VEHICLES[0].id,
  ownedVehicleIds: [...DEFAULT_STARTER_OWNED_VEHICLE_IDS],
  activeCatalogVehicleId: DEFAULT_STARTER_CATALOG_VEHICLES[0],
  ownedCatalogVehicleIds: DEFAULT_STARTER_CATALOG_VEHICLES,
  vehicleAltitudeMeters: 0,
  vehicleSubmergeDepthMeters: 0,
  vehicleAttachmentRatio: 0,
  vehicleFuelPercent: 98,
  vehicleConditionPercent: 100,
  activeVehicleDamage: createPristineDamageState(),
  activeVehicleExtendedCondition: createPristineExtendedCondition(true, 124),
  vehiclePaintFinishes: {},
  vehicleCustomizations: Object.fromEntries(
    GARAGE_VEHICLES.map((v) => [v.id, createDefaultCustomization(v)])
  ),
  persistentVehicleFleet: createInitialPersistentVehicleFleet(0, 14),
  headlightsOn: true,
  cameraPerspective: 'chase',
  currentDistrict: 'Ocean Drive Promenade',
  insideBuildingName: null,
  interactionPrompt: null,
  nearbyMissionTriggerId: null,
  nearbyShopName: null,
  buildingAccessMessage: null,
  safetyAlertLevel: 0,
  wantedLevel: 0,
  wantedStatus: 'clear',
  wantedEvadeProgress: 0,
  wantedReason: '',
  activePursuitCruisers: 0,
  wantedBustProgress: 0,
  wantedLastFine: 0,
  policeBlips: [],
  playerHealth: 100,

  credits: 45000,
  bankBalance: 12500,
  financialLedger: [
    {
      id: 'tx_init_account',
      timeLabel: '08:00 AM',
      category: 'Bank Transfer',
      description: 'Urbanverse National Bank — Starter Checking Account Opening',
      amount: 12500,
      liquidNetWorthAfter: 57500,
    },
  ],
  appliedJobIds: ['job_taxi_vice_bay', 'job_delivery_neon_bites'],
  activeJobId: 'job_taxi_vice_bay',
  reputation: 100,
  ownedBusinessIds: ['biz_neon_bites_franchise'],
  ownedPropertyIds: ['prop_sunridge_rented_room'],
  viewedPropertyIds: ['prop_sunridge_rented_room'],
  preferredResidenceId: 'prop_sunridge_rented_room',
  propertyPurchaseHistory: [],
  propertyInteriorCustomizations: {
    prop_sunridge_rented_room: createDefaultInteriorCustomization('prop_sunridge_rented_room'),
    prop_veridian_lofts_suite: createDefaultInteriorCustomization('prop_veridian_lofts_suite'),
  },
  rentalAgreements: {},
  commercialOperations: {
    biz_neon_bites_franchise:
      createDefaultCommercialOperation('biz_neon_bites_franchise') ?? {
        propertyOrBusinessId: 'biz_neon_bites_franchise',
        name: 'Neon Bites Street Food & Beverage Kiosk',
        assignedEmployees: 12,
        recommendedEmployees: 12,
        openingHoursMode: 'extended_18h',
        stockLevelPercent: 90,
        businessReputation: 85,
        baseDailyGrossRevenue: 1450,
        baseDailyOperatingCost: 520,
      },
  },
  activeOutfitId: RESIDENCE_WARDROBE_OUTFITS[0].id,
  characterCustomisation: loadCharacterCustomisationState(),
  storedPersonalItemIds: [RESIDENCE_STORAGE_ITEMS[0].id],
  economicDayNumber: 1,
  lastEconomicSettlementDay: 0,
  completedWorldMissionIds: ['mission_0001'],
  celesteRelationshipScore: 68,
  underworldLoyaltyScore: 22,
  communityStandingScore: 64,
  cooperatedWithInspectorAdrian: true,
  purchasedItemIds: [],
  activeMissionId: INITIAL_MISSIONS[0].id,
  activeStepIndex: 0,
  completedMissionIds: [],
  missionHistory: loadMissionHistory(),
  preferredMissionTab: 'chapters',
  campaign: createInitialCampaignState(),
  law: createInitialLawAndReputationState(),
  pendingEmergencyDispatch: null,
  multiplayer: {
    status: 'singleplayer',
    isSimulated: true,
    role: 'none',
    sessionId: null,
    sessionName: 'Vice Bay Public Lobby (Prototype)',
    localIdentity: globalMultiplayerCoordinator.getLocalIdentity(),
    remotePlayers: [],
    sharedVehicles: [],
    activeClaimedVehicleId: null,
    recentEvents: [],
    diagnostics: globalMultiplayerCoordinator.getCurrentSnapshot().diagnostics,
    config: { ...DEFAULT_MULTIPLAYER_CONFIG },
    lastActionNotice: null,
  },
  unlockedBuildingIds: INITIAL_UNLOCKED_BUILDINGS,
  missionBanner: null,
  activeDialogue: null,
  activeConversationNpcId: null,
  activeMissionAccepted: false,
  inspectingShowroomBayId: null,
  pendingShowroomSpawn: null,

  timeOfDay: 7.18,
  autoTimeCycle: INITIAL_SAVED_SETTINGS.autoTimeCycle ?? true,
  timeProgressionPaused: INITIAL_SAVED_SETTINGS.timeProgressionPaused ?? false,
  season: 'summer',
  weather: 'clear',
  autoWeatherCycle: INITIAL_SAVED_SETTINGS.autoWeatherCycle ?? true,
  graphicsPreset: INITIAL_SAVED_SETTINGS.graphicsPreset ?? detectDefaultGraphics(),
  cameraSensitivity: INITIAL_SAVED_SETTINGS.cameraSensitivity ?? 1.0,
  vehicleSteeringSensitivity: INITIAL_SAVED_SETTINGS.vehicleSteeringSensitivity ?? 1.0,
  invertCameraY: INITIAL_SAVED_SETTINGS.invertCameraY ?? false,
  audioMuted: INITIAL_SAVED_SETTINGS.audioMuted ?? false,
  showTouchControls: INITIAL_SAVED_SETTINGS.showTouchControls ?? detectDefaultTouch(),
  deviceDetectionMode: INITIAL_SAVED_SETTINGS.deviceDetectionMode ?? 'auto',
  hudScale: INITIAL_SAVED_SETTINGS.hudScale ?? 'standard',
  reducedMotion: INITIAL_SAVED_SETTINGS.reducedMotion ?? false,
  highContrastHud: INITIAL_SAVED_SETTINGS.highContrastHud ?? false,
  showFpsCounter: INITIAL_SAVED_SETTINGS.showFpsCounter ?? false,
  minimapMode: INITIAL_SAVED_SETTINGS.minimapMode ?? 'north_up',
  gpsDestination: null,
  gpsRoute: null,
  discoveredDistricts: ['Ocean Drive Promenade', 'Apex Luxury District', 'Vice Bay Central'],
  showPhysicsDebug: false,
  physicsTelemetry: {
    activeBodyCount: 10,
    collisionCount: 0,
    fixedTimestepMs: 16.67,
    stepExecutionMs: 0.25,
    interpolationAlpha: 0,
    surfaceType: 'asphalt',
    surfaceGrip: 1.0,
    rollingResistance: 0.015,
    groundContact: true,
    isSwimming: false,
    buoyancyForceN: 0,
    slopeAngleDeg: 0,
    linearVelocity: { x: 0, y: 0, z: 0 },
    suspensionCompression: 0,
    suspensionPitchDeg: 0,
    suspensionRollDeg: 0,
    wheelContact: [true, true, true, true],
  },
  worldDiagnostics: {
    targetLandAreaKm2: ISLAND_GEOGRAPHY_AUDIT.targetLandAreaKm2,
    actualLandAreaKm2: ISLAND_GEOGRAPHY_AUDIT.actualLandAreaKm2,
    actualLandAreaM2: ISLAND_GEOGRAPHY_AUDIT.actualLandAreaM2,
    boundingWidthMeters: ISLAND_GEOGRAPHY_AUDIT.boundingWidthMeters,
    boundingDepthMeters: ISLAND_GEOGRAPHY_AUDIT.boundingDepthMeters,
    playerChunkX: 0,
    playerChunkZ: 0,
    loadedChunksCount: 0,
    lod0Count: 0,
    lod1Count: 0,
    lod2Count: 0,
    playerElevationM: 0,
    playerBiome: 'urban',
    fps: 60,
    drawCalls: 0,
    renderedObjects: 0,
    memoryUsedMb: null,
    roadSegmentsCount: ISLAND_HIGHWAY_SEGMENTS.length,
    connectedRegionsCount: ISLAND_SETTLEMENTS.length,
    totalRegionsCount: ISLAND_SETTLEMENTS.length,
    streamingStatus: 'Active (512m LOD Chunks)',
  },
  pendingTeleportTarget: null,
  megaNpcDeltas: [],
  wildlifeDeltas: [],

  setScreen: (screen) => {
    if (typeof document !== 'undefined') {
      document.body.dataset.state =
        screen === 'loading'
          ? 'playing'
          : screen === 'startup' || screen === 'platform_select'
          ? 'title'
          : screen;
    }
    set({ screen });
  },

  selectPlatform: (platform, goToTitle = true) => {
    try {
      localStorage.setItem('urbanverse_platform_v1', platform);
    } catch {
      // ignore storage errors
    }
    const isMobile = platform === 'mobile';
    set((state) => {
      const nextPreset = isMobile ? 'Medium' : 'High';
      const updated = {
        ...state,
        selectedPlatform: platform,
        deviceDetectionMode: platform as DeviceDetectionMode,
        showTouchControls: isMobile,
        graphicsPreset: nextPreset as GraphicsPreset,
        screen: goToTitle ? ('title' as GameScreenState) : state.screen,
      };
      saveSettingsFromStoreState(updated);
      return {
        selectedPlatform: platform,
        deviceDetectionMode: platform,
        showTouchControls: isMobile,
        graphicsPreset: nextPreset,
        screen: goToTitle ? 'title' : state.screen,
      };
    });
    if (goToTitle && typeof document !== 'undefined') {
      document.body.dataset.state = 'title';
    }
  },

  setActiveModal: (activeModal) => set({ activeModal }),

  openMissionsModalAtTab: (preferredMissionTab) =>
    set({ activeModal: 'missions', preferredMissionTab }),

  startGame: () => {
    if (typeof document !== 'undefined') {
      document.body.dataset.state = 'playing';
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    }
    const isMobileNow =
      get().deviceDetectionMode === 'auto'
        ? detectDeviceIsMobileViewport()
        : get().deviceDetectionMode === 'mobile';
    set({
      screen: 'playing',
      activeModal: 'none',
      activeCharacter: 'phoenix',
      activeDialogue: null,
      activeConversationNpcId: null,
      inspectingShowroomBayId: null,
      selectedPlatform: isMobileNow ? 'mobile' : 'pc',
      showTouchControls: isMobileNow,
    });
  },

  togglePause: () => {
    const { screen, activeModal } = get();
    if (screen === 'playing') {
      if (typeof document !== 'undefined') {
        document.body.dataset.state = 'paused';
        document.exitPointerLock?.();
      }
      set({ screen: 'paused', activeModal: 'none', inspectingShowroomBayId: null });
    } else if (screen === 'paused') {
      if (activeModal !== 'none') {
        set({ activeModal: 'none' });
        return;
      }
      if (typeof document !== 'undefined') {
        document.body.dataset.state = 'playing';
      }
      set({ screen: 'playing', activeModal: 'none' });
    }
  },

  setAuthUser: (user) => {
    if (!user) {
      set({
        authUserUid: null,
        authUserEmail: null,
        authDisplayName: 'Phoenix Carter (Guest Mode)',
      });
    } else {
      set({
        authUserUid: user.uid,
        authUserEmail: user.email,
        authDisplayName: migrateLegacyDisplayName(user.displayName || user.email || 'Phoenix Carter'),
      });
    }
  },

  applyViceBayInteractionEffect: ({ speaker, message, creditDelta = 0, healthRestore }) => {
    set((state) => {
      const nextCredits = Math.max(0, state.credits + creditDelta);
      const nextHealth =
        typeof healthRestore === 'number'
          ? Math.max(state.playerHealth, Math.min(100, healthRestore))
          : state.playerHealth;
      const nextLedger =
        creditDelta !== 0
          ? [
              createLedgerEntry(
                creditDelta > 0 ? 'Bank Transfer' : 'Shop Purchase',
                `${speaker}: ${message}`,
                creditDelta,
                nextCredits + state.bankBalance,
                state.timeOfDay
              ),
              ...state.financialLedger,
            ].slice(0, 40)
          : state.financialLedger;
      return {
        credits: nextCredits,
        playerHealth: nextHealth,
        financialLedger: nextLedger,
        missionBanner: message,
        activeDialogue: { speaker, line: message },
      };
    });
  },

  setActiveDialogue: (activeDialogue) => set({ activeDialogue }),

  setActiveConversationNpcId: (activeConversationNpcId) => set({ activeConversationNpcId }),

  recordMegaNpcInteractionDelta: (delta) =>
    set((state) => {
      const filtered = state.megaNpcDeltas.filter((d) => d.npcIndex !== delta.npcIndex);
      return {
        megaNpcDeltas: [delta, ...filtered].slice(0, 400),
      };
    }),

  recordWildlifeInteractionDelta: (delta) =>
    set((state) => {
      const filtered = state.wildlifeDeltas.filter((d) => d.animalIndex !== delta.animalIndex);
      return {
        wildlifeDeltas: [delta, ...filtered].slice(0, 400),
      };
    }),

  converseWithNpcOption: (npcId, optionId) => {
    const profile =
      VICE_BAY_CITIZENS.find((c) => c.id === npcId) ??
      VICE_BAY_DISTRICT_CITIZENS.find((c) => c.id === npcId) ??
      REAL_ESTATE_ECONOMY_NPCS.find((c) => c.id === npcId);
    if (!profile) return;
    const options = getNPCConversationOptions(profile);
    const chosen = options.find((o) => o.id === optionId) ?? options[0];
    set((state) => {
      const creditDelta = chosen.creditDelta ?? 0;
      const repDelta = chosen.relationshipDelta ?? 4;
      const nextCredits = Math.max(0, state.credits + creditDelta);
      const nextRep = state.reputation + repDelta;
      const nextHealth =
        typeof chosen.healthRestore === 'number'
          ? Math.min(100, state.playerHealth + chosen.healthRestore)
          : state.playerHealth;
      const nextLedger =
        creditDelta !== 0
          ? [
              createLedgerEntry(
                creditDelta > 0 ? 'Salary' : 'Shop Purchase',
                `${profile.name} (${profile.occupation}) — ${chosen.label}`,
                creditDelta,
                nextCredits + state.bankBalance,
                state.timeOfDay
              ),
              ...state.financialLedger,
            ].slice(0, 40)
          : state.financialLedger;
      return {
        activeConversationNpcId: profile.id,
        credits: nextCredits,
        playerHealth: nextHealth,
        reputation: nextRep,
        communityStandingScore: Math.min(100, state.communityStandingScore + 1),
        financialLedger: nextLedger,
        activeDialogue: {
          speaker: `${profile.name} (${profile.occupation}, Age ${profile.age ?? 30})`,
          line: chosen.responseLine,
        },
        missionBanner:
          creditDelta > 0
            ? `CIVIC COLLABORATION WITH ${profile.name.toUpperCase()}: +$${creditDelta} & +${repDelta} REP`
            : `SPOKE WITH ${profile.name.toUpperCase()} — ${chosen.label.toUpperCase()} (+${repDelta} REP)`,
      };
    });
  },

  boardTransitBusToStop: (stopId) => {
    const stop = VICE_BAY_BUS_STOPS.find((s) => s.id === stopId);
    if (!stop) return;
    const state = get();
    const fare = 5;
    const nextCredits = Math.max(0, state.credits - fare);
    const schedule = getBusScheduleInfo(stop.id, state.timeOfDay);
    const entry = createLedgerEntry(
      'Shop Purchase',
      `Vice Bay Coastal Transit Route 101 Fare → ${stop.name}`,
      -fare,
      nextCredits + state.bankBalance,
      state.timeOfDay
    );
    set({
      credits: nextCredits,
      financialLedger: [entry, ...state.financialLedger].slice(0, 40),
      pendingTeleportTarget: { x: stop.pos.x, z: stop.pos.z, withVehicle: false },
      activeModal: 'none',
      screen: 'playing',
      activeDialogue: {
        speaker: 'Vice Bay Coastal Transit (Route 101)',
        line: `Arrived at ${stop.name} (${stop.district}). Headway: every ${schedule?.headwayMinutes ?? 6} min (${schedule?.operatingHoursLabel ?? '05:00 AM – 01:00 AM'}). Transit fare -$${fare}.`,
      },
      missionBanner: `ROUTE 101 COASTAL TRANSIT ARRIVAL: ${stop.name.toUpperCase()} (-$${fare} FARE)`,
    });
  },

  updateTelemetry: (data) =>
    set((state) => {
      const targetDest = state.gpsDestination;
      let nextRoute = state.gpsRoute;
      const desiredMode = data.inVehicle ? 'driving' : 'walking';
      if (targetDest) {
        const lastOrigin = state.gpsRoute?.waypoints?.[0];
        const movedFromRoute = lastOrigin
          ? Math.hypot(data.playerPos.x - lastOrigin.x, data.playerPos.z - lastOrigin.z)
          : Infinity;
        if (!state.gpsRoute || state.gpsRoute.mode !== desiredMode || movedFromRoute > 8) {
          nextRoute = globalGPSManager.calculateRoute(data.playerPos, targetDest, desiredMode);
        }
      } else if (state.activeMissionAccepted) {
        const mission =
          INITIAL_MISSIONS.find((m) => m.id === state.activeMissionId) || INITIAL_MISSIONS[0];
        const step = mission.steps[state.activeStepIndex] || mission.steps[0];
        const lastOrigin = state.gpsRoute?.waypoints?.[0];
        const movedFromRoute = lastOrigin
          ? Math.hypot(data.playerPos.x - lastOrigin.x, data.playerPos.z - lastOrigin.z)
          : Infinity;
        if (!state.gpsRoute || state.gpsRoute.mode !== desiredMode || movedFromRoute > 10) {
          nextRoute = globalGPSManager.calculateRoute(data.playerPos, step.targetPos, desiredMode);
        }
      } else if (state.gpsRoute !== null) {
        nextRoute = null;
      }

      const discovery = globalGPSManager.checkExplorationDiscovery(
        data.playerPos.x,
        data.playerPos.z,
        state.discoveredDistricts
      );
      if (discovery.newlyDiscovered) {
        try {
          localStorage.setItem(
            'urbanverse_discovered_v1',
            JSON.stringify(discovery.updatedDistricts)
          );
        } catch {
          // ignore
        }
      }

      const activeFleetEntry = state.persistentVehicleFleet.find(
        (r) => r.specId === state.selectedVehicleId
      );
      const vehMoved =
        !activeFleetEntry ||
        Math.hypot(data.vehiclePos.x - activeFleetEntry.x, data.vehiclePos.z - activeFleetEntry.z) > 0.25 ||
        activeFleetEntry.occupiedByPlayer !== data.inVehicle;

      const syncedFleet = vehMoved
        ? updatePersistentFleetTiers(
            syncVehicleStateInPersistentFleet(
              state.persistentVehicleFleet,
              state.selectedVehicleId,
              {
                x: data.vehiclePos.x,
                y: data.vehiclePos.y,
                z: data.vehiclePos.z,
                heading: data.vehicleHeading,
                speed: data.speedKmh / 3.6,
                fuelPercent: state.vehicleFuelPercent,
                occupiedByPlayer: data.inVehicle,
                damage: state.activeVehicleDamage,
                customization:
                  state.vehicleCustomizations[state.selectedVehicleId] ??
                  createDefaultCustomization(
                    GARAGE_VEHICLES.find((v) => v.id === state.selectedVehicleId) ??
                      GARAGE_VEHICLES[0]
                  ),
              },
              data.playerPos.x,
              data.playerPos.z
            ),
            data.playerPos.x,
            data.playerPos.z
          )
        : state.persistentVehicleFleet;

      return {
        playerPos: data.playerPos,
        playerHeading: data.playerHeading,
        celestePos: data.celestePos,
        vehiclePos: data.vehiclePos,
        vehicleHeading: data.vehicleHeading,
        inVehicle: data.inVehicle,
        vehicleTransitionActive: data.vehicleTransitionActive ?? false,
        speedKmh: data.speedKmh,
        persistentVehicleFleet: syncedFleet,
        currentDistrict: data.currentDistrict,
        insideBuildingName: data.insideBuildingName,
        interactionPrompt: data.interactionPrompt,
        nearbyMissionTriggerId: data.nearbyMissionTriggerId,
        nearbyShopName: data.nearbyShopName ?? null,
        buildingAccessMessage: data.buildingAccessMessage,
        safetyAlertLevel: data.safetyAlertLevel,
        timeOfDay: data.timeOfDay !== undefined ? data.timeOfDay : state.timeOfDay,
        gpsRoute: nextRoute,
        discoveredDistricts: discovery.updatedDistricts,
        missionBanner: discovery.newlyDiscovered
          ? `DISCOVERED REGION: ${discovery.newlyDiscovered.toUpperCase()}`
          : state.missionBanner,
        physicsTelemetry: data.physicsTelemetry || state.physicsTelemetry,
        worldDiagnostics: data.worldDiagnostics || state.worldDiagnostics,
      };
    }),

  purchaseShopItem: (itemId) => {
    const state = get();
    const item = SHOP_CATALOG.find((s) => s.id === itemId);
    if (!item) {
      return { success: false, message: 'Item not found in shop catalog.' };
    }
    const isRepeatableServiceOrConsumable =
      item.category === 'Supermarket & Groceries' ||
      item.category === 'Café & Boosts' ||
      item.category === 'Hotel & Hospitality' ||
      item.category === 'Entertainment & Venues';

    if (!isRepeatableServiceOrConsumable && state.purchasedItemIds.includes(itemId)) {
      return { success: false, message: `${item.name} is already in your inventory.` };
    }
    if (state.credits < item.price) {
      return {
        success: false,
        message: `Insufficient funds: Need $${item.price.toLocaleString()} (Available: $${state.credits.toLocaleString()}).`,
      };
    }

    const updatedItems = state.purchasedItemIds.includes(itemId)
      ? state.purchasedItemIds
      : [...state.purchasedItemIds, itemId];
    try {
      localStorage.setItem('urbanverse_inventory_v1', JSON.stringify(updatedItems));
    } catch {
      // ignore storage errors
    }

    const nextCredits = state.credits - item.price;
    const nextHealth =
      typeof item.healthRestore === 'number'
        ? Math.min(100, state.playerHealth + item.healthRestore)
        : state.playerHealth;
    const repGain = item.reputationBonus ?? 25;
    const entry = createLedgerEntry(
      'Shop Purchase',
      `${item.shopName} — ${item.name} (${item.category})`,
      -item.price,
      nextCredits + state.bankBalance,
      state.timeOfDay
    );

    set({
      credits: nextCredits,
      playerHealth: nextHealth,
      reputation: state.reputation + repGain,
      purchasedItemIds: updatedItems,
      financialLedger: [entry, ...state.financialLedger].slice(0, 40),
      missionBanner: `PURCHASED: ${item.name.toUpperCase()} (${item.effectSummary})`,
    });

    return {
      success: true,
      message: `Purchased ${item.name}! Effect active: ${item.effectSummary}.`,
    };
  },

  depositToBank: (amount) => {
    const s = get();
    const valid = Math.max(0, Math.min(s.credits, Math.floor(amount)));
    if (valid <= 0) return;
    const entry = createLedgerEntry(
      'Bank Transfer',
      `Deposited $${valid.toLocaleString()} cash into Urbanverse National Bank`,
      valid,
      s.credits + s.bankBalance,
      s.timeOfDay
    );
    set({
      credits: s.credits - valid,
      bankBalance: s.bankBalance + valid,
      financialLedger: [entry, ...s.financialLedger].slice(0, 30),
      missionBanner: `BANK DEPOSIT: $${valid.toLocaleString()} TRANSFERRED TO URBANVERSE NATIONAL BANK`,
    });
  },

  withdrawFromBank: (amount) => {
    const s = get();
    const valid = Math.max(0, Math.min(s.bankBalance, Math.floor(amount)));
    if (valid <= 0) return;
    const entry = createLedgerEntry(
      'Bank Transfer',
      `Withdrew $${valid.toLocaleString()} from Urbanverse National Bank to wallet`,
      -valid,
      s.credits + s.bankBalance,
      s.timeOfDay
    );
    set({
      credits: s.credits + valid,
      bankBalance: s.bankBalance - valid,
      financialLedger: [entry, ...s.financialLedger].slice(0, 30),
      missionBanner: `BANK WITHDRAWAL: $${valid.toLocaleString()} TRANSFERRED TO WALLET CASH`,
    });
  },

  applyForJob: (jobId) => {
    const s = get();
    const job = HONEST_JOBS_CATALOG.find((j) => j.id === jobId);
    if (!job) return;
    const updatedApplied = s.appliedJobIds.includes(jobId)
      ? s.appliedJobIds
      : [...s.appliedJobIds, jobId];
    set({
      appliedJobIds: updatedApplied,
      activeJobId: jobId,
      missionBanner: `EMPLOYMENT CONTRACT SIGNED: ${job.title.toUpperCase()} (${job.employerName.toUpperCase()})`,
    });
  },

  completeHonestJobShift: (jobId) => {
    const s = get();
    const job = HONEST_JOBS_CATALOG.find((j) => j.id === jobId);
    if (!job) return;
    const nextCredits = s.credits + job.payPerShift;
    const entry = createLedgerEntry(
      'Salary',
      `${job.employerName} — ${job.title} shift payout`,
      job.payPerShift,
      nextCredits + s.bankBalance,
      s.timeOfDay
    );
    set({
      credits: nextCredits,
      activeJobId: jobId,
      appliedJobIds: s.appliedJobIds.includes(jobId)
        ? s.appliedJobIds
        : [...s.appliedJobIds, jobId],
      financialLedger: [entry, ...s.financialLedger].slice(0, 30),
      reputation: s.reputation + job.respectGain,
      communityStandingScore: Math.min(100, s.communityStandingScore + 2),
      celesteRelationshipScore: Math.min(100, s.celesteRelationshipScore + 1),
      missionBanner: `HONEST WORK COMPLETED: ${job.title.toUpperCase()} (+$${job.payPerShift.toLocaleString()} CASH)`,
    });
  },

  buyBusiness: (businessId) => {
    const s = get();
    const biz = LEGITIMATE_BUSINESS_CATALOG.find((b) => b.id === businessId);
    if (!biz || s.ownedBusinessIds.includes(businessId)) return;
    const totalAvailable = s.credits + s.bankBalance;
    if (totalAvailable < biz.purchasePrice) {
      set({
        missionBanner: `INSUFFICIENT FUNDS FOR ${biz.name.toUpperCase()} (NEED $${biz.purchasePrice.toLocaleString()})`,
      });
      return;
    }
    let nextCredits = s.credits;
    let nextBank = s.bankBalance;
    if (nextCredits >= biz.purchasePrice) {
      nextCredits -= biz.purchasePrice;
    } else {
      const rem = biz.purchasePrice - nextCredits;
      nextCredits = 0;
      nextBank -= rem;
    }
    const entry = createLedgerEntry(
      'Business Acquisition',
      `Acquired ${biz.name} (${biz.employeeCount} staff)`,
      -biz.purchasePrice,
      nextCredits + nextBank,
      s.timeOfDay
    );
    const defaultOp = createDefaultCommercialOperation(businessId);
    set({
      credits: nextCredits,
      bankBalance: nextBank,
      financialLedger: [entry, ...s.financialLedger].slice(0, 40),
      ownedBusinessIds: [...s.ownedBusinessIds, businessId],
      commercialOperations: defaultOp
        ? { ...s.commercialOperations, [businessId]: defaultOp }
        : s.commercialOperations,
      reputation: s.reputation + 80,
      communityStandingScore: Math.min(100, s.communityStandingScore + 5),
      missionBanner: `ACQUIRED ENTERPRISE: ${biz.name.toUpperCase()} (+$${(biz.dailyGrossRevenue - biz.dailyOperatingCost).toLocaleString()}/DAY NET)`,
    });
  },

  collectBusinessDividends: () => {
    const s = get();
    const summary = calculateDailyNetBusinessIncome(s.ownedBusinessIds);
    if (summary.dailyNet <= 0) return;
    const nextBank = s.bankBalance + summary.dailyNet;
    const entry = createLedgerEntry(
      'Business Dividend',
      `Net commercial dividends (${s.ownedBusinessIds.length} enterprises, ${summary.totalEmployees} staff)`,
      summary.dailyNet,
      s.credits + nextBank,
      s.timeOfDay
    );
    set({
      bankBalance: nextBank,
      financialLedger: [entry, ...s.financialLedger].slice(0, 40),
      missionBanner: `COMMERCIAL DIVIDENDS DEPOSITED: +$${summary.dailyNet.toLocaleString()} FROM ${s.ownedBusinessIds.length} ENTERPRISES`,
    });
  },

  buyProperty: (propertyId) => {
    get().purchasePropertyPhase6(propertyId);
  },

  visitPropertyForViewing: (propertyId) => {
    const s = get();
    const prop = PHASE6_PROPERTY_DATABASE.find((p) => p.id === propertyId);
    if (!prop) return;
    const nextViewed = s.viewedPropertyIds.includes(propertyId)
      ? s.viewedPropertyIds
      : [...s.viewedPropertyIds, propertyId];
    set({
      viewedPropertyIds: nextViewed,
      pendingTeleportTarget: {
        x: prop.forSaleSignPos.x,
        y: prop.forSaleSignPos.y,
        z: prop.forSaleSignPos.z,
        withVehicle: false,
      },
      gpsDestination: {
        x: prop.forSaleSignPos.x,
        y: prop.forSaleSignPos.y,
        z: prop.forSaleSignPos.z,
      },
      activeModal: 'none',
      screen: 'playing',
      activeDialogue: {
        speaker: 'Victoria Sterling (Senior Real-Estate Agent)',
        line: `Welcome to ${prop.name} (${prop.category}) in ${prop.locationLabel}. Purchase Price: $${prop.purchasePrice.toLocaleString()} · Daily Base Rent: $${prop.dailyBaseRent}/day · Maintenance: $${prop.dailyMaintenanceCost}/day · Facilities: ${prop.facilities.join(', ')}. ${prop.interiorAccess.accessNotes}`,
      },
      missionBanner: `PROPERTY VIEWING: ${prop.name.toUpperCase()} ($${prop.purchasePrice.toLocaleString()})`,
    });
  },

  purchasePropertyPhase6: (propertyId) => {
    const s = get();
    const prop =
      PHASE6_PROPERTY_DATABASE.find((p) => p.id === propertyId) ??
      (REAL_ESTATE_PROPERTIES.find((p) => p.id === propertyId)
        ? {
            id: propertyId,
            name: REAL_ESTATE_PROPERTIES.find((p) => p.id === propertyId)!.name,
            category: 'Apartment' as const,
            purchasePrice: REAL_ESTATE_PROPERTIES.find((p) => p.id === propertyId)!.purchasePrice,
            garageSlots: REAL_ESTATE_PROPERTIES.find((p) => p.id === propertyId)!.garageSlots,
            isResidential: true,
            isCommercial: false,
            buildingId: 'bldg_veridian_residences',
          }
        : null);

    if (!prop) {
      return { success: false, message: 'Invalid property ID — not found in Island Land Registry.' };
    }
    if (s.ownedPropertyIds.includes(propertyId)) {
      set({
        missionBanner: `OWNERSHIP RESTRICTION: ${prop.name.toUpperCase()} IS ALREADY OWNED`,
      });
      return {
        success: false,
        message: `Duplicate purchase prevented: You already own ${prop.name}.`,
      };
    }
    if (prop.purchasePrice <= 0) {
      return { success: false, message: 'Invalid transaction amount.' };
    }

    const totalAvailable = s.credits + s.bankBalance;
    if (totalAvailable < prop.purchasePrice) {
      set({
        missionBanner: `INSUFFICIENT FUNDS FOR ${prop.name.toUpperCase()} (NEED $${prop.purchasePrice.toLocaleString()})`,
      });
      return {
        success: false,
        message: `Insufficient liquid net worth: Need $${prop.purchasePrice.toLocaleString()} (Available: $${totalAvailable.toLocaleString()}).`,
      };
    }

    let nextCredits = s.credits;
    let nextBank = s.bankBalance;
    if (nextCredits >= prop.purchasePrice) {
      nextCredits -= prop.purchasePrice;
    } else {
      const rem = prop.purchasePrice - nextCredits;
      nextCredits = 0;
      nextBank -= rem;
    }

    const entry = createLedgerEntry(
      'Real Estate',
      `Purchased ${prop.name} (${prop.category} · ${prop.garageSlots}-slot garage)`,
      -prop.purchasePrice,
      nextCredits + nextBank,
      s.timeOfDay
    );

    const txRecord: PropertyTransactionRecord = {
      id: `ptx_${Date.now()}_${propertyId}`,
      propertyId: prop.id,
      propertyName: prop.name,
      category: prop.category,
      action: 'purchase',
      amount: -prop.purchasePrice,
      timeLabel: entry.timeLabel,
      netWorthAfter: nextCredits + nextBank,
    };

    const nextInterior = s.propertyInteriorCustomizations[propertyId]
      ? s.propertyInteriorCustomizations
      : {
          ...s.propertyInteriorCustomizations,
          [propertyId]: createDefaultInteriorCustomization(propertyId),
        };

    const defaultCommercialOp = prop.isCommercial
      ? createDefaultCommercialOperation(propertyId)
      : null;
    const nextCommercial = defaultCommercialOp
      ? { ...s.commercialOperations, [propertyId]: defaultCommercialOp }
      : s.commercialOperations;

    const nextUnlockedBuildings = s.unlockedBuildingIds.includes(prop.buildingId)
      ? s.unlockedBuildingIds
      : [...s.unlockedBuildingIds, prop.buildingId];

    // If the player was previously renting this property as a tenant, clear the tenant lease on purchase
    const nextRentals = { ...s.rentalAgreements };
    if (nextRentals[propertyId]?.role === 'player_is_tenant') {
      delete nextRentals[propertyId];
    }

    set({
      credits: nextCredits,
      bankBalance: nextBank,
      financialLedger: [entry, ...s.financialLedger].slice(0, 40),
      ownedPropertyIds: [...s.ownedPropertyIds, propertyId],
      viewedPropertyIds: s.viewedPropertyIds.includes(propertyId)
        ? s.viewedPropertyIds
        : [...s.viewedPropertyIds, propertyId],
      preferredResidenceId: prop.isResidential ? propertyId : s.preferredResidenceId,
      propertyPurchaseHistory: [txRecord, ...s.propertyPurchaseHistory].slice(0, 40),
      propertyInteriorCustomizations: nextInterior,
      rentalAgreements: nextRentals,
      commercialOperations: nextCommercial,
      unlockedBuildingIds: nextUnlockedBuildings,
      reputation: s.reputation + 100,
      celesteRelationshipScore: Math.min(100, s.celesteRelationshipScore + 4),
      missionBanner: `REAL ESTATE ACQUIRED: ${prop.name.toUpperCase()} (${prop.category.toUpperCase()})`,
    });

    return {
      success: true,
      message: `Ownership transferred for ${prop.name} (-$${prop.purchasePrice.toLocaleString()}).`,
    };
  },

  sellPropertyPhase6: (propertyId) => {
    const s = get();
    const prop = PHASE6_PROPERTY_DATABASE.find((p) => p.id === propertyId);
    if (!prop) {
      return { success: false, message: 'Property not found in Island Land Registry.' };
    }
    if (!s.ownedPropertyIds.includes(propertyId)) {
      return {
        success: false,
        message: `Ownership restriction: You do not own ${prop.name} and cannot sell it.`,
      };
    }

    const resaleProceeds = calculatePropertyResaleValue(
      prop,
      s.propertyInteriorCustomizations[propertyId]
    );
    const nextBank = s.bankBalance + resaleProceeds;
    const nextOwned = s.ownedPropertyIds.filter((id) => id !== propertyId);

    const entry = createLedgerEntry(
      'Real Estate',
      `Sold ${prop.name} (${prop.category}) — Deed Transfer & Furniture Equity`,
      resaleProceeds,
      s.credits + nextBank,
      s.timeOfDay
    );

    const txRecord: PropertyTransactionRecord = {
      id: `ptx_sale_${Date.now()}_${propertyId}`,
      propertyId: prop.id,
      propertyName: prop.name,
      category: prop.category,
      action: 'sale',
      amount: resaleProceeds,
      timeLabel: entry.timeLabel,
      netWorthAfter: s.credits + nextBank,
    };

    const nextRentals = { ...s.rentalAgreements };
    delete nextRentals[propertyId];

    const fallbackPreferred =
      s.preferredResidenceId === propertyId
        ? nextOwned.find((id) =>
            PHASE6_PROPERTY_DATABASE.some((p) => p.id === id && p.isResidential)
          ) ?? 'prop_sunridge_rented_room'
        : s.preferredResidenceId;

    set({
      bankBalance: nextBank,
      ownedPropertyIds: nextOwned,
      preferredResidenceId: fallbackPreferred,
      rentalAgreements: nextRentals,
      financialLedger: [entry, ...s.financialLedger].slice(0, 40),
      propertyPurchaseHistory: [txRecord, ...s.propertyPurchaseHistory].slice(0, 40),
      missionBanner: `PROPERTY SOLD: ${prop.name.toUpperCase()} (+$${resaleProceeds.toLocaleString()} DEPOSITED TO BANK)`,
    });

    return {
      success: true,
      message: `Sold ${prop.name} for $${resaleProceeds.toLocaleString()} (deposited to Urbanverse National Bank).`,
    };
  },

  setPreferredResidence: (propertyId) => {
    const s = get();
    const prop = PHASE6_PROPERTY_DATABASE.find((p) => p.id === propertyId);
    if (!prop) return;
    const hasAccess =
      s.ownedPropertyIds.includes(propertyId) ||
      (s.rentalAgreements[propertyId]?.active &&
        s.rentalAgreements[propertyId]?.role === 'player_is_tenant');
    if (!hasAccess) {
      set({
        missionBanner: `MUST OWN OR LEASE ${prop.name.toUpperCase()} TO SET AS PREFERRED RESIDENCE`,
      });
      return;
    }
    set({
      preferredResidenceId: propertyId,
      missionBanner: `PREFERRED RESIDENCE SAVED: ${prop.name.toUpperCase()}`,
    });
  },

  enterOwnedResidence: (propertyId) => {
    const s = get();
    const prop = PHASE6_PROPERTY_DATABASE.find((p) => p.id === propertyId);
    if (!prop) {
      return { success: false, message: 'Property not found.' };
    }
    const isOwned = s.ownedPropertyIds.includes(propertyId);
    const isRentedByPlayer =
      s.rentalAgreements[propertyId]?.active &&
      s.rentalAgreements[propertyId]?.role === 'player_is_tenant';
    if (!isOwned && !isRentedByPlayer) {
      set({
        missionBanner: `ACCESS RESTRICTED: PURCHASE OR RENT ${prop.name.toUpperCase()} TO ENTER RESIDENCE`,
      });
      return {
        success: false,
        message: `Access restricted: You must own or rent ${prop.name} to enter its private interior.`,
      };
    }

    const spawn = prop.interiorAccess.interiorSpawn;
    set({
      inVehicle: false,
      playerPos: { x: spawn.x, y: spawn.y, z: spawn.z },
      pendingTeleportTarget: { x: spawn.x, y: spawn.y, z: spawn.z, withVehicle: false },
      insideBuildingName: prop.name,
      activeModal: 'none',
      screen: 'playing',
      activeDialogue: {
        speaker: prop.name,
        line: `Entered ${prop.name} (${prop.category}). Available facilities: ${prop.facilities.join(', ')}.`,
      },
      missionBanner: `ENTERED OWNED PROPERTY: ${prop.name.toUpperCase()}`,
    });

    return {
      success: true,
      message: `Entered ${prop.name} interior at (${spawn.x}, ${spawn.y}, ${spawn.z}).`,
    };
  },

  sleepAtResidence: (hours = 8) => {
    const s = get();
    const nextHour = ((s.timeOfDay + hours) % 24 + 24) % 24;
    const nextDay = s.economicDayNumber + 1;
    const settlement = runScheduledEconomicSettlement({
      dayNumber: nextDay,
      lastSettledDayNumber: s.lastEconomicSettlementDay,
      ownedPropertyIds: s.ownedPropertyIds,
      ownedBusinessIds: s.ownedBusinessIds,
      rentalAgreements: s.rentalAgreements,
      commercialOperations: s.commercialOperations,
      currentCredits: s.credits,
      currentBankBalance: s.bankBalance,
      timeOfDay: nextHour,
    });

    const nextBank = settlement
      ? Math.max(0, s.bankBalance + settlement.totalNetBankDelta)
      : s.bankBalance;
    const nextLedger = settlement
      ? [...settlement.newLedgerEntries.reverse(), ...s.financialLedger].slice(0, 40)
      : s.financialLedger;

    set({
      timeOfDay: nextHour,
      playerHealth: 100,
      economicDayNumber: nextDay,
      lastEconomicSettlementDay: settlement ? settlement.settledDayNumber : s.lastEconomicSettlementDay,
      bankBalance: nextBank,
      commercialOperations: settlement
        ? settlement.updatedCommercialOperations
        : s.commercialOperations,
      financialLedger: nextLedger,
      activeDialogue: {
        speaker: 'Personal Residence Suite',
        line: `You slept ${hours} hours and woke up refreshed (100% Health). ${
          settlement ? settlement.summaryBanner : ''
        }`,
      },
      missionBanner: settlement
        ? `RESTED +${hours}H · ${settlement.summaryBanner}`
        : `RESTED AT RESIDENCE (+${hours} HOURS · 100% HEALTH)`,
    });
  },

  equipResidenceOutfit: (outfitId) => {
    const s = get();
    const outfit = RESIDENCE_WARDROBE_OUTFITS.find((o) => o.id === outfitId);
    if (!outfit) return;
    const alreadyEquipped = s.activeOutfitId === outfitId;
    set({
      activeOutfitId: outfit.id,
      reputation: alreadyEquipped ? s.reputation : s.reputation + outfit.reputationBonus,
      missionBanner: `WARDROBE OUTFIT EQUIPPED: ${outfit.name.toUpperCase()} (${outfit.styleTag.toUpperCase()})`,
    });
  },

  applyCharacterCustomisation: (charId, profile) => {
    const s = get();
    const nextState: PersistedCharacterCustomisationState = {
      ...s.characterCustomisation,
      version: 1,
      [charId]: { ...profile, characterId: charId },
    };
    saveCharacterCustomisationState(nextState);
    set({
      characterCustomisation: nextState,
      activeOutfitId: charId === 'phoenix' ? 'custom_wardrobe' : s.activeOutfitId,
      missionBanner: `APPEARANCE UPDATED: ${
        charId === 'celeste' ? 'CELESTE MORGAN' : 'PHOENIX CARTER'
      }`,
    });
  },

  saveCustomOutfitPreset: (name, profile) => {
    const cleanName = name.trim().slice(0, 32);
    if (!cleanName) return;
    const s = get();
    const preset: NamedCustomOutfitPreset = {
      id: `custom_${Date.now().toString(36)}`,
      name: cleanName,
      category: 'Custom',
      forCharacter: 'any',
      profile: {
        hairStyle: profile.hairStyle,
        hairColorHex: profile.hairColorHex,
        upperStyle: profile.upperStyle,
        lowerStyle: profile.lowerStyle,
        footwearStyle: profile.footwearStyle,
        accessory: profile.accessory,
        upperColorHex: profile.upperColorHex,
        upperAccentHex: profile.upperAccentHex,
        lowerColorHex: profile.lowerColorHex,
        shoeColorHex: profile.shoeColorHex,
      },
    };
    const nextState: PersistedCharacterCustomisationState = {
      ...s.characterCustomisation,
      version: 1,
      savedPresets: [preset, ...s.characterCustomisation.savedPresets].slice(0, 12),
    };
    saveCharacterCustomisationState(nextState);
    set({
      characterCustomisation: nextState,
      missionBanner: `SAVED CUSTOM PRESET: ${cleanName.toUpperCase()}`,
    });
  },

  resetCharacterCustomisation: (charId) => {
    const s = get();
    const restored = createDefaultCustomisationProfile(charId);
    const nextState: PersistedCharacterCustomisationState = {
      ...s.characterCustomisation,
      version: 1,
      [charId]: restored,
    };
    saveCharacterCustomisationState(nextState);
    set({
      characterCustomisation: nextState,
      activeOutfitId:
        charId === 'phoenix' ? RESIDENCE_WARDROBE_OUTFITS[0].id : s.activeOutfitId,
      missionBanner: `RESTORED SIGNATURE LOOK: ${
        charId === 'celeste' ? 'CELESTE MORGAN' : 'PHOENIX CARTER'
      }`,
    });
  },

  toggleStorePersonalItem: (itemId) => {
    const s = get();
    const item = RESIDENCE_STORAGE_ITEMS.find((i) => i.id === itemId);
    if (!item) return;
    const isStored = s.storedPersonalItemIds.includes(itemId);
    const nextStored = isStored
      ? s.storedPersonalItemIds.filter((id) => id !== itemId)
      : [...s.storedPersonalItemIds, itemId];
    set({
      storedPersonalItemIds: nextStored,
      missionBanner: isStored
        ? `RETRIEVED FROM PERSONAL SAFE: ${item.name.toUpperCase()}`
        : `STORED IN PERSONAL RESIDENCE SAFE: ${item.name.toUpperCase()}`,
    });
  },

  customizePropertyInterior: (propertyId, furnitureOptionId) => {
    const s = get();
    const prop = PHASE6_PROPERTY_DATABASE.find((p) => p.id === propertyId);
    const option = INTERIOR_FURNITURE_CATALOG.find((f) => f.id === furnitureOptionId);
    if (!prop || !option) {
      return { success: false, message: 'Invalid property or furniture option.' };
    }
    const currentInterior =
      s.propertyInteriorCustomizations[propertyId] ??
      createDefaultInteriorCustomization(propertyId);

    const slotKey =
      option.slot === 'sofa'
        ? 'sofaId'
        : option.slot === 'lighting'
          ? 'lightingId'
          : option.slot === 'art'
            ? 'artId'
            : 'workstationId';

    if (currentInterior[slotKey] === option.id) {
      return { success: true, message: `${option.name} is already installed in ${prop.name}.` };
    }

    const totalAvailable = s.credits + s.bankBalance;
    if (totalAvailable < option.price) {
      set({
        missionBanner: `INSUFFICIENT FUNDS FOR ${option.name.toUpperCase()} ($${option.price.toLocaleString()})`,
      });
      return {
        success: false,
        message: `Insufficient funds for ${option.name} ($${option.price.toLocaleString()}).`,
      };
    }

    let nextCredits = s.credits;
    let nextBank = s.bankBalance;
    if (nextCredits >= option.price) {
      nextCredits -= option.price;
    } else {
      const rem = option.price - nextCredits;
      nextCredits = 0;
      nextBank -= rem;
    }

    const nextInteriorState: PropertyInteriorCustomizationState = {
      ...currentInterior,
      [slotKey]: option.id,
      totalInvested: currentInterior.totalInvested + option.price,
    };

    const nextLedger =
      option.price > 0
        ? [
            createLedgerEntry(
              'Real Estate',
              `Interior Decor Upgrade (${prop.name}): ${option.name}`,
              -option.price,
              nextCredits + nextBank,
              s.timeOfDay
            ),
            ...s.financialLedger,
          ].slice(0, 40)
        : s.financialLedger;

    const txRecord: PropertyTransactionRecord = {
      id: `ptx_decor_${Date.now()}_${option.id}`,
      propertyId: prop.id,
      propertyName: prop.name,
      category: prop.category,
      action: 'interior_upgrade',
      amount: -option.price,
      timeLabel: nextLedger[0]?.timeLabel ?? '12:00 PM',
      netWorthAfter: nextCredits + nextBank,
    };

    set({
      credits: nextCredits,
      bankBalance: nextBank,
      financialLedger: nextLedger,
      propertyPurchaseHistory:
        option.price > 0
          ? [txRecord, ...s.propertyPurchaseHistory].slice(0, 40)
          : s.propertyPurchaseHistory,
      propertyInteriorCustomizations: {
        ...s.propertyInteriorCustomizations,
        [propertyId]: nextInteriorState,
      },
      reputation: s.reputation + option.comfortBonus,
      missionBanner: `INTERIOR CUSTOMISED (${prop.name.toUpperCase()}): ${option.name.toUpperCase()}`,
    });

    return {
      success: true,
      message: `Installed ${option.name} inside ${prop.name}.`,
    };
  },

  assignTenantToProperty: (propertyId, tenantNpcId) => {
    const s = get();
    const prop = PHASE6_PROPERTY_DATABASE.find((p) => p.id === propertyId);
    const tenant = REAL_ESTATE_TENANT_NPCS.find((t) => t.id === tenantNpcId);
    if (!prop || !tenant) {
      return { success: false, message: 'Invalid property or tenant NPC.' };
    }
    if (!s.ownedPropertyIds.includes(propertyId)) {
      return {
        success: false,
        message: `You must own ${prop.name} before signing a landlord rental agreement.`,
      };
    }

    const dailyRentAmount = Math.round(prop.dailyBaseRent * tenant.rentPremiumMultiplier);
    const agreement: PropertyRentalAgreement = {
      propertyId: prop.id,
      role: 'player_is_landlord',
      tenantNpcId: tenant.id,
      tenantName: `${tenant.name} (${tenant.occupation})`,
      dailyRentAmount,
      dailyMaintenanceCost: prop.dailyMaintenanceCost,
      active: true,
      signedAtLabel: `Day #${s.economicDayNumber}`,
    };

    const txRecord: PropertyTransactionRecord = {
      id: `ptx_lease_${Date.now()}_${propertyId}`,
      propertyId: prop.id,
      propertyName: prop.name,
      category: prop.category,
      action: 'tenant_lease',
      amount: dailyRentAmount,
      timeLabel: `Day #${s.economicDayNumber}`,
      netWorthAfter: s.credits + s.bankBalance,
    };

    set({
      rentalAgreements: {
        ...s.rentalAgreements,
        [propertyId]: agreement,
      },
      propertyPurchaseHistory: [txRecord, ...s.propertyPurchaseHistory].slice(0, 40),
      missionBanner: `RENTAL AGREEMENT SIGNED: ${tenant.name.toUpperCase()} LEASING ${prop.name.toUpperCase()} (+$${dailyRentAmount}/DAY)`,
    });

    return {
      success: true,
      message: `Signed rental agreement with ${tenant.name} at $${dailyRentAmount}/day.`,
    };
  },

  terminateRentalAgreement: (propertyId) => {
    const s = get();
    const existing = s.rentalAgreements[propertyId];
    if (!existing) return;
    const nextRentals = { ...s.rentalAgreements };
    delete nextRentals[propertyId];
    set({
      rentalAgreements: nextRentals,
      missionBanner: `RENTAL AGREEMENT TERMINATED FOR ${propertyId.toUpperCase()}`,
    });
  },

  signPlayerRentalAgreement: (propertyId) => {
    const s = get();
    const prop = PHASE6_PROPERTY_DATABASE.find((p) => p.id === propertyId);
    if (!prop) {
      return { success: false, message: 'Property not found.' };
    }
    if (s.ownedPropertyIds.includes(propertyId)) {
      return {
        success: false,
        message: `You already own ${prop.name} outright.`,
      };
    }
    const firstDayRent = prop.dailyBaseRent;
    if (s.credits + s.bankBalance < firstDayRent) {
      return {
        success: false,
        message: `Insufficient funds for first day's lease deposit ($${firstDayRent}).`,
      };
    }

    let nextCredits = s.credits;
    let nextBank = s.bankBalance;
    if (nextCredits >= firstDayRent) {
      nextCredits -= firstDayRent;
    } else {
      const rem = firstDayRent - nextCredits;
      nextCredits = 0;
      nextBank -= rem;
    }

    const agreement: PropertyRentalAgreement = {
      propertyId: prop.id,
      role: 'player_is_tenant',
      tenantNpcId: null,
      tenantName: 'Phoenix Carter (Player Lease)',
      dailyRentAmount: prop.dailyBaseRent,
      dailyMaintenanceCost: 0,
      active: true,
      signedAtLabel: `Day #${s.economicDayNumber}`,
    };

    const entry = createLedgerEntry(
      'Real Estate',
      `Signed Lease Agreement for ${prop.name} (First Day Rent)`,
      -firstDayRent,
      nextCredits + nextBank,
      s.timeOfDay
    );

    set({
      credits: nextCredits,
      bankBalance: nextBank,
      rentalAgreements: {
        ...s.rentalAgreements,
        [propertyId]: agreement,
      },
      financialLedger: [entry, ...s.financialLedger].slice(0, 40),
      missionBanner: `LEASED PROPERTY: ${prop.name.toUpperCase()} ($${prop.dailyBaseRent}/DAY)`,
    });

    return {
      success: true,
      message: `Leased ${prop.name} at $${prop.dailyBaseRent}/day.`,
    };
  },

  updateCommercialOperation: (id, patch) => {
    const s = get();
    const existing =
      s.commercialOperations[id] ?? createDefaultCommercialOperation(id);
    if (!existing) return;
    const nextOp: CommercialBusinessOperationState = {
      ...existing,
      assignedEmployees:
        typeof patch.assignedEmployees === 'number'
          ? Math.max(1, Math.min(120, Math.round(patch.assignedEmployees)))
          : existing.assignedEmployees,
      openingHoursMode: patch.openingHoursMode ?? existing.openingHoursMode,
    };
    set({
      commercialOperations: {
        ...s.commercialOperations,
        [id]: nextOp,
      },
      missionBanner: `COMMERCIAL OPERATIONS UPDATED: ${nextOp.name.toUpperCase()} (${nextOp.assignedEmployees} STAFF)`,
    });
  },

  restockCommercialBusiness: (id) => {
    const s = get();
    const existing =
      s.commercialOperations[id] ?? createDefaultCommercialOperation(id);
    if (!existing) {
      return { success: false, message: 'Commercial operation not found.' };
    }
    const missingPct = Math.max(0, 100 - existing.stockLevelPercent);
    if (missingPct <= 0) {
      return { success: true, message: `${existing.name} inventory is already at 100%.` };
    }
    const restockCost = Math.max(120, Math.round(missingPct * 18));
    if (s.credits + s.bankBalance < restockCost) {
      return {
        success: false,
        message: `Insufficient funds for wholesale restock ($${restockCost}).`,
      };
    }

    let nextCredits = s.credits;
    let nextBank = s.bankBalance;
    if (nextCredits >= restockCost) {
      nextCredits -= restockCost;
    } else {
      const rem = restockCost - nextCredits;
      nextCredits = 0;
      nextBank -= rem;
    }

    const entry = createLedgerEntry(
      'Business Acquisition',
      `Wholesale Inventory Replenishment: ${existing.name} (+${missingPct}% Stock)`,
      -restockCost,
      nextCredits + nextBank,
      s.timeOfDay
    );

    set({
      credits: nextCredits,
      bankBalance: nextBank,
      financialLedger: [entry, ...s.financialLedger].slice(0, 40),
      commercialOperations: {
        ...s.commercialOperations,
        [id]: {
          ...existing,
          stockLevelPercent: 100,
          businessReputation: Math.min(100, existing.businessReputation + 3),
        },
      },
      missionBanner: `RESTOCKED ${existing.name.toUpperCase()} TO 100% (-$${restockCost})`,
    });

    return {
      success: true,
      message: `Restocked ${existing.name} to 100% (-$${restockCost}).`,
    };
  },

  triggerDailyEconomicSettlement: () => {
    const s = get();
    const nextDay = s.economicDayNumber + 1;
    const settlement = runScheduledEconomicSettlement({
      dayNumber: nextDay,
      lastSettledDayNumber: s.lastEconomicSettlementDay,
      ownedPropertyIds: s.ownedPropertyIds,
      ownedBusinessIds: s.ownedBusinessIds,
      rentalAgreements: s.rentalAgreements,
      commercialOperations: s.commercialOperations,
      currentCredits: s.credits,
      currentBankBalance: s.bankBalance,
      timeOfDay: s.timeOfDay,
    });
    if (!settlement) return;

    const nextBank = Math.max(0, s.bankBalance + settlement.totalNetBankDelta);
    const nextLedger = [
      ...settlement.newLedgerEntries.reverse(),
      ...s.financialLedger,
    ].slice(0, 40);

    set({
      economicDayNumber: nextDay,
      lastEconomicSettlementDay: settlement.settledDayNumber,
      bankBalance: nextBank,
      commercialOperations: settlement.updatedCommercialOperations,
      financialLedger: nextLedger,
      missionBanner: settlement.summaryBanner,
    });
  },

  buyOrSpawnCatalogVehicle: (catalogVehicleId) => {
    const s = get();
    const veh = getVehicleById(catalogVehicleId);
    const alreadyOwned = s.ownedCatalogVehicleIds.includes(veh.id);
    if (!alreadyOwned) {
      const totalAvailable = s.credits + s.bankBalance;
      if (totalAvailable < veh.price) {
        set({
          missionBanner: `INSUFFICIENT FUNDS FOR ${veh.name.toUpperCase()} ($${veh.price.toLocaleString()})`,
        });
        return;
      }
      let nextCredits = s.credits;
      let nextBank = s.bankBalance;
      if (nextCredits >= veh.price) {
        nextCredits -= veh.price;
      } else {
        const rem = veh.price - nextCredits;
        nextCredits = 0;
        nextBank -= rem;
      }
      set({
        credits: nextCredits,
        bankBalance: nextBank,
        ownedCatalogVehicleIds: [...s.ownedCatalogVehicleIds, veh.id],
        activeCatalogVehicleId: veh.id,
        vehicleAltitudeMeters: veh.physicsDomain === 'aircraft' ? 18 : 0,
        vehicleSubmergeDepthMeters: 0,
        vehicleAttachmentRatio: 0,
        vehicleFuelPercent: 100,
        vehicleConditionPercent: 100,
        missionBanner: `PURCHASED & DELIVERED: ${veh.name.toUpperCase()} (${veh.categoryLabel})`,
      });
      return;
    }

    set({
      activeCatalogVehicleId: veh.id,
      vehicleAltitudeMeters: veh.physicsDomain === 'aircraft' ? 18 : 0,
      vehicleSubmergeDepthMeters: 0,
      vehicleAttachmentRatio: 0,
      missionBanner: `DELIVERED TO PLAYER: ${veh.name.toUpperCase()} (${veh.subCategory.toUpperCase()})`,
    });
  },

  adjustVehicleControls: (deltaAltitude, deltaAttachment) =>
    set((s) => {
      const veh = getVehicleById(s.activeCatalogVehicleId);
      const nextAlt =
        veh.physicsDomain === 'aircraft'
          ? Math.max(0, Math.min(450, s.vehicleAltitudeMeters + deltaAltitude))
          : 0;
      const nextDepth =
        veh.physicsDomain === 'submarine'
          ? Math.max(
              0,
              Math.min(
                veh.maxSubmergeDepthMeters ?? 250,
                s.vehicleSubmergeDepthMeters - deltaAltitude
              )
            )
          : 0;
      const nextAttach = Math.max(0, Math.min(1, s.vehicleAttachmentRatio + deltaAttachment));
      return {
        vehicleAltitudeMeters: nextAlt,
        vehicleSubmergeDepthMeters: nextDepth,
        vehicleAttachmentRatio: nextAttach,
      };
    }),

  consumeVehicleFuelAndCondition: (fuelDelta, conditionDelta) =>
    set((s) => {
      const nextDamage: VehicleDamageState = {
        bodyCondition: s.activeVehicleDamage.bodyCondition,
        paintCondition: Math.max(
          5,
          Number((s.activeVehicleDamage.paintCondition - conditionDelta * 0.4).toFixed(1))
        ),
        engineCondition: Math.max(
          15,
          Number((s.activeVehicleDamage.engineCondition - conditionDelta * 0.8).toFixed(1))
        ),
        tireCondition: Math.max(
          12,
          Number((s.activeVehicleDamage.tireCondition - conditionDelta * 1.2).toFixed(1))
        ),
      };
      return {
        vehicleFuelPercent: Math.max(0, Math.min(100, s.vehicleFuelPercent - fuelDelta)),
        activeVehicleDamage: nextDamage,
        vehicleConditionPercent: getOverallVehicleCondition(nextDamage),
      };
    }),

  applyActiveVehicleCollisionDamage: (impactSpeedMs, surfaceWearDelta = 0) =>
    set((s) => {
      const nextDamage = applyVehicleImpactDamage(
        s.activeVehicleDamage,
        impactSpeedMs,
        surfaceWearDelta
      );
      const nextOverall = getOverallVehicleCondition(nextDamage);
      const nextFleet = syncVehicleStateInPersistentFleet(
        s.persistentVehicleFleet,
        s.selectedVehicleId,
        { damage: nextDamage },
        s.playerPos.x,
        s.playerPos.z
      );
      const nextExt = applyExtendedImpactAndWear(
        s.activeVehicleExtendedCondition ?? fromLegacyDamageState(s.activeVehicleDamage),
        impactSpeedMs,
        surfaceWearDelta * 0.08,
        surfaceWearDelta > 0 ? 0.55 : 0.15,
        s.weather === 'rain' || s.weather === 'storm' ? 0.6 : 0
      );
      return {
        activeVehicleDamage: nextDamage,
        activeVehicleExtendedCondition: nextExt,
        vehicleConditionPercent: nextOverall,
        persistentVehicleFleet: nextFleet,
      };
    }),

  customizeActiveVehicle: (patch, costCredits, label) => {
    const s = get();
    const totalAvailable = s.credits + s.bankBalance;
    if (totalAvailable < costCredits) {
      set({
        missionBanner: `INSUFFICIENT FUNDS FOR ${label.toUpperCase()} ($${costCredits.toLocaleString()})`,
      });
      return;
    }
    let nextCredits = s.credits;
    let nextBank = s.bankBalance;
    if (nextCredits >= costCredits) {
      nextCredits -= costCredits;
    } else {
      const rem = costCredits - nextCredits;
      nextCredits = 0;
      nextBank -= rem;
    }
    const spec =
      GARAGE_VEHICLES.find((v) => v.id === s.selectedVehicleId) ?? GARAGE_VEHICLES[0];
    const currentCust =
      s.vehicleCustomizations[s.selectedVehicleId] ?? createDefaultCustomization(spec);
    const nextCust: VehicleCustomizationState = {
      ...currentCust,
      ...patch,
    };
    const entry = createLedgerEntry(
      'Vehicle Purchase',
      `Apex Custom Tuning (${spec.name}): ${label}`,
      -costCredits,
      nextCredits + nextBank,
      s.timeOfDay
    );
    const nextFleet = syncVehicleStateInPersistentFleet(
      s.persistentVehicleFleet,
      s.selectedVehicleId,
      { customization: nextCust },
      s.playerPos.x,
      s.playerPos.z
    );
    set({
      credits: nextCredits,
      bankBalance: nextBank,
      financialLedger: costCredits > 0 ? [entry, ...s.financialLedger].slice(0, 35) : s.financialLedger,
      vehicleCustomizations: {
        ...s.vehicleCustomizations,
        [s.selectedVehicleId]: nextCust,
      },
      persistentVehicleFleet: nextFleet,
      missionBanner: `VEHICLE CUSTOMIZED: ${spec.name.toUpperCase()} — ${label.toUpperCase()}`,
    });
  },

  useIslandTransportService: (optionId) => {
    const s = get();
    const options = getIslandTransportOptions(s.playerPos.x, s.playerPos.z);
    const chosen = options.find((o) => o.id === optionId);
    if (!chosen) return;
    if (s.credits + s.bankBalance < chosen.fareCredits) {
      set({
        missionBanner: `INSUFFICIENT FUNDS FOR ${chosen.serviceLabel.toUpperCase()} ($${chosen.fareCredits})`,
      });
      return;
    }
    let nextCredits = s.credits;
    let nextBank = s.bankBalance;
    if (nextCredits >= chosen.fareCredits) {
      nextCredits -= chosen.fareCredits;
    } else {
      const rem = chosen.fareCredits - nextCredits;
      nextCredits = 0;
      nextBank -= rem;
    }
    const entry = createLedgerEntry(
      'Shop Purchase',
      `${chosen.serviceLabel} (${chosen.routeLineName}) → ${chosen.destinationName}`,
      -chosen.fareCredits,
      nextCredits + nextBank,
      s.timeOfDay
    );
    set({
      credits: nextCredits,
      bankBalance: nextBank,
      financialLedger: [entry, ...s.financialLedger].slice(0, 35),
      inVehicle: false,
      pendingTeleportTarget: {
        x: chosen.dropOffPos.x,
        z: chosen.dropOffPos.z,
        withVehicle: false,
      },
      activeModal: 'none',
      screen: 'playing',
      activeDialogue: {
        speaker: chosen.serviceLabel,
        line: `Arrived at ${chosen.destinationName} (${chosen.destinationZone}) via ${chosen.routeLineName}. Distance: ${(chosen.distanceMeters / 1000).toFixed(1)} km · Travel time: ${chosen.travelTimeMinutes} min · Fare: -$${chosen.fareCredits}. Your personal vehicle remains parked safely at its last coordinates.`,
      },
      missionBanner: `${chosen.serviceLabel.toUpperCase()} ARRIVAL: ${chosen.destinationName.toUpperCase()} (-$${chosen.fareCredits})`,
    });
  },

  repairAndRefuelVehicle: () => {
    const s = get();
    const spec =
      GARAGE_VEHICLES.find((v) => v.id === s.selectedVehicleId) ?? GARAGE_VEHICLES[0];
    const repairCost = calculateVehicleRepairCost(s.activeVehicleDamage, spec.price ?? 85000);
    const fuelMissing = Math.max(0, 100 - s.vehicleFuelPercent);
    const fuelCost = Math.round(fuelMissing * 1.5);
    const totalCost = Math.max(50, repairCost + fuelCost);

    if (s.credits + s.bankBalance < totalCost) {
      set({
        missionBanner: `INSUFFICIENT FUNDS FOR SERVICE & REPAIR ($${totalCost})`,
      });
      return;
    }
    let nextCredits = s.credits;
    let nextBank = s.bankBalance;
    if (nextCredits >= totalCost) {
      nextCredits -= totalCost;
    } else {
      const rem = totalCost - nextCredits;
      nextCredits = 0;
      nextBank -= rem;
    }
    const pristine = createPristineDamageState();
    const entry = createLedgerEntry(
      'Fuel & Maintenance',
      `Full Mechanical Overhaul, Paint Restoration & Fuel Service (${spec.name})`,
      -totalCost,
      nextCredits + nextBank,
      s.timeOfDay
    );
    const nextFleet = syncVehicleStateInPersistentFleet(
      s.persistentVehicleFleet,
      s.selectedVehicleId,
      {
        damage: pristine,
        fuelPercent: 100,
      },
      s.playerPos.x,
      s.playerPos.z
    );
    const pristineExt = createPristineExtendedCondition(
      s.activeVehicleExtendedCondition?.hasBatterySystem ?? true,
      s.activeVehicleExtendedCondition?.mileageKm ?? 124
    );
    set({
      credits: nextCredits,
      bankBalance: nextBank,
      financialLedger: [entry, ...s.financialLedger].slice(0, 35),
      vehicleFuelPercent: 100,
      vehicleConditionPercent: 100,
      activeVehicleDamage: pristine,
      activeVehicleExtendedCondition: {
        ...pristineExt,
        maintenanceHistory: [
          {
            id: `overhaul_${Date.now()}`,
            serviceId: 'full_overhaul' as const,
            serviceLabel: 'Full Mechanical & Cosmetic Overhaul',
            workshopId: 'ws_apex_service_vice_bay',
            workshopName: 'Apex Auto Works & Detail Bay',
            costCredits: totalCost,
            mileageKm: pristineExt.mileageKm,
            timestampIso: new Date().toISOString(),
          },
          ...(s.activeVehicleExtendedCondition?.maintenanceHistory ?? []),
        ].slice(0, 24),
      },
      persistentVehicleFleet: nextFleet,
      missionBanner: `FULL SERVICE & REPAIR COMPLETE: ${spec.name.toUpperCase()} RESTORED TO 100% (-$${totalCost})`,
    });
  },

  performVehicleMaintenanceService: (serviceId, workshopId = 'ws_apex_service_vice_bay') => {
    const s = get();
    const spec =
      GARAGE_VEHICLES.find((v) => v.id === s.selectedVehicleId) ?? GARAGE_VEHICLES[0];
    const txId = `maint_${s.selectedVehicleId}_${serviceId}_${Math.floor(Date.now() / 1500)}`;
    const result = applyMaintenanceService({
      transactionId: txId,
      serviceId,
      workshopId,
      condition: s.activeVehicleExtendedCondition,
      vehiclePrice: spec.price ?? 85000,
    });
    if (result.duplicateBlocked || !result.historyEntry) return;
    if (s.credits + s.bankBalance < result.costCredits) {
      set({
        missionBanner: `INSUFFICIENT FUNDS FOR ${result.historyEntry.serviceLabel.toUpperCase()} ($${result.costCredits})`,
      });
      return;
    }
    let nextCredits = s.credits;
    let nextBank = s.bankBalance;
    if (nextCredits >= result.costCredits) {
      nextCredits -= result.costCredits;
    } else {
      const rem = result.costCredits - nextCredits;
      nextCredits = 0;
      nextBank -= rem;
    }
    const nextLegacy = toLegacyDamageState(result.nextCondition);
    const entry = createLedgerEntry(
      'Fuel & Maintenance',
      `${result.historyEntry.workshopName}: ${result.historyEntry.serviceLabel} (${spec.name})`,
      -result.costCredits,
      nextCredits + nextBank,
      s.timeOfDay
    );
    const nextFleet = syncVehicleStateInPersistentFleet(
      s.persistentVehicleFleet,
      s.selectedVehicleId,
      { damage: nextLegacy },
      s.playerPos.x,
      s.playerPos.z
    );
    set({
      credits: nextCredits,
      bankBalance: nextBank,
      financialLedger: [entry, ...s.financialLedger].slice(0, 35),
      activeVehicleDamage: nextLegacy,
      activeVehicleExtendedCondition: result.nextCondition,
      vehicleConditionPercent: getOverallVehicleCondition(nextLegacy),
      persistentVehicleFleet: nextFleet,
      missionBanner: `${result.historyEntry.serviceLabel.toUpperCase()} COMPLETE (-$${result.costCredits})`,
    });
  },

  setVehiclePaintFinish: (finishId, costCredits, label) => {
    const s = get();
    if (s.credits + s.bankBalance < costCredits) {
      set({
        missionBanner: `INSUFFICIENT FUNDS FOR ${label.toUpperCase()} ($${costCredits})`,
      });
      return;
    }
    let nextCredits = s.credits;
    let nextBank = s.bankBalance;
    if (nextCredits >= costCredits) {
      nextCredits -= costCredits;
    } else {
      const rem = costCredits - nextCredits;
      nextCredits = 0;
      nextBank -= rem;
    }
    const entry = createLedgerEntry(
      'Vehicle Purchase',
      `Paint Finish (${label})`,
      -costCredits,
      nextCredits + nextBank,
      s.timeOfDay
    );
    set({
      credits: nextCredits,
      bankBalance: nextBank,
      financialLedger: costCredits > 0 ? [entry, ...s.financialLedger].slice(0, 35) : s.financialLedger,
      vehiclePaintFinishes: {
        ...s.vehiclePaintFinishes,
        [s.selectedVehicleId]: finishId,
      },
      missionBanner: `PAINT FINISH APPLIED: ${label.toUpperCase()}`,
    });
  },

  completeWorldMissionWithChoice: (missionId, choice) => {
    const s = get();
    const record = ALL_1200_MISSIONS.find((m) => m.id === missionId);
    if (!record) return;

    const alreadyRewarded = s.campaign.rewardedMissionIds.includes(missionId);
    const cashEarned = alreadyRewarded ? 0 : choice ? choice.cashBonus : record.rewardCash;
    const repEarned = alreadyRewarded ? 0 : record.respectReward;
    const trustDelta = alreadyRewarded ? 0 : choice ? choice.trustDeltaCeleste : 2;
    const uwDelta = alreadyRewarded ? 0 : choice ? choice.underworldLoyaltyDelta : 0;
    const commDelta = alreadyRewarded ? 0 : choice ? choice.communityImpactDelta : 2;

    const updatedList = s.completedWorldMissionIds.includes(missionId)
      ? s.completedWorldMissionIds
      : [...s.completedWorldMissionIds, missionId];
    const updatedCampaignCompleted = s.campaign.completedCampaignMissionIds.includes(missionId)
      ? s.campaign.completedCampaignMissionIds
      : [...s.campaign.completedCampaignMissionIds, missionId];
    const updatedRewarded = alreadyRewarded
      ? s.campaign.rewardedMissionIds
      : [...s.campaign.rewardedMissionIds, missionId];

    const historyEntry = createMissionHistoryEntry({
      id: `world_${record.id}`,
      objectiveTitle: record.title,
      missionTitle: record.categoryLabel,
      summary: choice ? choice.consequenceSummary : record.summary,
      characterName: record.playableCharacter,
      category: 'World Mission',
      district: record.zoneName,
      hourOfDay: s.timeOfDay,
      rewardCash: cashEarned,
      rewardReputation: repEarned,
      choiceLabel: choice?.label,
    });
    const nextHistory = appendMissionHistoryEntry(s.missionHistory, historyEntry);
    persistMissionHistory(nextHistory);

    const nextCeleste = Math.max(0, Math.min(100, s.celesteRelationshipScore + trustDelta));
    const nextVictor = Math.max(
      0,
      Math.min(100, (s.campaign.characterRelationships.victor ?? 25) + uwDelta)
    );
    const nextLedger =
      cashEarned > 0
        ? [
            createLedgerEntry(
              'Mission Reward',
              `World Mission: ${record.title}`,
              cashEarned,
              s.credits + cashEarned + s.bankBalance,
              s.timeOfDay
            ),
            ...s.financialLedger,
          ].slice(0, 35)
        : s.financialLedger;

    set({
      credits: s.credits + cashEarned,
      reputation: s.reputation + repEarned,
      financialLedger: nextLedger,
      completedWorldMissionIds: updatedList,
      missionHistory: nextHistory,
      celesteRelationshipScore: nextCeleste,
      underworldLoyaltyScore: Math.max(0, Math.min(100, s.underworldLoyaltyScore + uwDelta)),
      communityStandingScore: Math.max(0, Math.min(100, s.communityStandingScore + commDelta)),
      cooperatedWithInspectorAdrian:
        uwDelta < 0 ? true : uwDelta > 4 ? false : s.cooperatedWithInspectorAdrian,
      campaign: {
        ...s.campaign,
        completedCampaignMissionIds: updatedCampaignCompleted,
        rewardedMissionIds: updatedRewarded,
        characterRelationships: {
          ...s.campaign.characterRelationships,
          celeste: nextCeleste,
          victor: nextVictor,
        },
      },
      missionBanner: alreadyRewarded
        ? `REPLAY COMPLETED: ${record.title.toUpperCase()} (REWARD ALREADY CLAIMED)`
        : `COMPLETED: ${record.title.toUpperCase()} (+$${cashEarned.toLocaleString()})`,
    });
  },

  spendQualityTimeWithCeleste: (activityTitle) => {
    const s = get();
    const historyEntry = createMissionHistoryEntry({
      id: `moment_${Date.now()}_${activityTitle.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 24)}`,
      objectiveTitle: activityTitle,
      missionTitle: 'Phoenix Carter & Celeste Morgan',
      summary: `Phoenix Carter and Celeste Morgan shared quality time together: ${activityTitle}.`,
      characterName: 'Phoenix Carter & Celeste Morgan',
      category: 'Shared Moment',
      district: s.currentDistrict,
      hourOfDay: s.timeOfDay,
      rewardCash: 0,
      rewardReputation: 15,
    });
    const nextHistory = appendMissionHistoryEntry(s.missionHistory, historyEntry);
    persistMissionHistory(nextHistory);

    const nextCeleste = Math.min(100, s.celesteRelationshipScore + 5);
    set({
      celesteRelationshipScore: nextCeleste,
      communityStandingScore: Math.min(100, s.communityStandingScore + 2),
      missionHistory: nextHistory,
      campaign: {
        ...s.campaign,
        characterRelationships: {
          ...s.campaign.characterRelationships,
          celeste: nextCeleste,
          maya: Math.min(100, (s.campaign.characterRelationships.maya ?? 52) + 1),
        },
      },
      activeDialogue: {
        speaker: 'Celeste Morgan',
        line: `Thank you for making time for "${activityTitle}", Phoenix. Moments like this mean more to me than all the towers in Metrovale.`,
      },
      missionBanner: `SHARED MOMENT WITH CELESTE MORGAN: ${activityTitle.toUpperCase()} (+5 TRUST & BOND)`,
    });
  },

  startCampaignMission: (missionId, teleportToStart = false) => {
    const s = get();
    const mission = getPlayableCampaignMission(missionId);
    if (!mission) {
      return { success: false, message: 'Mission record not found in campaign catalog.' };
    }
    const prereq = evaluateMissionPrerequisites(mission, s.campaign);
    if (!prereq.unlocked) {
      const msg = prereq.reason || 'Mission prerequisites not yet satisfied.';
      set({ missionBanner: `MISSION LOCKED: ${msg.toUpperCase()}` });
      return { success: false, message: msg };
    }

    const firstObj = mission.objectives[0];
    const nextChar: PlayableCharacterId =
      mission.playableCharacter === 'Celeste Morgan' ? 'celeste' : 'phoenix';
    const session: ActiveCampaignSession = {
      missionId: mission.id,
      status: 'intro_cinematic',
      currentObjectiveIndex: 0,
      completedObjectiveIds: [],
      activeDialogueNodeId: null,
      lastDialogueResponse: null,
      selectedChoiceIds: [],
      failReason: null,
      timeRemainingSec: typeof mission.timedSeconds === 'number' ? mission.timedSeconds : null,
      attemptCount: 1,
      rewardGranted: false,
      completionSummary: null,
    };

    try {
      if (!s.audioMuted) {
        soundEngine.playCinematicSwell(mission.cinematicIntro.audioCue);
      }
    } catch {
      // Headless or Node test context
    }

    const targetCoords = firstObj
      ? firstObj.coordinates
      : { x: mission.startLocation.x, y: 0, z: mission.startLocation.z };

    set({
      activeCharacter: nextChar,
      activeModal: 'none',
      screen: 'playing',
      gpsDestination: targetCoords,
      gpsRoute: globalGPSManager.calculateRoute(
        teleportToStart
          ? { x: mission.startLocation.x, y: 0, z: mission.startLocation.z }
          : s.playerPos,
        targetCoords,
        s.inVehicle ? 'driving' : 'walking'
      ),
      pendingTeleportTarget: teleportToStart
        ? { x: mission.startLocation.x, z: mission.startLocation.z, withVehicle: true }
        : s.pendingTeleportTarget,
      campaign: {
        ...s.campaign,
        activeSession: session,
      },
      missionBanner: `CAMPAIGN MISSION: ${mission.title.toUpperCase()}`,
    });

    if (typeof document !== 'undefined') {
      document.body.dataset.state = 'playing';
    }
    return { success: true, message: `Started "${mission.title}".` };
  },

  skipCampaignIntroCinematic: () => {
    const s = get();
    const session = s.campaign.activeSession;
    if (!session || session.status !== 'intro_cinematic') return;
    const mission = getPlayableCampaignMission(session.missionId);
    const firstObj = mission?.objectives[session.currentObjectiveIndex];
    set({
      campaign: {
        ...s.campaign,
        activeSession: {
          ...session,
          status: 'in_progress',
        },
      },
      missionBanner: firstObj
        ? `OBJECTIVE: ${firstObj.title.toUpperCase()}`
        : `MISSION IN PROGRESS`,
    });
  },

  advanceCampaignObjective: () => {
    const s = get();
    const session = s.campaign.activeSession;
    if (!session || session.status !== 'in_progress') return;
    const mission = getPlayableCampaignMission(session.missionId);
    if (!mission) return;

    const currentObj = mission.objectives[session.currentObjectiveIndex];
    if (!currentObj) return;

    const completedObjectiveIds = session.completedObjectiveIds.includes(currentObj.id)
      ? session.completedObjectiveIds
      : [...session.completedObjectiveIds, currentObj.id];

    // Trigger branching character dialogue if this objective leads to a conversation
    if (currentObj.triggersDialogueNodeId) {
      const node = mission.dialogueNodes.find((n) => n.id === currentObj.triggersDialogueNodeId);
      if (node) {
        const resolvedLine = resolveContextualDialogueLine(node, s.campaign);
        set({
          activeDialogue: { speaker: node.speakerName, line: resolvedLine },
          campaign: {
            ...s.campaign,
            activeSession: {
              ...session,
              completedObjectiveIds,
              status: 'dialogue_choice',
              activeDialogueNodeId: node.id,
            },
          },
          missionBanner: `CONVERSATION: ${node.speakerName.toUpperCase()}`,
        });
        return;
      }
    }

    const nextIdx = session.currentObjectiveIndex + 1;
    if (nextIdx < mission.objectives.length) {
      const nextObj = mission.objectives[nextIdx];
      set({
        gpsDestination: nextObj.coordinates,
        gpsRoute: globalGPSManager.calculateRoute(
          s.playerPos,
          nextObj.coordinates,
          s.inVehicle ? 'driving' : 'walking'
        ),
        campaign: {
          ...s.campaign,
          activeSession: {
            ...session,
            currentObjectiveIndex: nextIdx,
            completedObjectiveIds,
          },
        },
        missionBanner: `OBJECTIVE UPDATED: ${nextObj.title.toUpperCase()}`,
      });
      return;
    }

    // Final objective with no dialogue -> complete mission directly
    const finalize = (targetMission: PlayableCampaignMission, doneIds: string[], consequences: string[]) => {
      const stateNow = get();
      const alreadyRewarded = stateNow.campaign.rewardedMissionIds.includes(targetMission.id);
      const cashAwarded = alreadyRewarded ? 0 : targetMission.rewards.cash;
      const reputationAwarded = alreadyRewarded ? 0 : targetMission.rewards.reputation;

      const nextCompletedIds = stateNow.campaign.completedCampaignMissionIds.includes(targetMission.id)
        ? stateNow.campaign.completedCampaignMissionIds
        : [...stateNow.campaign.completedCampaignMissionIds, targetMission.id];
      const nextRewardedIds = alreadyRewarded
        ? stateNow.campaign.rewardedMissionIds
        : [...stateNow.campaign.rewardedMissionIds, targetMission.id];
      const nextFailedIds = stateNow.campaign.failedMissionIds.filter((id) => id !== targetMission.id);
      const nextWorldCompleted =
        targetMission.id.startsWith('mission_') && !stateNow.completedWorldMissionIds.includes(targetMission.id)
          ? [...stateNow.completedWorldMissionIds, targetMission.id]
          : stateNow.completedWorldMissionIds;

      const nextCelesteStage = targetMission.rewards.celesteCareerStageUnlock
        ? Math.max(stateNow.campaign.celesteCareerStage, targetMission.rewards.celesteCareerStageUnlock)
        : stateNow.campaign.celesteCareerStage;

      const unlockedChapterNumber =
        targetMission.rewards.unlocksChapter &&
        targetMission.rewards.unlocksChapter > stateNow.campaign.unlockedChapter
          ? targetMission.rewards.unlocksChapter
          : null;
      const nextUnlockedChapter = unlockedChapterNumber
        ? unlockedChapterNumber
        : stateNow.campaign.unlockedChapter;

      const nextOpportunities =
        targetMission.rewards.businessOpportunity &&
        !stateNow.campaign.unlockedBusinessOpportunities.includes(targetMission.rewards.businessOpportunity)
          ? [...stateNow.campaign.unlockedBusinessOpportunities, targetMission.rewards.businessOpportunity]
          : stateNow.campaign.unlockedBusinessOpportunities;

      const historyEntry = createMissionHistoryEntry({
        id: `campaign_${targetMission.id}`,
        objectiveTitle: targetMission.title,
        missionTitle: targetMission.categoryLabel,
        summary: targetMission.completionCondition,
        characterName: targetMission.playableCharacter,
        category: targetMission.category === 'main_story' ? 'Story Objective' : 'World Mission',
        district: targetMission.regionLabel,
        hourOfDay: stateNow.timeOfDay,
        rewardCash: cashAwarded,
        rewardReputation: reputationAwarded,
      });
      const nextHistory = appendMissionHistoryEntry(stateNow.missionHistory, historyEntry);
      persistMissionHistory(nextHistory);

      const nextLedger =
        cashAwarded > 0
          ? [
              createLedgerEntry(
                'Mission Reward',
                `Campaign: ${targetMission.title}`,
                cashAwarded,
                stateNow.credits + cashAwarded + stateNow.bankBalance,
                stateNow.timeOfDay
              ),
              ...stateNow.financialLedger,
            ].slice(0, 35)
          : stateNow.financialLedger;

      try {
        if (!stateNow.audioMuted) {
          soundEngine.playMissionChime();
        }
      } catch {
        // ignore in headless test context
      }

      set({
        credits: stateNow.credits + cashAwarded,
        reputation: stateNow.reputation + reputationAwarded,
        financialLedger: nextLedger,
        completedWorldMissionIds: nextWorldCompleted,
        missionHistory: nextHistory,
        campaign: {
          ...stateNow.campaign,
          unlockedChapter: nextUnlockedChapter,
          completedCampaignMissionIds: nextCompletedIds,
          rewardedMissionIds: nextRewardedIds,
          failedMissionIds: nextFailedIds,
          celesteCareerStage: nextCelesteStage,
          unlockedBusinessOpportunities: nextOpportunities,
          pendingChapterTransition: unlockedChapterNumber ?? stateNow.campaign.pendingChapterTransition,
          activeSession: {
            ...session,
            completedObjectiveIds: doneIds,
            status: 'completed',
            activeDialogueNodeId: null,
            rewardGranted: !alreadyRewarded,
            completionSummary: {
              cashAwarded,
              reputationAwarded,
              duplicateRewardPrevented: alreadyRewarded,
              consequencesApplied: consequences,
              unlockedChapterNumber,
            },
          },
        },
        missionBanner: alreadyRewarded
          ? `MISSION REPLAY COMPLETE: ${targetMission.title.toUpperCase()} (REWARD ALREADY CLAIMED)`
          : `MISSION COMPLETE: ${targetMission.title.toUpperCase()} (+$${cashAwarded.toLocaleString()})`,
      });
      void get().saveGameToStorage();
    };

    finalize(mission, completedObjectiveIds, [mission.completionCondition]);
  },

  selectCampaignDialogueChoice: (choiceId) => {
    const s = get();
    const session = s.campaign.activeSession;
    if (!session || session.status !== 'dialogue_choice' || !session.activeDialogueNodeId) return;
    const mission = getPlayableCampaignMission(session.missionId);
    if (!mission) return;
    const node = mission.dialogueNodes.find((n) => n.id === session.activeDialogueNodeId);
    if (!node) return;
    const choice = node.choices.find((c) => c.id === choiceId);
    if (!choice) return;

    const alreadyRewarded = s.campaign.rewardedMissionIds.includes(mission.id);
    const nextRelationships: Record<StoryCharacterId, number> = {
      ...s.campaign.characterRelationships,
    };
    if (choice.relationshipDeltas) {
      for (const [charKey, delta] of Object.entries(choice.relationshipDeltas)) {
        const cid = charKey as StoryCharacterId;
        if (typeof delta === 'number') {
          nextRelationships[cid] = Math.max(0, Math.min(100, (nextRelationships[cid] ?? 50) + delta));
        }
      }
    }

    const choiceCash = alreadyRewarded ? 0 : choice.cashDelta ?? 0;
    const choiceRep = alreadyRewarded ? 0 : choice.reputationDelta ?? 0;
    const nextUnderworld = Math.max(
      0,
      Math.min(100, s.underworldLoyaltyScore + (choice.underworldDelta ?? 0))
    );
    const nextCommunity = Math.max(
      0,
      Math.min(100, s.communityStandingScore + (choice.communityDelta ?? 0))
    );
    const nextCeleste = nextRelationships.celeste;
    const nextFlags = {
      ...s.campaign.decisionFlags,
      ...(choice.setFlags ?? {}),
    };
    const nextOpportunities =
      choice.unlocksBusinessOpportunity &&
      !s.campaign.unlockedBusinessOpportunities.includes(choice.unlocksBusinessOpportunity)
        ? [...s.campaign.unlockedBusinessOpportunities, choice.unlocksBusinessOpportunity]
        : s.campaign.unlockedBusinessOpportunities;

    const hours = Math.floor(s.timeOfDay) % 24;
    const mins = Math.floor((s.timeOfDay % 1) * 60);
    const timeLabel = `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
    const nextDialogueLog = [
      {
        missionId: mission.id,
        speaker: node.speakerName,
        choiceLabel: choice.label,
        consequence: choice.consequenceSummary,
        timeLabel,
      },
      ...s.campaign.dialogueLog,
    ].slice(0, 40);

    const nextCoopAdrian =
      choice.setFlags?.adrian_early_trust === 'cooperated' ||
      choice.setFlags?.ch04_adrian_accord === 'clean_pledge' ||
      choice.setFlags?.turning_point_choice === 'lawful_accord'
        ? true
        : choice.setFlags?.adrian_early_trust === 'withheld' ||
            choice.setFlags?.ch04_adrian_accord === 'tipped_victor' ||
            choice.setFlags?.turning_point_choice === 'syndicate_crown'
          ? false
          : s.cooperatedWithInspectorAdrian;

    const nextSelectedChoiceIds = [...session.selectedChoiceIds, choice.id];
    const nextResponse = { speaker: node.speakerName, line: choice.responseLine };

    const syncedLawNotes = choice.consequenceSummary
      ? [
          `${mission.title}: ${choice.consequenceSummary}`,
          ...s.law.storyConsequenceNotes,
        ].slice(0, 20)
      : s.law.storyConsequenceNotes;
    const syncedLaw: LawAndReputationState = {
      ...s.law,
      communityTrust: nextCommunity,
      publicReputation: Math.max(0, Math.min(100, Math.round((nextCommunity + (nextCoopAdrian ? 12 : 0) - nextUnderworld * 0.25)))),
      storyConsequenceNotes: syncedLawNotes,
    };

    // If this dialogue branches to a follow-up dialogue node
    if (choice.nextNodeId) {
      const nextNode = mission.dialogueNodes.find((n) => n.id === choice.nextNodeId);
      if (nextNode) {
        const updatedCampaign: CampaignProgressState = {
          ...s.campaign,
          characterRelationships: nextRelationships,
          decisionFlags: nextFlags,
          unlockedBusinessOpportunities: nextOpportunities,
          dialogueLog: nextDialogueLog,
          activeSession: {
            ...session,
            activeDialogueNodeId: nextNode.id,
            lastDialogueResponse: nextResponse,
            selectedChoiceIds: nextSelectedChoiceIds,
          },
        };
        set({
          credits: s.credits + choiceCash,
          reputation: s.reputation + choiceRep,
          celesteRelationshipScore: nextCeleste,
          underworldLoyaltyScore: nextUnderworld,
          communityStandingScore: nextCommunity,
          cooperatedWithInspectorAdrian: nextCoopAdrian,
          law: syncedLaw,
          activeDialogue: {
            speaker: nextNode.speakerName,
            line: resolveContextualDialogueLine(nextNode, updatedCampaign),
          },
          campaign: updatedCampaign,
        });
        return;
      }
    }

    // Check if there are additional objectives remaining after this conversation
    const nextIdx = session.currentObjectiveIndex + 1;
    if (nextIdx < mission.objectives.length) {
      const nextObj = mission.objectives[nextIdx];
      set({
        credits: s.credits + choiceCash,
        reputation: s.reputation + choiceRep,
        celesteRelationshipScore: nextCeleste,
        underworldLoyaltyScore: nextUnderworld,
        communityStandingScore: nextCommunity,
        cooperatedWithInspectorAdrian: nextCoopAdrian,
        activeDialogue: nextResponse,
        gpsDestination: nextObj.coordinates,
        gpsRoute: globalGPSManager.calculateRoute(
          s.playerPos,
          nextObj.coordinates,
          s.inVehicle ? 'driving' : 'walking'
        ),
        campaign: {
          ...s.campaign,
          characterRelationships: nextRelationships,
          decisionFlags: nextFlags,
          unlockedBusinessOpportunities: nextOpportunities,
          dialogueLog: nextDialogueLog,
          activeSession: {
            ...session,
            status: 'in_progress',
            currentObjectiveIndex: nextIdx,
            activeDialogueNodeId: null,
            lastDialogueResponse: nextResponse,
            selectedChoiceIds: nextSelectedChoiceIds,
          },
        },
        missionBanner: `OBJECTIVE UPDATED: ${nextObj.title.toUpperCase()}`,
      });
      return;
    }

    // Final dialogue choice completes the campaign mission!
    const missionCash = alreadyRewarded ? 0 : mission.rewards.cash;
    const missionRep = alreadyRewarded ? 0 : mission.rewards.reputation;
    const totalCashAwarded = choiceCash + missionCash;
    const totalRepAwarded = choiceRep + missionRep;

    const nextCompletedIds = s.campaign.completedCampaignMissionIds.includes(mission.id)
      ? s.campaign.completedCampaignMissionIds
      : [...s.campaign.completedCampaignMissionIds, mission.id];
    const nextRewardedIds = alreadyRewarded
      ? s.campaign.rewardedMissionIds
      : [...s.campaign.rewardedMissionIds, mission.id];
    const nextFailedIds = s.campaign.failedMissionIds.filter((id) => id !== mission.id);
    const nextWorldCompleted =
      mission.id.startsWith('mission_') && !s.completedWorldMissionIds.includes(mission.id)
        ? [...s.completedWorldMissionIds, mission.id]
        : s.completedWorldMissionIds;

    const nextCelesteStage = mission.rewards.celesteCareerStageUnlock
      ? Math.max(s.campaign.celesteCareerStage, mission.rewards.celesteCareerStageUnlock)
      : s.campaign.celesteCareerStage;

    const unlockedChapterNumber =
      mission.rewards.unlocksChapter && mission.rewards.unlocksChapter > s.campaign.unlockedChapter
        ? mission.rewards.unlocksChapter
        : null;
    const nextUnlockedChapter = unlockedChapterNumber ?? s.campaign.unlockedChapter;

    const finalOpportunities =
      mission.rewards.businessOpportunity &&
      !nextOpportunities.includes(mission.rewards.businessOpportunity)
        ? [...nextOpportunities, mission.rewards.businessOpportunity]
        : nextOpportunities;

    const historyEntry = createMissionHistoryEntry({
      id: `campaign_${mission.id}`,
      objectiveTitle: mission.title,
      missionTitle: mission.categoryLabel,
      summary: `${choice.consequenceSummary} — ${choice.responseLine}`,
      characterName: mission.playableCharacter,
      category: mission.category === 'main_story' ? 'Story Objective' : 'World Mission',
      district: mission.regionLabel,
      hourOfDay: s.timeOfDay,
      rewardCash: totalCashAwarded,
      rewardReputation: totalRepAwarded,
      choiceLabel: choice.label,
    });
    const nextHistory = appendMissionHistoryEntry(s.missionHistory, historyEntry);
    persistMissionHistory(nextHistory);

    const nextLedger =
      totalCashAwarded > 0
        ? [
            createLedgerEntry(
              'Mission Reward',
              `Campaign: ${mission.title}`,
              totalCashAwarded,
              s.credits + totalCashAwarded + s.bankBalance,
              s.timeOfDay
            ),
            ...s.financialLedger,
          ].slice(0, 35)
        : s.financialLedger;

    try {
      if (!s.audioMuted) {
        soundEngine.playMissionChime();
      }
    } catch {
      // ignore in headless test context
    }

    const consequencesList = [choice.consequenceSummary];
    if (choice.unlocksBusinessOpportunity) {
      consequencesList.push(`Business Opportunity Unlocked: ${choice.unlocksBusinessOpportunity}`);
    }
    if (mission.rewards.celesteCareerStageUnlock) {
      consequencesList.push(`Celeste Morgan Career Stage ${mission.rewards.celesteCareerStageUnlock} Reached`);
    }

    set({
      credits: s.credits + totalCashAwarded,
      reputation: s.reputation + totalRepAwarded,
      financialLedger: nextLedger,
      completedWorldMissionIds: nextWorldCompleted,
      missionHistory: nextHistory,
      celesteRelationshipScore: nextCeleste,
      underworldLoyaltyScore: nextUnderworld,
      communityStandingScore: nextCommunity,
      cooperatedWithInspectorAdrian: nextCoopAdrian,
      activeDialogue: nextResponse,
      campaign: {
        ...s.campaign,
        unlockedChapter: nextUnlockedChapter,
        completedCampaignMissionIds: nextCompletedIds,
        rewardedMissionIds: nextRewardedIds,
        failedMissionIds: nextFailedIds,
        characterRelationships: nextRelationships,
        celesteCareerStage: nextCelesteStage,
        decisionFlags: nextFlags,
        unlockedBusinessOpportunities: finalOpportunities,
        dialogueLog: nextDialogueLog,
        pendingChapterTransition: unlockedChapterNumber ?? s.campaign.pendingChapterTransition,
        activeSession: {
          ...session,
          status: 'completed',
          activeDialogueNodeId: null,
          lastDialogueResponse: nextResponse,
          selectedChoiceIds: nextSelectedChoiceIds,
          rewardGranted: !alreadyRewarded,
          completionSummary: {
            cashAwarded: totalCashAwarded,
            reputationAwarded: totalRepAwarded,
            duplicateRewardPrevented: alreadyRewarded,
            consequencesApplied: consequencesList,
            unlockedChapterNumber,
          },
        },
      },
      missionBanner: alreadyRewarded
        ? `MISSION REPLAY COMPLETE: ${mission.title.toUpperCase()} (REWARD ALREADY CLAIMED)`
        : `MISSION COMPLETE: ${mission.title.toUpperCase()} (+$${totalCashAwarded.toLocaleString()})`,
    });

    void get().saveGameToStorage();
  },

  failActiveCampaignMission: (reason) => {
    const s = get();
    const session = s.campaign.activeSession;
    if (!session || session.status === 'completed' || session.status === 'failed') return;
    const nextFailed = s.campaign.failedMissionIds.includes(session.missionId)
      ? s.campaign.failedMissionIds
      : [...s.campaign.failedMissionIds, session.missionId];
    set({
      campaign: {
        ...s.campaign,
        failedMissionIds: nextFailed,
        activeSession: {
          ...session,
          status: 'failed',
          failReason: reason,
          activeDialogueNodeId: null,
        },
      },
      missionBanner: `MISSION FAILED: ${reason.toUpperCase()}`,
    });
  },

  retryActiveCampaignMission: () => {
    const s = get();
    const session = s.campaign.activeSession;
    if (!session) return;
    const mission = getPlayableCampaignMission(session.missionId);
    if (!mission) return;
    const firstObj = mission.objectives[0];
    set({
      gpsDestination: firstObj ? firstObj.coordinates : null,
      gpsRoute: firstObj
        ? globalGPSManager.calculateRoute(
            s.playerPos,
            firstObj.coordinates,
            s.inVehicle ? 'driving' : 'walking'
          )
        : s.gpsRoute,
      campaign: {
        ...s.campaign,
        activeSession: {
          ...session,
          status: 'in_progress',
          currentObjectiveIndex: 0,
          completedObjectiveIds: [],
          activeDialogueNodeId: null,
          failReason: null,
          timeRemainingSec: typeof mission.timedSeconds === 'number' ? mission.timedSeconds : null,
          attemptCount: session.attemptCount + 1,
          completionSummary: null,
        },
      },
      missionBanner: `RETRYING MISSION: ${mission.title.toUpperCase()} (ATTEMPT #${session.attemptCount + 1})`,
    });
  },

  abandonActiveCampaignMission: () => {
    const s = get();
    if (!s.campaign.activeSession) return;
    set({
      campaign: {
        ...s.campaign,
        activeSession: null,
      },
      missionBanner: 'CAMPAIGN MISSION CLEARED — FREE ROAM RESUMED',
    });
  },

  dismissCampaignCompletionOverlay: () => {
    const s = get();
    if (!s.campaign.activeSession) return;
    set({
      campaign: {
        ...s.campaign,
        activeSession: null,
      },
    });
  },

  dismissChapterTransition: () => {
    const s = get();
    set({
      campaign: {
        ...s.campaign,
        pendingChapterTransition: null,
      },
    });
  },

  tickCampaignMissionTimer: (dtSeconds) => {
    const s = get();
    if (s.screen === 'paused') return;
    const session = s.campaign.activeSession;
    if (!session || session.status !== 'in_progress' || session.timeRemainingSec === null) return;
    const nextSec = Math.max(0, session.timeRemainingSec - dtSeconds);
    if (nextSec <= 0) {
      get().failActiveCampaignMission('Time limit expired before reaching the objective.');
      return;
    }
    set({
      campaign: {
        ...s.campaign,
        activeSession: {
          ...session,
          timeRemainingSec: nextSec,
        },
      },
    });
  },

  advanceMissionStep: () => {
    const state = get();
    const mission = INITIAL_MISSIONS.find((m) => m.id === state.activeMissionId);
    if (!mission) return;

    const completedStep = mission.steps[state.activeStepIndex];
    const nextIndex = state.activeStepIndex + 1;
    if (nextIndex < mission.steps.length) {
      const nextStep = mission.steps[nextIndex];
      const charChanged = nextStep.requiredCharacter !== state.activeCharacter;
      const nextDisplayName = CHARACTER_DISPLAY_NAMES[nextStep.requiredCharacter];
      const stepHistoryEntry = completedStep
        ? createMissionHistoryEntry({
            id: `step_${mission.id}_${completedStep.id}`,
            objectiveTitle: completedStep.title,
            missionTitle: mission.title,
            summary: completedStep.description,
            characterName: completedStep.requiredCharacter,
            category: 'Story Objective',
            district: state.currentDistrict,
            hourOfDay: state.timeOfDay,
            rewardCash: 0,
            rewardReputation: 25,
          })
        : null;
      const nextHistory = stepHistoryEntry
        ? appendMissionHistoryEntry(state.missionHistory, stepHistoryEntry)
        : state.missionHistory;
      if (stepHistoryEntry) persistMissionHistory(nextHistory);

      set({
        activeStepIndex: nextIndex,
        activeCharacter: nextStep.requiredCharacter,
        inVehicle: charChanged ? false : state.inVehicle,
        missionHistory: nextHistory,
        characterTransitionBanner: charChanged
          ? `CINEMATIC HANDOVER · NOW PLAYING AS ${nextDisplayName.toUpperCase()}`
          : `OBJECTIVE UPDATED · ${nextStep.title}`,
        activeDialogue: nextStep.dialogue?.[0] ?? null,
      });
    } else {
      const alreadyDone = state.completedMissionIds.includes(mission.id);
      const updatedCompleted = alreadyDone
        ? state.completedMissionIds
        : [...state.completedMissionIds, mission.id];

      const updatedBuildings =
        mission.unlocksBuildingId && !state.unlockedBuildingIds.includes(mission.unlocksBuildingId)
          ? [...state.unlockedBuildingIds, mission.unlocksBuildingId]
          : state.unlockedBuildingIds;

      const unlockedBldgName = VICE_BAY_BUILDINGS.find(
        (b) => b.id === mission.unlocksBuildingId
      )?.name;

      const finalCharacter =
        mission.playableCharacters.length > 1
          ? 'Phoenix Carter & Celeste Morgan'
          : CHARACTER_DISPLAY_NAMES[completedStep?.requiredCharacter ?? 'phoenix'];

      const completedMissionEntry = createMissionHistoryEntry({
        id: `story_${mission.id}`,
        objectiveTitle: completedStep ? completedStep.title : mission.title,
        missionTitle: mission.title,
        summary: mission.summary,
        characterName: finalCharacter,
        category: 'Story Objective',
        district: state.currentDistrict,
        hourOfDay: state.timeOfDay,
        rewardCash: mission.rewardCredits,
        rewardReputation: mission.rewardReputation,
      });
      const nextHistory = appendMissionHistoryEntry(state.missionHistory, completedMissionEntry);
      persistMissionHistory(nextHistory);

      const nextMission =
        INITIAL_MISSIONS.find((m) => !updatedCompleted.includes(m.id)) || INITIAL_MISSIONS[0];
      const firstStep = nextMission.steps[0];

      set({
        credits: state.credits + mission.rewardCredits,
        reputation: state.reputation + mission.rewardReputation,
        completedMissionIds: updatedCompleted,
        missionHistory: nextHistory,
        unlockedBuildingIds: updatedBuildings,
        activeMissionId: nextMission.id,
        activeStepIndex: 0,
        activeMissionAccepted: false,
        activeCharacter: 'phoenix',
        missionBanner: `MISSION COMPLETE: ${mission.title} (+$${mission.rewardCredits.toLocaleString()})${
          unlockedBldgName ? ` · UNLOCKED ${unlockedBldgName.toUpperCase()}` : ''
        }`,
        characterTransitionBanner: null,
        activeDialogue: null,
      });

      get().saveGameToStorage();
    }
  },

  acceptActiveWorldMission: (missionId) => {
    const s = get();
    const targetMission =
      (missionId ? INITIAL_MISSIONS.find((m) => m.id === missionId) : null) ??
      INITIAL_MISSIONS.find((m) => m.id === s.activeMissionId) ??
      INITIAL_MISSIONS[0];
    const step =
      targetMission.id === s.activeMissionId
        ? targetMission.steps[s.activeStepIndex] ?? targetMission.steps[0]
        : targetMission.steps[0];
    set({
      activeMissionId: targetMission.id,
      activeStepIndex: targetMission.id === s.activeMissionId ? s.activeStepIndex : 0,
      activeMissionAccepted: true,
      activeCharacter: step.requiredCharacter,
      gpsDestination: step.targetPos,
      gpsRoute: globalGPSManager.calculateRoute(
        s.playerPos,
        step.targetPos,
        s.inVehicle ? 'driving' : 'walking'
      ),
      missionBanner: `OBJECTIVE ACCEPTED · ${targetMission.title.toUpperCase()}`,
    });
  },

  selectMission: (missionId) => {
    const mission = INITIAL_MISSIONS.find((m) => m.id === missionId);
    if (!mission) return;
    const step = mission.steps[0];
    set({
      activeMissionId: mission.id,
      activeStepIndex: 0,
      activeMissionAccepted: true,
      activeCharacter: step.requiredCharacter,
      inVehicle: false,
      activeModal: 'none',
      screen: 'playing',
      missionBanner: `MISSION STARTED: ${mission.title}`,
      activeDialogue: null,
    });
    if (typeof document !== 'undefined') {
      document.body.dataset.state = 'playing';
    }
  },

  selectVehicle: (vehicleId) => {
    const s = get();
    const spec = GARAGE_VEHICLES.find((v) => v.id === vehicleId) ?? GARAGE_VEHICLES[0];
    const existingRecord = s.persistentVehicleFleet.find((r) => r.specId === spec.id);
    const restoredDamage = existingRecord?.damage ?? createPristineDamageState();
    const restoredCust =
      s.vehicleCustomizations[spec.id] ??
      existingRecord?.customization ??
      createDefaultCustomization(spec);
    set({
      selectedVehicleId: vehicleId,
      ownedVehicleIds: s.ownedVehicleIds.includes(vehicleId)
        ? s.ownedVehicleIds
        : [...s.ownedVehicleIds, vehicleId],
      activeVehicleDamage: restoredDamage,
      vehicleConditionPercent: getOverallVehicleCondition(restoredDamage),
      vehicleFuelPercent: existingRecord?.fuelPercent ?? 100,
      vehicleCustomizations: {
        ...s.vehicleCustomizations,
        [spec.id]: restoredCust,
      },
      missionBanner: `ACTIVE VEHICLE: ${spec.name.toUpperCase()}`,
    });
  },

  inspectShowroomBay: (bayId) =>
    set({
      inspectingShowroomBayId: bayId,
      activeModal: bayId ? 'showroom_inspect' : 'none',
    }),

  purchaseShowroomVehicle: (bayId) => {
    const s = get();
    const bay = SHOWROOM_DISPLAY_BAYS.find((b) => b.bayId === bayId);
    const spec = bay ? GARAGE_VEHICLES.find((v) => v.id === bay.specId) : null;
    if (!bay || !spec) {
      return { success: false, message: 'Showroom display vehicle not found.' };
    }
    const price = spec.price ?? 85000;
    if (s.ownedVehicleIds.includes(spec.id)) {
      const nextFleet = syncVehicleStateInPersistentFleet(s.persistentVehicleFleet, spec.id, {
        x: bay.exitSpawn.x,
        y: 0,
        z: bay.exitSpawn.z,
        heading: bay.exitSpawn.heading,
        ownedByPlayer: true,
        occupiedByPlayer: false,
      });
      set({
        selectedVehicleId: spec.id,
        persistentVehicleFleet: nextFleet,
        pendingShowroomSpawn: {
          specId: spec.id,
          x: bay.exitSpawn.x,
          z: bay.exitSpawn.z,
          heading: bay.exitSpawn.heading,
          owned: true,
        },
        inspectingShowroomBayId: null,
        activeModal: 'none',
        missionBanner: `${spec.name.toUpperCase()} DELIVERED TO SHOWROOM FORECOURT`,
      });
      return { success: true, message: `${spec.name} brought to the showroom exit.` };
    }

    const totalFunds = s.credits + s.bankBalance;
    if (totalFunds < price) {
      return {
        success: false,
        message: `Insufficient funds ($${totalFunds.toLocaleString()} / $${price.toLocaleString()}).`,
      };
    }

    let nextCredits = s.credits;
    let nextBank = s.bankBalance;
    if (nextCredits >= price) {
      nextCredits -= price;
    } else {
      const rem = price - nextCredits;
      nextCredits = 0;
      nextBank = Math.max(0, nextBank - rem);
    }

    const entry = createLedgerEntry(
      'Shop Purchase',
      `${bay.showroomName} — Purchased ${spec.name} (${spec.category})`,
      -price,
      nextCredits + nextBank,
      s.timeOfDay
    );
    const nextOwned = [...s.ownedVehicleIds, spec.id];
    const nextFleet = syncVehicleStateInPersistentFleet(s.persistentVehicleFleet, spec.id, {
      x: bay.exitSpawn.x,
      y: 0,
      z: bay.exitSpawn.z,
      heading: bay.exitSpawn.heading,
      fuelPercent: 100,
      damage: createPristineDamageState(),
      ownedByPlayer: true,
      occupiedByPlayer: false,
      parkedLocationLabel: `${bay.showroomName} Delivery Bay`,
    });

    set({
      credits: nextCredits,
      bankBalance: nextBank,
      financialLedger: [entry, ...s.financialLedger].slice(0, 40),
      ownedVehicleIds: nextOwned,
      selectedVehicleId: spec.id,
      activeVehicleDamage: createPristineDamageState(),
      vehicleConditionPercent: 100,
      vehicleFuelPercent: 100,
      persistentVehicleFleet: nextFleet,
      pendingShowroomSpawn: {
        specId: spec.id,
        x: bay.exitSpawn.x,
        z: bay.exitSpawn.z,
        heading: bay.exitSpawn.heading,
        owned: true,
      },
      inspectingShowroomBayId: null,
      activeModal: 'none',
      missionBanner: `PURCHASED ${spec.name.toUpperCase()} (-$${price.toLocaleString()})`,
    });
    void get().saveGameToStorage();
    return { success: true, message: `Purchased ${spec.name}! Ready outside the showroom.` };
  },

  testDriveShowroomVehicle: (bayId) => {
    const s = get();
    const bay = SHOWROOM_DISPLAY_BAYS.find((b) => b.bayId === bayId);
    const spec = bay ? GARAGE_VEHICLES.find((v) => v.id === bay.specId) : null;
    if (!bay || !spec) return;
    set({
      selectedVehicleId: spec.id,
      pendingShowroomSpawn: {
        specId: spec.id,
        x: bay.exitSpawn.x,
        z: bay.exitSpawn.z,
        heading: bay.exitSpawn.heading,
        owned: s.ownedVehicleIds.includes(spec.id),
      },
      inspectingShowroomBayId: null,
      activeModal: 'none',
      missionBanner: `TEST DRIVE: ${spec.name.toUpperCase()} READY OUTSIDE`,
    });
  },

  clearPendingShowroomSpawn: () => set({ pendingShowroomSpawn: null }),

  toggleHeadlights: () => set((s) => ({ headlightsOn: !s.headlightsOn })),

  cycleCameraPerspective: () =>
    set((s) => {
      const order: CameraPerspective[] = ['chase', 'far', 'hood', 'cockpit'];
      const next = order[(order.indexOf(s.cameraPerspective) + 1) % order.length];
      return { cameraPerspective: next };
    }),

  setTimeOfDay: (timeOfDay) => set({ timeOfDay: ((timeOfDay % 24) + 24) % 24 }),
  setAutoTimeCycle: (autoTimeCycle) =>
    set((s) => {
      const updated = { ...s, autoTimeCycle };
      saveSettingsFromStoreState(updated);
      return { autoTimeCycle };
    }),
  setTimeProgressionPaused: (timeProgressionPaused) =>
    set((s) => {
      const updated = { ...s, timeProgressionPaused };
      saveSettingsFromStoreState(updated);
      return { timeProgressionPaused };
    }),
  setSeason: (season) => set({ season }),
  setWeather: (weather) => set({ weather }),
  setAutoWeatherCycle: (autoWeatherCycle) =>
    set((s) => {
      saveSettingsFromStoreState({ ...s, autoWeatherCycle });
      return { autoWeatherCycle };
    }),
  setGraphicsPreset: (graphicsPreset) =>
    set((s) => {
      saveSettingsFromStoreState({ ...s, graphicsPreset });
      return { graphicsPreset };
    }),
  setCameraSensitivity: (cameraSensitivity) =>
    set((s) => {
      const clamped = clampSensitivity(cameraSensitivity, 1.0, 0.5, 2.0);
      saveSettingsFromStoreState({ ...s, cameraSensitivity: clamped });
      return { cameraSensitivity: clamped };
    }),
  setVehicleSteeringSensitivity: (vehicleSteeringSensitivity) =>
    set((s) => {
      const clamped = clampSensitivity(vehicleSteeringSensitivity, 1.0, 0.5, 1.8);
      saveSettingsFromStoreState({ ...s, vehicleSteeringSensitivity: clamped });
      return { vehicleSteeringSensitivity: clamped };
    }),
  setInvertCameraY: (invertCameraY) =>
    set((s) => {
      saveSettingsFromStoreState({ ...s, invertCameraY });
      return { invertCameraY };
    }),
  toggleAudioMute: () =>
    set((s) => {
      const nextMuted = !s.audioMuted;
      saveSettingsFromStoreState({ ...s, audioMuted: nextMuted });
      return { audioMuted: nextMuted };
    }),
  setShowTouchControls: (showTouchControls) =>
    set((s) => {
      saveSettingsFromStoreState({ ...s, showTouchControls });
      return { showTouchControls };
    }),
  setDeviceDetectionMode: (deviceDetectionMode) =>
    set((s) => {
      const isMobile =
        deviceDetectionMode === 'auto'
          ? detectDeviceIsMobileViewport()
          : deviceDetectionMode === 'mobile';
      const nextPlatform: PlatformMode = isMobile ? 'mobile' : 'pc';
      saveSettingsFromStoreState({
        ...s,
        deviceDetectionMode,
        selectedPlatform: nextPlatform,
        showTouchControls: isMobile,
      });
      return {
        deviceDetectionMode,
        selectedPlatform: nextPlatform,
        showTouchControls: isMobile,
      };
    }),
  syncAutoDevicePlatform: () =>
    set((s) => {
      if (s.deviceDetectionMode !== 'auto') return s;
      const isMobile = detectDeviceIsMobileViewport();
      const nextPlatform: PlatformMode = isMobile ? 'mobile' : 'pc';
      if (s.selectedPlatform === nextPlatform && s.showTouchControls === isMobile) return s;
      return {
        selectedPlatform: nextPlatform,
        showTouchControls: isMobile,
      };
    }),
  setHudScale: (hudScale) =>
    set((s) => {
      saveSettingsFromStoreState({ ...s, hudScale });
      return { hudScale };
    }),
  setReducedMotion: (reducedMotion) =>
    set((s) => {
      saveSettingsFromStoreState({ ...s, reducedMotion });
      return { reducedMotion };
    }),
  setHighContrastHud: (highContrastHud) =>
    set((s) => {
      saveSettingsFromStoreState({ ...s, highContrastHud });
      return { highContrastHud };
    }),
  setShowFpsCounter: (showFpsCounter) =>
    set((s) => {
      saveSettingsFromStoreState({ ...s, showFpsCounter });
      return { showFpsCounter };
    }),
  toggleMinimapMode: () =>
    set((s) => {
      const nextMode: MinimapMode =
        s.minimapMode === 'north_up' ? 'player_heading' : 'north_up';
      saveSettingsFromStoreState({ ...s, minimapMode: nextMode });
      return { minimapMode: nextMode };
    }),
  setGpsDestination: (dest) =>
    set((s) => {
      const mission =
        INITIAL_MISSIONS.find((m) => m.id === s.activeMissionId) || INITIAL_MISSIONS[0];
      const step = mission.steps[s.activeStepIndex] || mission.steps[0];
      const target = dest || (s.activeMissionAccepted ? step.targetPos : null);
      return {
        gpsDestination: dest,
        gpsRoute: target
          ? globalGPSManager.calculateRoute(
              s.playerPos,
              target,
              s.inVehicle ? 'driving' : 'walking'
            )
          : null,
        missionBanner: dest
          ? `WAYPOINT SET (${Math.round(dest.x)} m, ${Math.round(dest.z)} m)`
          : 'WAYPOINT CLEARED',
      };
    }),
  togglePhysicsDebug: () => set((s) => ({ showPhysicsDebug: !s.showPhysicsDebug })),
  fastTravelTo: (x, z, withVehicle = false) =>
    set((s) => ({
      inVehicle: withVehicle ? s.inVehicle : false,
      pendingTeleportTarget: { x, z, withVehicle },
      activeModal: 'none',
      screen: 'playing',
      missionBanner: `FAST TRAVEL TO (${Math.round(x)} m, ${Math.round(z)} m)`,
    })),
  clearPendingTeleport: () => set({ pendingTeleportTarget: null }),
  clearBanners: () => set({ missionBanner: null, characterTransitionBanner: null }),

  reportOrLogIncident: (params) => {
    const s = get();
    const record = createIncidentRecord({
      ...params,
      coordinates: params.coordinates ?? { x: s.playerPos.x, z: s.playerPos.z },
      gameHour: s.timeOfDay,
      involvedCharacters: params.involvedCharacters ?? ['Phoenix Carter'],
    });
    const nextAttention = Math.min(5, s.law.legalAttentionLevel + record.attentionDelta);
    const repPenalty = record.severity === 'Major' ? 6 : record.severity === 'Moderate' ? 3 : 1;
    const nextTrust = Math.max(0, s.law.communityTrust - repPenalty);
    const nextRepScore = Math.max(0, s.law.publicReputation - repPenalty);

    const nextRestrictions = s.law.legalRestrictions.map((r) => {
      if (
        record.severity === 'Major' &&
        (r.departmentId === record.departmentId || record.departmentId === 'dept_highway_patrol')
      ) {
        return {
          ...r,
          active: true,
          reason: `Temporary hold pending settlement of ${record.title}.`,
        };
      }
      return r;
    });

    const updatedLaw = recalculateLawStateSummary({
      ...s.law,
      legalAttentionLevel: nextAttention,
      communityTrust: nextTrust,
      publicReputation: nextRepScore,
      legalRestrictions: nextRestrictions,
      incidents: [record, ...s.law.incidents].slice(0, 60),
      storyConsequenceNotes: [
        `Logged (${record.departmentName}): ${record.title} — ${record.storyConsequenceSummary}`,
        ...s.law.storyConsequenceNotes,
      ].slice(0, 25),
    });

    const dispatchType: 'police' | 'ambulance' | 'fire_engine' =
      record.incidentType === 'vehicle_incident' && record.severity === 'Major'
        ? 'ambulance'
        : 'police';

    const nextDispatchUnits = updatedLaw.dispatchUnits.map((u) =>
      u.serviceType === dispatchType
        ? {
            ...u,
            status: 'Dispatched' as const,
            assignedLocation: record.locationName,
            lastDispatchTimestamp: record.timestampLabel,
          }
        : u
    );

    set({
      law: {
        ...updatedLaw,
        dispatchUnits: nextDispatchUnits,
      },
      pendingEmergencyDispatch: dispatchType,
      communityStandingScore: nextTrust,
      safetyAlertLevel: Math.min(2, nextAttention),
      campaign: {
        ...s.campaign,
        decisionFlags: {
          ...s.campaign.decisionFlags,
          phase8_legal_status: updatedLaw.legalStatus,
        },
      },
      missionBanner: `${record.departmentName.toUpperCase()}: ${record.title.toUpperCase()}${
        record.fineAmount > 0 ? ` ($${record.fineAmount} CITATION)` : ''
      }`,
    });
  },

  payOutstandingFine: (incidentId) => {
    const s = get();
    const targetIncidents = s.law.incidents.filter((inc) =>
      incidentId
        ? inc.id === incidentId && !inc.finePaid && inc.fineAmount > 0
        : !inc.finePaid && inc.fineAmount > 0
    );
    const totalDue = targetIncidents.reduce((acc, inc) => acc + inc.fineAmount, 0);
    if (totalDue <= 0) {
      return { success: false, message: 'No unpaid citations or fines currently pending.' };
    }
    if (s.credits + s.bankBalance < totalDue) {
      set({
        missionBanner: `INSUFFICIENT FUNDS TO SETTLE FINES ($${totalDue.toLocaleString()})`,
      });
      return {
        success: false,
        message: `Insufficient funds ($${totalDue.toLocaleString()} required).`,
      };
    }

    let nextCredits = s.credits;
    let nextBank = s.bankBalance;
    if (nextCredits >= totalDue) {
      nextCredits -= totalDue;
    } else {
      const rem = totalDue - nextCredits;
      nextCredits = 0;
      nextBank -= rem;
    }

    const paidIds = new Set(targetIncidents.map((i) => i.id));
    const nextIncidents = s.law.incidents.map((inc) =>
      paidIds.has(inc.id)
        ? {
            ...inc,
            finePaid: true,
            investigationStatus: 'Resolved' as const,
          }
        : inc
    );
    const remainingUnpaid = nextIncidents.some((i) => !i.finePaid && i.fineAmount > 0);
    const nextRestrictions = remainingUnpaid
      ? s.law.legalRestrictions
      : s.law.legalRestrictions.map((r) => ({
          ...r,
          active: false,
          reason: 'All citations settled — full civic clearance active.',
        }));

    const nextAttention = remainingUnpaid ? Math.max(1, s.law.legalAttentionLevel - 1) : 0;
    const nextTrust = Math.min(100, s.law.communityTrust + 3);
    const nextPublicRep = Math.min(100, s.law.publicReputation + 4);

    const updatedLaw = recalculateLawStateSummary({
      ...s.law,
      legalAttentionLevel: nextAttention,
      communityTrust: nextTrust,
      publicReputation: nextPublicRep,
      legalRestrictions: nextRestrictions,
      incidents: nextIncidents,
      storyConsequenceNotes: [
        `Settled $${totalDue.toLocaleString()} in municipal citations (${targetIncidents.length} docket item${targetIncidents.length > 1 ? 's' : ''}).`,
        ...s.law.storyConsequenceNotes,
      ].slice(0, 25),
    });

    const entry = createLedgerEntry(
      'Legal Fine',
      incidentId
        ? `Municipal Citation Settlement: ${targetIncidents[0]?.title ?? incidentId}`
        : `Consolidated Fine & Citation Settlement (${targetIncidents.length} items)`,
      -totalDue,
      nextCredits + nextBank,
      s.timeOfDay
    );

    set({
      credits: nextCredits,
      bankBalance: nextBank,
      financialLedger: [entry, ...s.financialLedger].slice(0, 40),
      law: updatedLaw,
      communityStandingScore: nextTrust,
      safetyAlertLevel: Math.min(2, nextAttention),
      campaign: {
        ...s.campaign,
        characterRelationships: {
          ...s.campaign.characterRelationships,
          adrian: Math.min(100, s.campaign.characterRelationships.adrian + 2),
        },
        decisionFlags: {
          ...s.campaign.decisionFlags,
          phase8_legal_status: updatedLaw.legalStatus,
        },
      },
      missionBanner: `FINES SETTLED (-$${totalDue.toLocaleString()}) · LEGAL STATUS: ${updatedLaw.legalStatus.toUpperCase()}`,
    });

    return {
      success: true,
      message: `Paid $${totalDue.toLocaleString()} and updated legal status to ${updatedLaw.legalStatus}.`,
    };
  },

  scheduleLegalAppointment: (courtId, purpose) => {
    const s = get();
    const court = ISLAND_COURTHOUSES.find((c) => c.id === courtId) ?? ISLAND_COURTHOUSES[0];
    const nextAppt = {
      id: `appt_${Date.now().toString(36)}`,
      courtId: court.id,
      courtName: court.name,
      purpose,
      scheduledSlotLabel: `Confirmed Session · ${formatGameHourLabel((s.timeOfDay + 2) % 24)}`,
      status: 'Scheduled' as const,
    };
    set({
      law: {
        ...s.law,
        courtAppointments: [nextAppt, ...s.law.courtAppointments].slice(0, 20),
      },
      missionBanner: `COURT APPOINTMENT BOOKED: ${court.name.toUpperCase()}`,
    });
  },

  attendCourtHearing: (outcome) => {
    const s = get();
    const openFines = s.law.outstandingFines;
    let nextCredits = s.credits;
    let nextBank = s.bankBalance;
    let nextLedger = s.financialLedger;
    let nextTrust = s.law.communityTrust;
    let nextPublicRep = s.law.publicReputation;
    let nextAdrian = s.campaign.characterRelationships.adrian;
    let settlementCost = 0;
    let outcomeSummary = '';

    if (outcome === 'restitution_settlement') {
      settlementCost = Math.max(0, Math.round(openFines * 0.75));
      if (s.credits + s.bankBalance < settlementCost) {
        return {
          success: false,
          message: `Need $${settlementCost.toLocaleString()} for negotiated court restitution.`,
        };
      }
      if (settlementCost > 0) {
        if (nextCredits >= settlementCost) nextCredits -= settlementCost;
        else {
          const rem = settlementCost - nextCredits;
          nextCredits = 0;
          nextBank -= rem;
        }
        nextLedger = [
          createLedgerEntry(
            'Legal Fine',
            'Municipal Court Negotiated Restitution Settlement (25% Prompt-Compliance Reduction)',
            -settlementCost,
            nextCredits + nextBank,
            s.timeOfDay
          ),
          ...s.financialLedger,
        ].slice(0, 40);
      }
      nextTrust = Math.min(100, nextTrust + 5);
      nextPublicRep = Math.min(100, nextPublicRep + 6);
      nextAdrian = Math.min(100, nextAdrian + 4);
      outcomeSummary = `Restitution hearing concluded smoothly (-$${settlementCost.toLocaleString()}).`;
    } else if (outcome === 'civic_defense') {
      const strongStanding = s.law.communityTrust >= 60 || s.cooperatedWithInspectorAdrian;
      if (strongStanding) {
        nextTrust = Math.min(100, nextTrust + 6);
        nextPublicRep = Math.min(100, nextPublicRep + 5);
        nextAdrian = Math.min(100, nextAdrian + 5);
        outcomeSummary =
          'Magistrate dismissed disputed penalties citing corroborated witnesses & clean civic reputation.';
      } else {
        settlementCost = Math.round(openFines * 0.5);
        if (settlementCost > 0 && nextCredits + nextBank >= settlementCost) {
          if (nextCredits >= settlementCost) nextCredits -= settlementCost;
          else {
            const rem = settlementCost - nextCredits;
            nextCredits = 0;
            nextBank -= rem;
          }
          nextLedger = [
            createLedgerEntry(
              'Legal Fine',
              'Court Partial Assessment After Evidentiary Review',
              -settlementCost,
              nextCredits + nextBank,
              s.timeOfDay
            ),
            ...s.financialLedger,
          ].slice(0, 40);
        }
        outcomeSummary = 'Court reduced fines by 50% after reviewing evidence and witness logs.';
      }
    } else {
      // community_order
      nextTrust = Math.min(100, nextTrust + 7);
      nextPublicRep = Math.min(100, nextPublicRep + 6);
      nextAdrian = Math.min(100, nextAdrian + 3);
      outcomeSummary =
        'Court approved Civic Community Service resolution — citations cleared with restorative credit.';
    }

    const nextIncidents = s.law.incidents.map((inc) =>
      inc.investigationStatus !== 'Resolved'
        ? {
            ...inc,
            finePaid: true,
            investigationStatus: 'Resolved' as const,
          }
        : inc
    );
    const nextAppts = s.law.courtAppointments.map((a) => ({
      ...a,
      status: 'Completed' as const,
    }));
    const nextRestrictions = s.law.legalRestrictions.map((r) => ({
      ...r,
      active: false,
      reason: 'Cleared following Municipal Court hearing outcome.',
    }));

    const updatedLaw = recalculateLawStateSummary({
      ...s.law,
      legalAttentionLevel: 0,
      communityTrust: nextTrust,
      publicReputation: nextPublicRep,
      completedCommunityServiceShifts:
        s.law.completedCommunityServiceShifts + (outcome === 'community_order' ? 1 : 0),
      legalRestrictions: nextRestrictions,
      incidents: nextIncidents,
      courtAppointments: nextAppts,
      storyConsequenceNotes: [outcomeSummary, ...s.law.storyConsequenceNotes].slice(0, 25),
    });

    set({
      credits: nextCredits,
      bankBalance: nextBank,
      financialLedger: nextLedger,
      law: updatedLaw,
      safetyAlertLevel: 0,
      communityStandingScore: nextTrust,
      reputation: s.reputation + 15,
      cooperatedWithInspectorAdrian: outcome !== 'civic_defense' ? s.cooperatedWithInspectorAdrian : true,
      campaign: {
        ...s.campaign,
        characterRelationships: {
          ...s.campaign.characterRelationships,
          adrian: nextAdrian,
        },
        decisionFlags: {
          ...s.campaign.decisionFlags,
          phase8_legal_status: updatedLaw.legalStatus,
          court_hearing_completed: 'yes',
        },
      },
      activeDialogue: {
        speaker: 'Magistrate Evelyn Brooks (Vice Bay Municipal Court)',
        line: outcomeSummary,
      },
      missionBanner: `COURT HEARING COMPLETE · STATUS: ${updatedLaw.legalStatus.toUpperCase()}`,
    });

    return { success: true, message: outcomeSummary };
  },

  completeCommunityServiceShift: () => {
    const s = get();
    const stipend = 150;
    const nextCredits = s.credits + stipend;
    const nextTrust = Math.min(100, s.law.communityTrust + 5);
    const nextPublicRep = Math.min(100, s.law.publicReputation + 5);
    const nextAttention = Math.max(0, s.law.legalAttentionLevel - 1);

    // Also resolve oldest unpaid minor/moderate citation via restorative service
    let clearedOne = false;
    const nextIncidents = s.law.incidents.map((inc) => {
      if (!clearedOne && !inc.finePaid && inc.severity !== 'Major') {
        clearedOne = true;
        return { ...inc, finePaid: true, investigationStatus: 'Resolved' as const };
      }
      return inc;
    });

    const updatedLaw = recalculateLawStateSummary({
      ...s.law,
      legalAttentionLevel: nextAttention,
      communityTrust: nextTrust,
      publicReputation: nextPublicRep,
      completedCommunityServiceShifts: s.law.completedCommunityServiceShifts + 1,
      incidents: nextIncidents,
      storyConsequenceNotes: [
        `Completed Civic Community Service shift in Bayview Park & Ocean Drive (+$${stipend} civic stipend).`,
        ...s.law.storyConsequenceNotes,
      ].slice(0, 25),
    });

    const entry = createLedgerEntry(
      'Civic Service',
      'Vice Bay Civic Community Service & Park Restoration Stipend',
      stipend,
      nextCredits + s.bankBalance,
      s.timeOfDay
    );

    set({
      credits: nextCredits,
      financialLedger: [entry, ...s.financialLedger].slice(0, 40),
      law: updatedLaw,
      safetyAlertLevel: Math.min(2, nextAttention),
      communityStandingScore: nextTrust,
      reputation: s.reputation + 12,
      campaign: {
        ...s.campaign,
        decisionFlags: {
          ...s.campaign.decisionFlags,
          phase8_legal_status: updatedLaw.legalStatus,
        },
      },
      missionBanner: `COMMUNITY SERVICE COMPLETE (+$${stipend} · TRUST ${nextTrust}% · ${updatedLaw.legalStatus.toUpperCase()})`,
    });
  },

  clearLocalAlertViaStationInteraction: () => {
    const s = get();
    const nextAttention = s.law.outstandingFines > 0 ? 1 : 0;
    const updatedLaw = recalculateLawStateSummary({
      ...s.law,
      legalAttentionLevel: nextAttention,
      officerInteractionsCount: s.law.officerInteractionsCount + 1,
    });
    set({
      law: updatedLaw,
      safetyAlertLevel: 0,
      missionBanner: `PRECINCT CHECK-IN COMPLETE · STATUS: ${updatedLaw.legalStatus.toUpperCase()}`,
    });
  },

  speakWithPoliceOfficer: (officerId) => {
    const s = get();
    const officer =
      POLICE_OFFICER_NPCS.find((o) => o.id === officerId) ?? POLICE_OFFICER_NPCS[0];
    const line = getOfficerContextDialogue(officer, s.law, s.timeOfDay, s.weather);
    const nextTrust = Math.min(100, s.law.communityTrust + 1);
    set({
      law: {
        ...s.law,
        communityTrust: nextTrust,
        officerInteractionsCount: s.law.officerInteractionsCount + 1,
      },
      communityStandingScore: nextTrust,
      activeDialogue: {
        speaker: `${officer.name} (${officer.rank} · ${officer.badgeNumber})`,
        line,
      },
      missionBanner: `SPOKE WITH ${officer.name.toUpperCase()} (${officer.stationName.toUpperCase()})`,
    });
  },

  dispatchEmergencyResponse: (serviceType, locationName) => {
    const s = get();
    const loc = locationName || s.currentDistrict || 'Ocean Drive Promenade';
    const timeLabel = formatGameHourLabel(s.timeOfDay);
    const nextUnits = s.law.dispatchUnits.map((u) =>
      u.serviceType === serviceType
        ? {
            ...u,
            status: 'Dispatched' as const,
            assignedLocation: loc,
            lastDispatchTimestamp: timeLabel,
          }
        : u
    );
    const serviceLabel =
      serviceType === 'ambulance'
        ? 'EMS Medic-12 Ambulance'
        : serviceType === 'fire_engine'
          ? 'Fire Station #1 Engine-1 Rescue'
          : 'Vice Bay PD Unit-101 Patrol';

    set({
      law: {
        ...s.law,
        dispatchUnits: nextUnits,
        storyConsequenceNotes: [
          `Emergency Dispatch (${timeLabel}): ${serviceLabel} routed to ${loc}.`,
          ...s.law.storyConsequenceNotes,
        ].slice(0, 25),
      },
      pendingEmergencyDispatch: serviceType,
      missionBanner: `DISPATCHED ${serviceLabel.toUpperCase()} → ${loc.toUpperCase()} (SIGNAL PREEMPTION ACTIVE)`,
    });
  },

  clearPendingEmergencyDispatch: () => set({ pendingEmergencyDispatch: null }),

  createMultiplayerSession: async (sessionId, sessionName) => {
    await globalMultiplayerCoordinator.createSession(sessionId, sessionName);
    const snap = globalMultiplayerCoordinator.getCurrentSnapshot();
    set((s) => ({
      multiplayer: {
        ...s.multiplayer,
        ...snap,
        activeClaimedVehicleId: null,
        lastActionNotice: `Created Prototype Session ${snap.sessionId} (Simulated Local Host).`,
      },
      missionBanner: `MULTIPLAYER PROTOTYPE HOSTED: ${snap.sessionId} (SIMULATED LOCAL TRANSPORT)`,
    }));
  },

  joinMultiplayerSession: async (sessionId) => {
    await globalMultiplayerCoordinator.joinSession(sessionId);
    const snap = globalMultiplayerCoordinator.getCurrentSnapshot();
    set((s) => ({
      multiplayer: {
        ...s.multiplayer,
        ...snap,
        activeClaimedVehicleId: null,
        lastActionNotice: `Joined Prototype Session ${snap.sessionId} via local BroadcastChannel.`,
      },
      missionBanner: `JOINED MULTIPLAYER PROTOTYPE: ${snap.sessionId} (SIMULATED LOCAL TRANSPORT)`,
    }));
  },

  leaveMultiplayerSession: () => {
    globalMultiplayerCoordinator.leaveSession('Returned to Single Player');
    const snap = globalMultiplayerCoordinator.getCurrentSnapshot();
    set((s) => ({
      multiplayer: {
        ...s.multiplayer,
        ...snap,
        activeClaimedVehicleId: null,
        lastActionNotice: 'Disconnected cleanly. Single-player mode active.',
      },
      missionBanner: 'EXITED MULTIPLAYER PROTOTYPE — SINGLE-PLAYER MODE ACTIVE',
    }));
  },

  simulateMultiplayerDisconnect: () => {
    globalMultiplayerCoordinator.simulateDisconnect();
    const snap = globalMultiplayerCoordinator.getCurrentSnapshot();
    set((s) => ({
      multiplayer: {
        ...s.multiplayer,
        ...snap,
        lastActionNotice: 'Simulated network drop active. Click Reconnect to restore state.',
      },
      missionBanner: 'MULTIPLAYER PROTOTYPE DISCONNECTED — READY TO RECONNECT',
    }));
  },

  reconnectMultiplayerSession: async () => {
    const ok = await globalMultiplayerCoordinator.reconnectSession();
    const snap = globalMultiplayerCoordinator.getCurrentSnapshot();
    set((s) => ({
      multiplayer: {
        ...s.multiplayer,
        ...snap,
        lastActionNotice: ok
          ? `Reconnected to ${snap.sessionId} and reconciled authoritative snapshot.`
          : 'No prior session available to reconnect.',
      },
      missionBanner: ok
        ? `RECONNECTED TO ${snap.sessionId} (STATE RECONCILED)`
        : s.missionBanner,
    }));
  },

  updateMultiplayerIdentity: (patch) => {
    globalMultiplayerCoordinator.updateLocalIdentity(patch);
    const updated = globalMultiplayerCoordinator.getLocalIdentity();
    set((s) => ({
      multiplayer: {
        ...s.multiplayer,
        localIdentity: updated,
      },
    }));
  },

  updateMultiplayerConfig: (patch) => {
    globalMultiplayerCoordinator.updateConfig(patch);
    const updated = globalMultiplayerCoordinator.getConfig();
    set((s) => ({
      multiplayer: {
        ...s.multiplayer,
        config: updated,
      },
    }));
  },

  claimSharedMultiplayerVehicle: (vehicleInstanceId) => {
    const s = get();
    const currentVeh = s.multiplayer.sharedVehicles.find(
      (v) => v.vehicleInstanceId === vehicleInstanceId
    );
    globalMultiplayerCoordinator.requestVehicleClaim(
      vehicleInstanceId,
      currentVeh?.revision
    );
    set((prev) => ({
      multiplayer: {
        ...prev.multiplayer,
        activeClaimedVehicleId:
          !currentVeh?.driverPlayerId ||
          currentVeh.driverPlayerId === prev.multiplayer.localIdentity.playerId
            ? vehicleInstanceId
            : prev.multiplayer.activeClaimedVehicleId,
      },
    }));
  },

  releaseSharedMultiplayerVehicle: (vehicleInstanceId) => {
    const s = get();
    const targetId = vehicleInstanceId ?? s.multiplayer.activeClaimedVehicleId;
    if (!targetId) return;
    globalMultiplayerCoordinator.releaseVehicleClaim(targetId);
    set((prev) => ({
      multiplayer: {
        ...prev.multiplayer,
        activeClaimedVehicleId:
          prev.multiplayer.activeClaimedVehicleId === targetId
            ? null
            : prev.multiplayer.activeClaimedVehicleId,
        lastActionNotice: `Released vehicle lock on ${targetId}.`,
      },
    }));
  },

  claimSharedCoopReward: (rewardEventId, creditsDelta, label) => {
    globalMultiplayerCoordinator.requestCoopReward(rewardEventId, creditsDelta, label);
  },

  sendMultiplayerWorldInteraction: (locationName, actionLabel) => {
    globalMultiplayerCoordinator.broadcastWorldInteraction(locationName, actionLabel);
    set((s) => ({
      multiplayer: {
        ...s.multiplayer,
        lastActionNotice: `Sent interaction "${actionLabel}" at ${locationName}.`,
      },
    }));
  },

  syncMultiplayerRuntimeSnapshot: (snap) => {
    set((s) => {
      const stillOwnsVehicle =
        s.multiplayer.activeClaimedVehicleId &&
        snap.sharedVehicles.some(
          (v) =>
            v.vehicleInstanceId === s.multiplayer.activeClaimedVehicleId &&
            v.driverPlayerId === snap.localIdentity.playerId
        );
      return {
        multiplayer: {
          ...s.multiplayer,
          ...snap,
          activeClaimedVehicleId: stillOwnsVehicle
            ? s.multiplayer.activeClaimedVehicleId
            : null,
        },
      };
    });
  },

  handleMultiplayerActionResult: (feedback) => {
    set((s) => {
      if (feedback.actionType === 'reward:claim') {
        if (feedback.accepted && feedback.rewardCreditsAwarded && feedback.rewardCreditsAwarded > 0) {
          const nextCredits = s.credits + feedback.rewardCreditsAwarded;
          const entry = createLedgerEntry(
            'Civic Service',
            `Co-Op Rendezvous Bonus (${feedback.reason})`,
            feedback.rewardCreditsAwarded,
            nextCredits + s.bankBalance,
            s.timeOfDay
          );
          return {
            credits: nextCredits,
            financialLedger: [entry, ...s.financialLedger].slice(0, 40),
            multiplayer: {
              ...s.multiplayer,
              lastActionNotice: `Co-op bonus granted (+$${feedback.rewardCreditsAwarded}).`,
            },
            missionBanner: `CO-OP RENDEZVOUS BONUS (+$${feedback.rewardCreditsAwarded})`,
          };
        }
        return {
          multiplayer: {
            ...s.multiplayer,
            lastActionNotice: `Authoritative validation: ${feedback.reason}`,
          },
        };
      }

      // vehicle:claim result
      return {
        multiplayer: {
          ...s.multiplayer,
          lastActionNotice: feedback.accepted
            ? feedback.reason
            : `Vehicle conflict resolved: ${feedback.reason}`,
        },
      };
    });
  },

  saveGameToStorage: async () => {
    const s = get();
    set({ saveStatus: 'saving' });
    try {
      savePhase6EconomySnapshot({
        bankBalance: s.bankBalance,
        financialLedger: s.financialLedger,
        ownedPropertyIds: s.ownedPropertyIds,
        ownedBusinessIds: s.ownedBusinessIds,
        viewedPropertyIds: s.viewedPropertyIds,
        preferredResidenceId: s.preferredResidenceId,
        propertyPurchaseHistory: s.propertyPurchaseHistory,
        propertyInteriorCustomizations: s.propertyInteriorCustomizations,
        rentalAgreements: s.rentalAgreements,
        commercialOperations: s.commercialOperations,
        activeOutfitId: s.activeOutfitId,
        storedPersonalItemIds: s.storedPersonalItemIds,
        economicDayNumber: s.economicDayNumber,
        lastEconomicSettlementDay: s.lastEconomicSettlementDay,
      });

      savePhase7CampaignSnapshot({
        unlockedChapter: s.campaign.unlockedChapter,
        completedCampaignMissionIds: s.campaign.completedCampaignMissionIds,
        rewardedMissionIds: s.campaign.rewardedMissionIds,
        failedMissionIds: s.campaign.failedMissionIds,
        characterRelationships: s.campaign.characterRelationships,
        celesteCareerStage: s.campaign.celesteCareerStage,
        decisionFlags: s.campaign.decisionFlags,
        unlockedBusinessOpportunities: s.campaign.unlockedBusinessOpportunities,
        dialogueLog: s.campaign.dialogueLog,
        activeSession: s.campaign.activeSession,
        completedWorldMissionIds: s.completedWorldMissionIds,
        celesteRelationshipScore: s.celesteRelationshipScore,
        underworldLoyaltyScore: s.underworldLoyaltyScore,
        communityStandingScore: s.communityStandingScore,
        cooperatedWithInspectorAdrian: s.cooperatedWithInspectorAdrian,
      });

      savePhase8LawSnapshot(s.law);
      saveCharacterCustomisationState(s.characterCustomisation);

      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(
            'urbanverse_mega_npc_deltas_v1',
            JSON.stringify(s.megaNpcDeltas.slice(0, 400))
          );
          localStorage.setItem(
            WILDLIFE_DELTAS_STORAGE_KEY,
            JSON.stringify(s.wildlifeDeltas.slice(0, 400))
          );
          getUrbanverseNpcEcosystem().saveToLocalStorage();
          getWorldEconomyEcosystem().saveToLocalStorage();
          getWorldEcosystemPhase106To110().saveToLocalStorage();
          getWorldEcosystemPhase111To115().saveToLocalStorage();
          getWorldEcosystemPhase116To120().saveToLocalStorage();
          getWorldExpansionPhase121To130().saveToLocalStorage();
        }
      } catch {
        // ignore storage quota / privacy errors
      }

      const nextRevision = s.saveRevision + 1;
      const firestoreWeather = s.weather === 'snow' ? 'storm' : s.weather;
      const result = await firebaseManager.savePlayerProgress({
        uid: s.authUserUid || 'guest',
        displayName: s.authDisplayName,
        selectedPlatform: s.selectedPlatform,
        credits: s.credits,
        reputation: s.reputation,
        activeMissionId: s.activeMissionId,
        activeStepIndex: s.activeStepIndex,
        completedMissionIds: s.completedMissionIds,
        unlockedBuildingIds: s.unlockedBuildingIds,
        ownedVehicleIds: s.ownedVehicleIds,
        selectedVehicleId: s.selectedVehicleId,
        timeOfDay: s.timeOfDay,
        weather: firestoreWeather,
        graphicsPreset: s.graphicsPreset,
        spawnX: s.playerPos.x,
        spawnZ: s.playerPos.z,
        saveRevision: nextRevision,
      });

      set({
        saveRevision: result.revision,
        saveStatus: result.mode === 'cloud' ? 'saved_cloud' : 'saved_local',
        missionBanner:
          result.mode === 'cloud'
            ? `CLOUD SAVE SYNCED (REV #${result.revision})`
            : 'PROGRESS SAVED LOCALLY (GUEST MODE)',
      });
    } catch {
      set({
        saveStatus: 'error',
        missionBanner: 'CLOUD SYNC OFFLINE — PROGRESS CACHED LOCALLY',
      });
    }
  },

  loadGameFromStorage: async () => {
    try {
      const data = await firebaseManager.loadPlayerProgress();
      const phase6Snap = loadPhase6EconomySnapshot();
      const phase7Snap = loadPhase7CampaignSnapshot();
      const phase8Snap = loadPhase8LawSnapshot();
      let savedInventory: string[] = [];
      let savedMegaDeltas: MegaNPCPersistentDelta[] = [];
      let savedWildlifeDeltas: WildlifePersistentDelta[] = [];
      try {
        if (typeof localStorage !== 'undefined') {
          const rawInv = localStorage.getItem('urbanverse_inventory_v1');
          if (rawInv) {
            const parsedInv = JSON.parse(rawInv);
            if (
              Array.isArray(parsedInv) &&
              parsedInv.every((item) => typeof item === 'string' && item.length <= 120)
            ) {
              savedInventory = parsedInv.slice(0, 200);
            }
          }
          const rawDeltas = localStorage.getItem('urbanverse_mega_npc_deltas_v1');
          if (rawDeltas) {
            const parsedDeltas = JSON.parse(rawDeltas);
            if (Array.isArray(parsedDeltas)) {
              savedMegaDeltas = parsedDeltas
                .filter(
                  (d): d is MegaNPCPersistentDelta =>
                    Boolean(d) &&
                    typeof d === 'object' &&
                    typeof d.npcIndex === 'number' &&
                    Number.isFinite(d.npcIndex) &&
                    typeof d.interactionCount === 'number' &&
                    typeof d.relationshipDelta === 'number' &&
                    typeof d.lastSpokenHour === 'number'
                )
                .slice(0, 400);
            }
          }
          const rawWild = localStorage.getItem(WILDLIFE_DELTAS_STORAGE_KEY);
          if (rawWild) {
            const parsedWild = JSON.parse(rawWild);
            if (Array.isArray(parsedWild)) {
              savedWildlifeDeltas = parsedWild
                .filter(
                  (d): d is WildlifePersistentDelta =>
                    Boolean(d) &&
                    typeof d === 'object' &&
                    typeof d.animalIndex === 'number' &&
                    Number.isFinite(d.animalIndex) &&
                    typeof d.persistentId === 'string' &&
                    typeof d.speciesId === 'string' &&
                    typeof d.interactionCount === 'number'
                )
                .slice(0, 400);
            }
          }
        }
      } catch {
        // ignore corrupted snapshot
      }
      if (
        !data &&
        !phase6Snap &&
        !phase7Snap &&
        !phase8Snap &&
        savedMegaDeltas.length === 0 &&
        savedWildlifeDeltas.length === 0
      ) {
        return false;
      }
      const mission =
        INITIAL_MISSIONS.find((m) => m.id === data?.activeMissionId) || INITIAL_MISSIONS[0];
      const stepIdx = Math.min(data?.activeStepIndex || 0, mission.steps.length - 1);
      const step = mission.steps[stepIdx];
      const hasSpawn = typeof data?.spawnX === 'number' && typeof data?.spawnZ === 'number';
      const restoredCampaign: CampaignProgressState = phase7Snap
        ? {
            unlockedChapter: phase7Snap.unlockedChapter,
            completedCampaignMissionIds: phase7Snap.completedCampaignMissionIds,
            rewardedMissionIds: phase7Snap.rewardedMissionIds,
            failedMissionIds: phase7Snap.failedMissionIds,
            characterRelationships: phase7Snap.characterRelationships,
            celesteCareerStage: phase7Snap.celesteCareerStage,
            decisionFlags: phase7Snap.decisionFlags,
            unlockedBusinessOpportunities: phase7Snap.unlockedBusinessOpportunities,
            dialogueLog: phase7Snap.dialogueLog,
            activeSession: phase7Snap.activeSession,
            pendingChapterTransition: null,
          }
        : get().campaign;

      set({
        selectedPlatform: data?.selectedPlatform ?? get().selectedPlatform,
        showTouchControls: (data?.selectedPlatform ?? get().selectedPlatform) === 'mobile',
        credits: data?.credits ?? get().credits,
        reputation: data?.reputation ?? get().reputation,
        bankBalance: phase6Snap ? phase6Snap.bankBalance : get().bankBalance,
        financialLedger: phase6Snap ? phase6Snap.financialLedger : get().financialLedger,
        ownedPropertyIds: phase6Snap ? phase6Snap.ownedPropertyIds : get().ownedPropertyIds,
        ownedBusinessIds: phase6Snap ? phase6Snap.ownedBusinessIds : get().ownedBusinessIds,
        viewedPropertyIds: phase6Snap ? phase6Snap.viewedPropertyIds : get().viewedPropertyIds,
        preferredResidenceId: phase6Snap
          ? phase6Snap.preferredResidenceId
          : get().preferredResidenceId,
        propertyPurchaseHistory: phase6Snap
          ? phase6Snap.propertyPurchaseHistory
          : get().propertyPurchaseHistory,
        propertyInteriorCustomizations: phase6Snap
          ? phase6Snap.propertyInteriorCustomizations
          : get().propertyInteriorCustomizations,
        rentalAgreements: phase6Snap ? phase6Snap.rentalAgreements : get().rentalAgreements,
        commercialOperations: phase6Snap
          ? phase6Snap.commercialOperations
          : get().commercialOperations,
        activeOutfitId: phase6Snap ? phase6Snap.activeOutfitId : get().activeOutfitId,
        characterCustomisation: loadCharacterCustomisationState(),
        storedPersonalItemIds: phase6Snap
          ? phase6Snap.storedPersonalItemIds
          : get().storedPersonalItemIds,
        economicDayNumber: phase6Snap ? phase6Snap.economicDayNumber : get().economicDayNumber,
        lastEconomicSettlementDay: phase6Snap
          ? phase6Snap.lastEconomicSettlementDay
          : get().lastEconomicSettlementDay,
        completedWorldMissionIds: phase7Snap
          ? phase7Snap.completedWorldMissionIds
          : get().completedWorldMissionIds,
        celesteRelationshipScore: phase7Snap
          ? phase7Snap.celesteRelationshipScore
          : get().celesteRelationshipScore,
        underworldLoyaltyScore: phase7Snap
          ? phase7Snap.underworldLoyaltyScore
          : get().underworldLoyaltyScore,
        communityStandingScore: phase7Snap
          ? phase7Snap.communityStandingScore
          : get().communityStandingScore,
        cooperatedWithInspectorAdrian: phase7Snap
          ? phase7Snap.cooperatedWithInspectorAdrian
          : get().cooperatedWithInspectorAdrian,
        campaign: restoredCampaign,
        law: phase8Snap ?? get().law,
        purchasedItemIds: savedInventory.length > 0 ? savedInventory : get().purchasedItemIds,
        activeMissionId: mission.id,
        activeStepIndex: stepIdx,
        activeCharacter: step.requiredCharacter,
        playerPos: hasSpawn
          ? { x: data!.spawnX as number, y: 0, z: data!.spawnZ as number }
          : get().playerPos,
        pendingTeleportTarget: hasSpawn
          ? { x: data!.spawnX as number, z: data!.spawnZ as number, withVehicle: false }
          : null,
        activeDialogue: null,
        activeConversationNpcId: null,
        completedMissionIds: Array.isArray(data?.completedMissionIds)
          ? data!.completedMissionIds
          : get().completedMissionIds,
        missionHistory: loadMissionHistory(),
        unlockedBuildingIds: Array.isArray(data?.unlockedBuildingIds)
          ? data!.unlockedBuildingIds
          : INITIAL_UNLOCKED_BUILDINGS,
        ownedVehicleIds: Array.isArray(data?.ownedVehicleIds)
          ? data!.ownedVehicleIds
          : [...DEFAULT_STARTER_OWNED_VEHICLE_IDS],
        selectedVehicleId: data?.selectedVehicleId ?? GARAGE_VEHICLES[0].id,
        timeOfDay: typeof data?.timeOfDay === 'number' ? data.timeOfDay : 15.5,
        weather: data?.weather ?? 'clear',
        graphicsPreset: data?.graphicsPreset ?? 'High',
        saveRevision: typeof data?.saveRevision === 'number' ? data.saveRevision : 1,
        megaNpcDeltas: savedMegaDeltas.length > 0 ? savedMegaDeltas : get().megaNpcDeltas,
        wildlifeDeltas:
          savedWildlifeDeltas.length > 0 ? savedWildlifeDeltas : get().wildlifeDeltas,
        missionBanner: `LOADED SAVED WORLD STATE (REV #${data?.saveRevision ?? 1})`,
      });
      getUrbanverseNpcEcosystem().loadFromLocalStorageOnce();
      getWorldEconomyEcosystem().loadFromLocalStorageOnce();
      getWorldEcosystemPhase106To110().loadFromLocalStorageOnce();
      getWorldEcosystemPhase111To115().loadFromLocalStorageOnce();
      getWorldEcosystemPhase116To120().loadFromLocalStorageOnce();
      getWorldExpansionPhase121To130().loadFromLocalStorageOnce();
      return true;
    } catch {
      return false;
    }
  },

  setWantedTelemetry: (data) =>
    set({
      wantedLevel: data.wantedLevel,
      wantedStatus: data.wantedStatus,
      wantedEvadeProgress: data.wantedEvadeProgress,
      wantedReason: data.wantedReason,
      activePursuitCruisers: data.activePursuitCruisers,
      wantedBustProgress: data.wantedBustProgress,
      policeBlips: data.policeBlips,
    }),

  resolvePoliceBust: (fineAmount, reason, stars) =>
    set((state) => {
      const actualFine = Math.max(0, Math.min(state.credits, Math.round(fineAmount)));
      return {
        credits: Math.max(0, state.credits - actualFine),
        wantedLastFine: actualFine,
        wantedStatus: 'busted',
        wantedReason: reason,
        wantedLevel: stars,
        wantedBustProgress: 1,
        missionBanner: `BUSTED — ${reason} (${stars}★) • FINE $${actualFine.toLocaleString()}`,
      };
    }),

  notifyPoliceEscaped: () =>
    set({
      wantedLevel: 0,
      wantedStatus: 'clear',
      wantedEvadeProgress: 0,
      wantedReason: '',
      activePursuitCruisers: 0,
      wantedBustProgress: 0,
      missionBanner: 'ESCAPED — WANTED LEVEL CLEARED',
    }),

  clearWantedState: () =>
    set({
      wantedLevel: 0,
      wantedStatus: 'clear',
      wantedEvadeProgress: 0,
      wantedReason: '',
      activePursuitCruisers: 0,
      wantedBustProgress: 0,
      policeBlips: [],
      safetyAlertLevel: 0,
    }),
}));

globalMultiplayerCoordinator.onSnapshotChange((snap) => {
  useGameStore.getState().syncMultiplayerRuntimeSnapshot(snap);
});

globalMultiplayerCoordinator.onActionResult((feedback) => {
  useGameStore.getState().handleMultiplayerActionResult(feedback);
});
