export type GameScreenState =
  | 'startup'
  | 'platform_select'
  | 'title'
  | 'loading'
  | 'playing'
  | 'paused'
  | 'gameover';

export type PlatformMode = 'mobile' | 'pc';
export type DeviceDetectionMode = 'auto' | 'mobile' | 'pc';
export type HudScale = 'compact' | 'standard' | 'large';

export type ModalTab =
  | 'none'
  | 'map'
  | 'missions'
  | 'garage'
  | 'settings'
  | 'credits'
  | 'npcs'
  | 'profile'
  | 'shop'
  | 'law'
  | 'multiplayer'
  | 'showroom_inspect'
  | 'wardrobe'
  | 'npc_chat'
  | 'penthouse';

export type PlayableCharacterId = 'phoenix' | 'celeste';

export type GraphicsPreset = 'Low' | 'Medium' | 'High' | 'Ultra';

export type SeasonState = 'spring' | 'summer' | 'autumn' | 'winter';

export type WeatherState =
  | 'clear'
  | 'cloudy'
  | 'rain'
  | 'heavy_rain'
  | 'fog'
  | 'storm'
  | 'snow'
  | 'sunset'
  | 'overcast';

export type CameraPerspective = 'chase' | 'far' | 'hood' | 'cockpit';

export type CityId = 'vice_bay' | 'metrovale' | 'sunridge' | 'northpoint';

export interface Vector3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface BoundingBox2D {
  id: string;
  name: string;
  purpose?: string;
  color?: string;
  district?: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
  region?: 'vice_bay' | 'vice_bay_metro' | 'metrovale' | 'sunridge' | 'northpoint' | 'ironridge' | 'paradise_beach' | 'eastern_frontier';
  floors?: number;
  enterable?: boolean;
  interiorDoorSide?: 'west' | 'east' | 'north' | 'south';
  walkInDoor?: {
    x: number;
    z: number;
    radius: number;
    side: 'west' | 'east' | 'north' | 'south';
  };
  initiallyUnlocked?: boolean;
  unlockMissionId?: string;
  lockReason?: string;
  interiorDoor?: {
    x: number;
    z: number;
    radius: number;
  };
}

export interface ShopItem {
  id: string;
  name: string;
  category:
    | 'Apparel & Gear'
    | 'Café & Boosts'
    | 'Vehicle Upgrades'
    | 'Supermarket & Groceries'
    | 'Hotel & Hospitality'
    | 'Entertainment & Venues';
  shopName: string;
  buildingId: string;
  price: number;
  description: string;
  effectSummary: string;
  jacketColorHex?: number;
  sprintMultiplier?: number;
  jumpMultiplier?: number;
  vehicleSpeedMultiplier?: number;
  wetTractionBonus?: number;
  healthRestore?: number;
  reputationBonus?: number;
}

export interface ShopTriggerZone {
  id: string;
  shopName: string;
  buildingId: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  promptText: string;
}

export interface WorldMissionTrigger {
  id: string;
  missionId: string;
  title: string;
  category: string;
  promptText: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  accentColor: number;
}

export type NPCSimulationLevel =
  | 'nearby_full'
  | 'medium_nav'
  | 'distant_schedule'
  | 'unloaded_state';

export interface NPCConversationOption {
  id: string;
  label: string;
  topic: 'work' | 'district' | 'social' | 'service';
  responseLine: string;
  relationshipDelta?: number;
  creditDelta?: number;
  healthRestore?: number;
}

export interface NPCScheduleSlot {
  startHour: number;
  endHour: number;
  activity: string;
  locationName: string;
  targetPos: Vector3Tuple;
  buildingId?: string;
  usesTransitBus?: boolean;
}

export interface LivingNPCProfile {
  id: string;
  name: string;
  district?: string;
  age?: number;
  ageGroup?: 'Youth' | 'Young Adult' | 'Adult' | 'Senior';
  occupation: string;
  personality: string;
  homeLocation: string;
  homeBuildingId?: string;
  workplace: string;
  workplaceBuildingId?: string;
  friends: string[];
  familyTies?: string;
  weekendActivity?: string;
  preferences: string;
  shirtColor: number;
  trouserColor: number;
  skinToneHex?: number;
  hairColorHex?: number;
  schedule: NPCScheduleSlot[];
  dialogues: {
    greeting: string;
    work: string;
    rain: string;
    evening: string;
  };
  conversationOptions?: NPCConversationOption[];
}

export interface MissionStep {
  id: string;
  title: string;
  description: string;
  targetPos: Vector3Tuple;
  radius: number;
  requiredCharacter: PlayableCharacterId;
  requiresVehicle?: boolean;
  dialogue?: {
    speaker: 'Phoenix Carter' | 'Celeste Morgan' | 'Control';
    line: string;
  }[];
}

export interface MissionDefinition {
  id: string;
  number: string;
  title: string;
  category:
    | 'Character Story'
    | 'Exploration'
    | 'Delivery'
    | 'Vehicle Collection'
    | 'Photography'
    | 'Landmark Discovery'
    | 'Building Access';
  cityId: CityId;
  district: string;
  summary: string;
  playableCharacters: PlayableCharacterId[];
  rewardCredits: number;
  rewardReputation: number;
  unlocksBuildingId?: string;
  triggerLocation: Vector3Tuple;
  steps: MissionStep[];
}

export type VehicleCategory =
  | 'Sedan'
  | 'SUV'
  | 'Sports Car'
  | 'Supercar'
  | 'Luxury Car'
  | 'Muscle Car'
  | 'Pickup Truck'
  | 'Van'
  | 'Delivery Truck'
  | 'Heavy Truck'
  | 'Bus'
  | 'Taxi'
  | 'Motorcycle'
  | 'Emergency Vehicle'
  | 'Off-Road Vehicle'
  | 'Boat'
  | 'Executive Hyper-GT'
  | 'Tactical SUV'
  | 'City Cruiser'
  | 'Truck';

export type VehicleWheelStyle =
  | 'Stock Alloy'
  | 'Forged Carbon'
  | 'Chrome Dish'
  | 'Off-Road Beadlock'
  | 'Motorsport Gold';

export interface VehicleDamageState {
  bodyCondition: number; // 0..100
  paintCondition: number; // 0..100
  engineCondition: number; // 0..100
  tireCondition: number; // 0..100
}

export interface VehicleCustomizationState {
  paintHex: string;
  accentHex: string;
  wheelStyle: VehicleWheelStyle;
  engineStage: number; // 0..3
  brakeStage: number; // 0..3
  suspensionStage: number; // 0..3
  tireStage: number; // 0..3
}

export type VehicleSimulationTier =
  | 'nearby_full'
  | 'medium_sim'
  | 'distant_lod'
  | 'unloaded_persistent';

export interface PersistentVehicleRecord {
  instanceId: string;
  specId: string;
  name: string;
  category: VehicleCategory;
  x: number;
  y: number;
  z: number;
  heading: number;
  speed: number;
  fuelPercent: number;
  ownedByPlayer: boolean;
  occupiedByPlayer: boolean;
  parkedLocationLabel: string;
  simulationTier: VehicleSimulationTier;
  damage: VehicleDamageState;
  customization: VehicleCustomizationState;
}

export type IslandTransportServiceType = 'bus' | 'taxi' | 'airport' | 'harbor_boat';

export type SurfaceType =
  | 'asphalt'
  | 'concrete'
  | 'gravel'
  | 'sand'
  | 'grass'
  | 'mud'
  | 'wet_road'
  | 'slippery'
  | 'snow_road'
  | 'water';

export type MinimapMode = 'north_up' | 'player_heading';

export interface VehicleSpec {
  id: string;
  name: string;
  category: VehicleCategory;
  className: string;
  colorHex: string;
  accentHex: string;
  topSpeedKmh: number;
  acceleration: number;
  handling: number;
  braking: number;
  massKg?: number;
  suspensionStiffness?: number;
  lengthM?: number;
  widthM?: number;
  heightM?: number;
  wheelbaseM?: number;
  drivetrain?: 'FWD' | 'RWD' | 'AWD' | 'MARINE';
  seats?: number;
  price?: number;
  isWatercraft?: boolean;
  unlocked: boolean;
}

export interface CityDistrictInfo {
  id: CityId;
  name: string;
  tagline: string;
  status: 'Active Playable Region' | 'Connected Highway Streaming Ready';
  biome: string;
  landmarks: string[];
  coordinates: { x: number; y: number };
  worldCenter: { x: number; z: number };
  connections: string[];
  description: string;
}

export interface GPSRouteResult {
  waypoints: Vector3Tuple[];
  nodeIds: string[];
  totalDistanceMeters: number;
  nextTurnInstruction: string;
  estimatedTravelSeconds: number;
  crossesBridge: boolean;
  passesTunnel: boolean;
  mode: 'driving' | 'walking';
}

export interface PhysicsDebugTelemetry {
  activeBodyCount: number;
  collisionCount: number;
  fixedTimestepMs: number;
  stepExecutionMs: number;
  interpolationAlpha: number;
  surfaceType: SurfaceType;
  surfaceGrip: number;
  rollingResistance: number;
  groundContact: boolean;
  isSwimming: boolean;
  buoyancyForceN: number;
  slopeAngleDeg: number;
  linearVelocity: Vector3Tuple;
  suspensionCompression: number;
  suspensionPitchDeg: number;
  suspensionRollDeg: number;
  wheelContact: [boolean, boolean, boolean, boolean];
}

export interface WorldDiagnosticsTelemetry {
  targetLandAreaKm2: number;
  actualLandAreaKm2: number;
  actualLandAreaM2: number;
  boundingWidthMeters: number;
  boundingDepthMeters: number;
  playerChunkX: number;
  playerChunkZ: number;
  loadedChunksCount: number;
  lod0Count: number;
  lod1Count: number;
  lod2Count: number;
  playerElevationM: number;
  playerBiome: string;
  fps: number;
  drawCalls: number;
  renderedObjects: number;
  memoryUsedMb: number | null;
  roadSegmentsCount: number;
  connectedRegionsCount: number;
  totalRegionsCount: number;
  streamingStatus: string;
}


