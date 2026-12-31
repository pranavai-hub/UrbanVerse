import { IslandZoneId } from '../world/cities/worldData';

export type VehicleCategoryCode =
  | 'A_AIRCRAFT'
  | 'B_WATER'
  | 'C_RAIL'
  | 'D_RECREATIONAL'
  | 'E_INDUSTRIAL'
  | 'F_ROAD_CARS'
  | 'G_MOTORCYCLES';

export type VehiclePhysicsDomain =
  | 'aircraft'
  | 'water_surface'
  | 'submarine'
  | 'rail'
  | 'road_4wheel'
  | 'motorcycle'
  | 'industrial_heavy'
  | 'rc_micro';

export type DrivetrainType = 'FWD' | 'RWD' | 'AWD' | 'JET_TURBINE' | 'ROTOR' | 'MARINE_PROP' | 'RAIL_TRACTION';

export interface VehicleCatalogEntry {
  id: string;
  codeNumber: number; // 1 .. 212
  name: string;
  manufacturer: string;
  category: VehicleCategoryCode;
  categoryLabel: string;
  subCategory: string;
  physicsDomain: VehiclePhysicsDomain;
  drivetrain: DrivetrainType;
  price: number;
  topSpeedKmh: number;
  massKg: number;
  enginePowerKw: number;
  seatCount: number;
  fuelCapacityLitres: number; // or kWh for EVs
  isElectric?: boolean;
  canLandOnWater?: boolean;
  maxSubmergeDepthMeters?: number;
  attachmentType?: 'bucket' | 'crane_boom' | 'forklift_tines' | 'tipper_bed' | 'tow_winch' | 'mixer_drum' | 'harvester_header' | 'none';
  primaryColorHex: string;
  secondaryColorHex: string;
  spawnZoneId: IslandZoneId;
  description: string;
}

export interface MultiDomainVehicleRuntimeState {
  vehicleId: string;
  altitudeMeters: number;
  pitchRad: number;
  rollRad: number;
  leanAngleRad: number;
  submergeDepthMeters: number;
  attachmentAngleNormalized: number; // 0.0 (stowed) to 1.0 (fully raised/deployed)
  fuelRemainingPercent: number; // 0 .. 100
  mechanicalConditionPercent: number; // 0 .. 100
  currentGear: number; // -1 (R), 1..6
}

interface RawSpec {
  name: string;
  manufacturer: string;
  subCategory: string;
  price: number;
  topSpeedKmh: number;
  massKg: number;
  powerKw: number;
  seats: number;
  drivetrain: DrivetrainType;
  domain: VehiclePhysicsDomain;
  color: string;
  zone: IslandZoneId;
  attachment?: VehicleCatalogEntry['attachmentType'];
  canLandOnWater?: boolean;
  maxDepth?: number;
  isElectric?: boolean;
}

const CATEGORY_LABELS: Record<VehicleCategoryCode, string> = {
  A_AIRCRAFT: 'A. Aircraft & Aviation',
  B_WATER: 'B. Water & Submarine Transport',
  C_RAIL: 'C. Rail & Transit Systems',
  D_RECREATIONAL: 'D. Recreational & Off-Road',
  E_INDUSTRIAL: 'E. Industrial & Construction',
  F_ROAD_CARS: 'F. Cars & Road Vehicles',
  G_MOTORCYCLES: 'G. Motorcycles & Two-Wheelers',
};

// Category A — 24 Aircraft
const AIRCRAFT_SPECS: RawSpec[] = [
  { name: 'Aether Pelagic 210 Seaplane', manufacturer: 'Aether Dynamics', subCategory: 'Seaplanes', price: 245000, topSpeedKmh: 315, massKg: 1450, powerKw: 260, seats: 4, drivetrain: 'JET_TURBINE', domain: 'aircraft', color: '#0284c7', zone: 'eastern_frontier', canLandOnWater: true },
  { name: 'Aether Twin-Float Islander', manufacturer: 'Aether Dynamics', subCategory: 'Seaplanes', price: 340000, topSpeedKmh: 340, massKg: 2100, powerKw: 410, seats: 8, drivetrain: 'JET_TURBINE', domain: 'aircraft', color: '#0369a1', zone: 'vice_bay_coast', canLandOnWater: true },
  { name: 'Mariner Amphibian G-4', manufacturer: 'Celestia Aero', subCategory: 'Seaplanes', price: 420000, topSpeedKmh: 365, massKg: 2600, powerKw: 520, seats: 6, drivetrain: 'JET_TURBINE', domain: 'aircraft', color: '#0d9488', zone: 'lakewood_region', canLandOnWater: true },
  { name: 'Celestia Sovereign G650', manufacturer: 'Celestia Aero', subCategory: 'Private Jets', price: 3200000, topSpeedKmh: 910, massKg: 18500, powerKw: 4800, seats: 12, drivetrain: 'JET_TURBINE', domain: 'aircraft', color: '#f8fafc', zone: 'metrovale_business' },
  { name: 'Celestia Valiant V-Jet', manufacturer: 'Celestia Aero', subCategory: 'Private Jets', price: 1850000, topSpeedKmh: 790, massKg: 9200, powerKw: 2900, seats: 8, drivetrain: 'JET_TURBINE', domain: 'aircraft', color: '#e2e8f0', zone: 'vice_bay_central' },
  { name: 'Vanguard Executive Falcon', manufacturer: 'Vanguard Aerospace', subCategory: 'Private Jets', price: 2600000, topSpeedKmh: 860, massKg: 14200, powerKw: 3900, seats: 10, drivetrain: 'JET_TURBINE', domain: 'aircraft', color: '#1e293b', zone: 'metrovale_business' },
  { name: 'Stratos 780 Island Liner', manufacturer: 'Vanguard Aerospace', subCategory: 'Airliners', price: 6500000, topSpeedKmh: 890, massKg: 64000, powerKw: 14500, seats: 140, drivetrain: 'JET_TURBINE', domain: 'aircraft', color: '#2563eb', zone: 'metrovale_business' },
  { name: 'Stratos 320 Regional Commuter', manufacturer: 'Vanguard Aerospace', subCategory: 'Airliners', price: 4400000, topSpeedKmh: 820, massKg: 42000, powerKw: 9800, seats: 96, drivetrain: 'JET_TURBINE', domain: 'aircraft', color: '#3b82f6', zone: 'vice_bay_central' },
  { name: 'Aether Turboprop Regional 72', manufacturer: 'Aether Dynamics', subCategory: 'Airliners', price: 2100000, topSpeedKmh: 540, massKg: 21000, powerKw: 3800, seats: 68, drivetrain: 'JET_TURBINE', domain: 'aircraft', color: '#0ea5e9', zone: 'eastern_frontier' },
  { name: 'Titan Atlas C-400 Freighter', manufacturer: 'Vanguard Aerospace', subCategory: 'Cargo Planes', price: 5800000, topSpeedKmh: 760, massKg: 72000, powerKw: 13200, seats: 6, drivetrain: 'JET_TURBINE', domain: 'aircraft', color: '#475569', zone: 'metrovale_industrial' },
  { name: 'JoBuilt SkyHauler Twin-Cargo', manufacturer: 'JoBuilt Aviation', subCategory: 'Cargo Planes', price: 1950000, topSpeedKmh: 610, massKg: 28000, powerKw: 5400, seats: 4, drivetrain: 'JET_TURBINE', domain: 'aircraft', color: '#64748b', zone: 'metrovale_industrial' },
  { name: 'JoBuilt Bushmaster STOL', manufacturer: 'JoBuilt Aviation', subCategory: 'Cargo Planes', price: 490000, topSpeedKmh: 290, massKg: 3400, powerKw: 680, seats: 4, drivetrain: 'JET_TURBINE', domain: 'aircraft', color: '#d97706', zone: 'northpoint_mountains' },
  { name: 'Kestrel Swift H-135', manufacturer: 'Kestrel Rotorcraft', subCategory: 'Helicopters', price: 780000, topSpeedKmh: 278, massKg: 2900, powerKw: 940, seats: 6, drivetrain: 'ROTOR', domain: 'aircraft', color: '#1d4ed8', zone: 'vice_bay_central' },
  { name: 'Kestrel VIP Skyliner', manufacturer: 'Kestrel Rotorcraft', subCategory: 'Helicopters', price: 1350000, topSpeedKmh: 305, massKg: 4100, powerKw: 1380, seats: 8, drivetrain: 'ROTOR', domain: 'aircraft', color: '#0f172a', zone: 'metrovale_business' },
  { name: 'Nagasaki Buzzard Tour Chopper', manufacturer: 'Nagasaki Aero', subCategory: 'Helicopters', price: 620000, topSpeedKmh: 260, massKg: 2100, powerKw: 720, seats: 4, drivetrain: 'ROTOR', domain: 'aircraft', color: '#eab308', zone: 'sunridge_entertainment' },
  { name: 'Kestrel Alpine MedEvac H-145', manufacturer: 'Kestrel Rotorcraft', subCategory: 'Rescue Helicopters', price: 1120000, topSpeedKmh: 285, massKg: 3600, powerKw: 1180, seats: 6, drivetrain: 'ROTOR', domain: 'aircraft', color: '#dc2626', zone: 'northpoint_mountains' },
  { name: 'CoastWatch Dolphin Sea-Rescue', manufacturer: 'Kestrel Rotorcraft', subCategory: 'Rescue Helicopters', price: 1280000, topSpeedKmh: 295, massKg: 4300, powerKw: 1420, seats: 7, drivetrain: 'ROTOR', domain: 'aircraft', color: '#ea580c', zone: 'vice_bay_coast', canLandOnWater: true },
  { name: 'Northpoint Firehawk Tanker Heli', manufacturer: 'Kestrel Rotorcraft', subCategory: 'Rescue Helicopters', price: 1490000, topSpeedKmh: 275, massKg: 5200, powerKw: 1650, seats: 5, drivetrain: 'ROTOR', domain: 'aircraft', color: '#b91c1c', zone: 'northpoint_forests' },
  { name: 'HVY SkyCrane Heavy Lift Rotor', manufacturer: 'HVY Industries', subCategory: 'Transport Helicopters', price: 2400000, topSpeedKmh: 240, massKg: 11500, powerKw: 3400, seats: 4, drivetrain: 'ROTOR', domain: 'aircraft', color: '#f59e0b', zone: 'metrovale_industrial', attachment: 'crane_boom' },
  { name: 'Vanguard Chinook Twin-Rotor', manufacturer: 'Vanguard Aerospace', subCategory: 'Transport Helicopters', price: 2850000, topSpeedKmh: 295, massKg: 12800, powerKw: 3800, seats: 18, drivetrain: 'ROTOR', domain: 'aircraft', color: '#4d7c0f', zone: 'eastern_frontier' },
  { name: 'Kestrel SuperPuma Utility', manufacturer: 'Kestrel Rotorcraft', subCategory: 'Transport Helicopters', price: 1920000, topSpeedKmh: 280, massKg: 8600, powerKw: 2400, seats: 14, drivetrain: 'ROTOR', domain: 'aircraft', color: '#0369a1', zone: 'northpoint_mountains' },
  { name: 'JoBuilt CropMaster AT-502', manufacturer: 'JoBuilt Aviation', subCategory: 'Agricultural Aircraft', price: 310000, topSpeedKmh: 265, massKg: 1950, powerKw: 510, seats: 1, drivetrain: 'JET_TURBINE', domain: 'aircraft', color: '#eab308', zone: 'eastern_frontier' },
  { name: 'Aether Ag-Duster Biplane', manufacturer: 'Aether Dynamics', subCategory: 'Agricultural Aircraft', price: 185000, topSpeedKmh: 215, massKg: 1320, powerKw: 310, seats: 2, drivetrain: 'JET_TURBINE', domain: 'aircraft', color: '#16a34a', zone: 'eastern_frontier' },
  { name: 'JoBuilt Orchard Sprayer Turbo', manufacturer: 'JoBuilt Aviation', subCategory: 'Agricultural Aircraft', price: 360000, topSpeedKmh: 280, massKg: 2150, powerKw: 560, seats: 1, drivetrain: 'JET_TURBINE', domain: 'aircraft', color: '#65a30d', zone: 'lakewood_region' },
];

// Category B — 26 Water Transport Vehicles
const WATER_SPECS: RawSpec[] = [
  { name: 'Corsair Stinger 380 Speedboat', manufacturer: 'Corsair Marine', subCategory: 'Speedboats', price: 145000, topSpeedKmh: 138, massKg: 2400, powerKw: 620, seats: 4, drivetrain: 'MARINE_PROP', domain: 'water_surface', color: '#dc2626', zone: 'vice_bay_coast' },
  { name: 'Corsair Viper GT Offshore', manufacturer: 'Corsair Marine', subCategory: 'Speedboats', price: 220000, topSpeedKmh: 162, massKg: 2900, powerKw: 890, seats: 4, drivetrain: 'MARINE_PROP', domain: 'water_surface', color: '#2563eb', zone: 'vice_bay_coast' },
  { name: 'Pegassi Aquaburst V12', manufacturer: 'Pegassi Marine', subCategory: 'Speedboats', price: 310000, topSpeedKmh: 175, massKg: 3100, powerKw: 1050, seats: 4, drivetrain: 'MARINE_PROP', domain: 'water_surface', color: '#f59e0b', zone: 'vice_bay_coast' },
  { name: 'Aethelgard Sovereign 95 Yacht', manufacturer: 'Azure Yachting', subCategory: 'Luxury Yachts', price: 4200000, topSpeedKmh: 58, massKg: 85000, powerKw: 2800, seats: 16, drivetrain: 'MARINE_PROP', domain: 'water_surface', color: '#f8fafc', zone: 'vice_bay_coast' },
  { name: 'Azure Solstice 72 Flybridge', manufacturer: 'Azure Yachting', subCategory: 'Luxury Yachts', price: 2150000, topSpeedKmh: 66, massKg: 46000, powerKw: 1950, seats: 12, drivetrain: 'MARINE_PROP', domain: 'water_surface', color: '#e2e8f0', zone: 'vice_bay_coast' },
  { name: 'windward Solaris 44 Ketch', manufacturer: 'Windward Craft', subCategory: 'Sailboats', price: 290000, topSpeedKmh: 42, massKg: 9800, powerKw: 140, seats: 6, drivetrain: 'MARINE_PROP', domain: 'water_surface', color: '#0284c7', zone: 'lakewood_region' },
  { name: 'Windward Regatta Racer 36', manufacturer: 'Windward Craft', subCategory: 'Sailboats', price: 195000, topSpeedKmh: 49, massKg: 6200, powerKw: 110, seats: 5, drivetrain: 'MARINE_PROP', domain: 'water_surface', color: '#0ea5e9', zone: 'vice_bay_coast' },
  { name: 'Nagasaki WaveBlaster 300X', manufacturer: 'Nagasaki Marine', subCategory: 'Jet Skis', price: 18500, topSpeedKmh: 118, massKg: 380, powerKw: 220, seats: 2, drivetrain: 'MARINE_PROP', domain: 'water_surface', color: '#10b981', zone: 'vice_bay_coast' },
  { name: 'Nagasaki AquaPulse Turbo', manufacturer: 'Nagasaki Marine', subCategory: 'Jet Skis', price: 22400, topSpeedKmh: 126, massKg: 410, powerKw: 245, seats: 2, drivetrain: 'MARINE_PROP', domain: 'water_surface', color: '#f97316', zone: 'lakewood_region' },
  { name: 'Frontier SwampGale V8 Airboat', manufacturer: 'Vapid Marine', subCategory: 'Airboats', price: 46000, topSpeedKmh: 92, massKg: 1150, powerKw: 340, seats: 4, drivetrain: 'MARINE_PROP', domain: 'water_surface', color: '#65a30d', zone: 'eastern_frontier' },
  { name: 'Lakewood ReedRunner Airboat', manufacturer: 'Vapid Marine', subCategory: 'Airboats', price: 39000, topSpeedKmh: 84, massKg: 980, powerKw: 280, seats: 3, drivetrain: 'MARINE_PROP', domain: 'water_surface', color: '#15803d', zone: 'lakewood_region' },
  { name: 'Nautilus Triton Deep-Explorer', manufacturer: 'Nautilus Subsea', subCategory: 'Submarines', price: 1850000, topSpeedKmh: 45, massKg: 14500, powerKw: 650, seats: 3, drivetrain: 'MARINE_PROP', domain: 'submarine', color: '#eab308', zone: 'vice_bay_coast', maxDepth: 250 },
  { name: 'Nautilus Abyssal Research Sub', manufacturer: 'Nautilus Subsea', subCategory: 'Submarines', price: 2650000, topSpeedKmh: 52, massKg: 22000, powerKw: 920, seats: 4, drivetrain: 'MARINE_PROP', domain: 'submarine', color: '#f59e0b', zone: 'northpoint_mountains', maxDepth: 400 },
  { name: 'Nautilus Stingray Mini-Sub', manufacturer: 'Nautilus Subsea', subCategory: 'Submarines', price: 980000, topSpeedKmh: 56, massKg: 6800, powerKw: 420, seats: 2, drivetrain: 'MARINE_PROP', domain: 'submarine', color: '#06b6d4', zone: 'lakewood_region', maxDepth: 160 },
  { name: 'Vice Bay Grand Vehicle Ferry', manufacturer: 'HarbourLine Vessels', subCategory: 'Ferries', price: 1650000, topSpeedKmh: 44, massKg: 120000, powerKw: 3600, seats: 80, drivetrain: 'MARINE_PROP', domain: 'water_surface', color: '#1d4ed8', zone: 'vice_bay_coast' },
  { name: 'Lakewood Fast Passenger Ferry', manufacturer: 'HarbourLine Vessels', subCategory: 'Ferries', price: 890000, topSpeedKmh: 62, massKg: 48000, powerKw: 1850, seats: 48, drivetrain: 'MARINE_PROP', domain: 'water_surface', color: '#0284c7', zone: 'lakewood_region' },
  { name: 'Metrovale Atlantic Container Feedership', manufacturer: 'HarbourLine Vessels', subCategory: 'Cargo Ships', price: 3900000, topSpeedKmh: 38, massKg: 280000, powerKw: 6800, seats: 12, drivetrain: 'MARINE_PROP', domain: 'water_surface', color: '#b91c1c', zone: 'metrovale_industrial' },
  { name: 'Frontier River Bulk Barge', manufacturer: 'HarbourLine Vessels', subCategory: 'Cargo Ships', price: 1250000, topSpeedKmh: 32, massKg: 145000, powerKw: 2400, seats: 6, drivetrain: 'MARINE_PROP', domain: 'water_surface', color: '#475569', zone: 'eastern_frontier' },
  { name: 'HVY Hercules Harbour Tugboat', manufacturer: 'HVY Marine', subCategory: 'Tugboats', price: 740000, topSpeedKmh: 36, massKg: 68000, powerKw: 3200, seats: 4, drivetrain: 'MARINE_PROP', domain: 'water_surface', color: '#d97706', zone: 'metrovale_industrial', attachment: 'tow_winch' },
  { name: 'HVY Bulldog Dock Pusher', manufacturer: 'HVY Marine', subCategory: 'Tugboats', price: 580000, topSpeedKmh: 34, massKg: 52000, powerKw: 2600, seats: 4, drivetrain: 'MARINE_PROP', domain: 'water_surface', color: '#ca8a04', zone: 'vice_bay_coast', attachment: 'tow_winch' },
  { name: 'VBMP Coastal Interceptor 42', manufacturer: 'Corsair Marine', subCategory: 'Patrol Boats', price: 460000, topSpeedKmh: 118, massKg: 6400, powerKw: 1150, seats: 6, drivetrain: 'MARINE_PROP', domain: 'water_surface', color: '#1e3a8a', zone: 'vice_bay_coast' },
  { name: 'Harbour Authority Defender RIB', manufacturer: 'Corsair Marine', subCategory: 'Patrol Boats', price: 165000, topSpeedKmh: 105, massKg: 2200, powerKw: 540, seats: 5, drivetrain: 'MARINE_PROP', domain: 'water_surface', color: '#1e40af', zone: 'metrovale_industrial' },
  { name: 'CoastGuard All-Weather Lifeboat', manufacturer: 'HarbourLine Vessels', subCategory: 'Rescue Boats', price: 520000, topSpeedKmh: 78, massKg: 14000, powerKw: 1280, seats: 8, drivetrain: 'MARINE_PROP', domain: 'water_surface', color: '#ea580c', zone: 'vice_bay_coast' },
  { name: 'Lakewood Rapid Surf-Rescue Boat', manufacturer: 'Nagasaki Marine', subCategory: 'Rescue Boats', price: 95000, topSpeedKmh: 96, massKg: 1450, powerKw: 390, seats: 4, drivetrain: 'MARINE_PROP', domain: 'water_surface', color: '#ef4444', zone: 'lakewood_region' },
  { name: 'Azure Twin-Hull Catamaran 50', manufacturer: 'Azure Yachting', subCategory: 'Catamarans', price: 680000, topSpeedKmh: 54, massKg: 16500, powerKw: 620, seats: 10, drivetrain: 'MARINE_PROP', domain: 'water_surface', color: '#06b6d4', zone: 'vice_bay_coast' },
  { name: 'Vice Bay Venice Water Taxi', manufacturer: 'Windward Craft', subCategory: 'Water Taxis', price: 115000, topSpeedKmh: 68, massKg: 3200, powerKw: 310, seats: 8, drivetrain: 'MARINE_PROP', domain: 'water_surface', color: '#f59e0b', zone: 'vice_bay_coast' },
];

// Category C — 14 Rail Transport Vehicles
const RAIL_SPECS: RawSpec[] = [
  { name: 'Metrovale Intercity Express Passenger Train', manufacturer: 'Alstom-Vanguard Rail', subCategory: 'Passenger Trains', price: 2400000, topSpeedKmh: 180, massKg: 145000, powerKw: 4200, seats: 180, drivetrain: 'RAIL_TRACTION', domain: 'rail', color: '#2563eb', zone: 'metrovale_business' },
  { name: 'Coastal Commuter Regional Railset', manufacturer: 'Alstom-Vanguard Rail', subCategory: 'Passenger Trains', price: 1850000, topSpeedKmh: 150, massKg: 118000, powerKw: 3100, seats: 140, drivetrain: 'RAIL_TRACTION', domain: 'rail', color: '#0284c7', zone: 'vice_bay_central' },
  { name: 'Lakewood Scenic Panorama Train', manufacturer: 'Alstom-Vanguard Rail', subCategory: 'Passenger Trains', price: 1950000, topSpeedKmh: 135, massKg: 110000, powerKw: 2800, seats: 120, drivetrain: 'RAIL_TRACTION', domain: 'rail', color: '#0d9488', zone: 'lakewood_region' },
  { name: 'Velocity AeroBullet 350 High-Speed', manufacturer: 'Alstom-Vanguard Rail', subCategory: 'High-Speed Trains', price: 4800000, topSpeedKmh: 320, massKg: 210000, powerKw: 8800, seats: 240, drivetrain: 'RAIL_TRACTION', domain: 'rail', color: '#f8fafc', zone: 'metrovale_business', isElectric: true },
  { name: 'Solstice Mag-Rail Express', manufacturer: 'Alstom-Vanguard Rail', subCategory: 'High-Speed Trains', price: 5200000, topSpeedKmh: 340, massKg: 195000, powerKw: 9400, seats: 220, drivetrain: 'RAIL_TRACTION', domain: 'rail', color: '#38bdf8', zone: 'vice_bay_central', isElectric: true },
  { name: 'HVY IronHaul Heavy Container Freight', manufacturer: 'HVY Rail Systems', subCategory: 'Freight Trains', price: 3100000, topSpeedKmh: 115, massKg: 420000, powerKw: 5600, seats: 3, drivetrain: 'RAIL_TRACTION', domain: 'rail', color: '#b45309', zone: 'metrovale_industrial' },
  { name: 'Frontier Timber & Grain Freight Consist', manufacturer: 'HVY Rail Systems', subCategory: 'Freight Trains', price: 2700000, topSpeedKmh: 110, massKg: 380000, powerKw: 4900, seats: 3, drivetrain: 'RAIL_TRACTION', domain: 'rail', color: '#15803d', zone: 'eastern_frontier' },
  { name: 'Redstone Ore Hopper Freight Train', manufacturer: 'HVY Rail Systems', subCategory: 'Freight Trains', price: 2900000, topSpeedKmh: 105, massKg: 460000, powerKw: 5400, seats: 3, drivetrain: 'RAIL_TRACTION', domain: 'rail', color: '#991b1b', zone: 'northpoint_mountains' },
  { name: 'Vice Bay Metro Line-1 Rapid Transit', manufacturer: 'MetroTransit Corp', subCategory: 'Metro Trains', price: 1450000, topSpeedKmh: 110, massKg: 78000, powerKw: 2200, seats: 110, drivetrain: 'RAIL_TRACTION', domain: 'rail', color: '#3b82f6', zone: 'vice_bay_central', isElectric: true },
  { name: 'Metrovale Financial Loop Subway', manufacturer: 'MetroTransit Corp', subCategory: 'Metro Trains', price: 1520000, topSpeedKmh: 115, massKg: 82000, powerKw: 2400, seats: 120, drivetrain: 'RAIL_TRACTION', domain: 'rail', color: '#6366f1', zone: 'metrovale_business', isElectric: true },
  { name: 'Ocean Drive Heritage Streetcar Tram', manufacturer: 'MetroTransit Corp', subCategory: 'Trams', price: 680000, topSpeedKmh: 72, massKg: 34000, powerKw: 780, seats: 54, drivetrain: 'RAIL_TRACTION', domain: 'rail', color: '#f59e0b', zone: 'vice_bay_coast', isElectric: true },
  { name: 'Sunridge Boulevard Modern Low-Floor Tram', manufacturer: 'MetroTransit Corp', subCategory: 'Trams', price: 820000, topSpeedKmh: 80, massKg: 38000, powerKw: 920, seats: 64, drivetrain: 'RAIL_TRACTION', domain: 'rail', color: '#10b981', zone: 'sunridge_entertainment', isElectric: true },
  { name: 'HVY Goliath SD90 Diesel-Electric Locomotive', manufacturer: 'HVY Rail Systems', subCategory: 'Locomotives', price: 2100000, topSpeedKmh: 130, massKg: 185000, powerKw: 4500, seats: 3, drivetrain: 'RAIL_TRACTION', domain: 'rail', color: '#d97706', zone: 'metrovale_industrial' },
  { name: 'HVY YardSwitcher Shunter Locomotive', manufacturer: 'HVY Rail Systems', subCategory: 'Locomotives', price: 950000, topSpeedKmh: 85, massKg: 96000, powerKw: 1850, seats: 2, drivetrain: 'RAIL_TRACTION', domain: 'rail', color: '#ca8a04', zone: 'metrovale_industrial' },
];

// Category D — 26 Recreational Vehicles
const RECREATIONAL_SPECS: RawSpec[] = [
  { name: 'Nagasaki Fairway Deluxe Golf Cart', manufacturer: 'Nagasaki Mobility', subCategory: 'Golf Carts', price: 9500, topSpeedKmh: 38, massKg: 490, powerKw: 18, seats: 2, drivetrain: 'RWD', domain: 'road_4wheel', color: '#f8fafc', zone: 'sunridge_residential', isElectric: true },
  { name: 'Nagasaki Resort Club 4-Seater Cart', manufacturer: 'Nagasaki Mobility', subCategory: 'Golf Carts', price: 12800, topSpeedKmh: 42, massKg: 580, powerKw: 24, seats: 4, drivetrain: 'RWD', domain: 'road_4wheel', color: '#10b981', zone: 'vice_bay_coast', isElectric: true },
  { name: 'Apex Sprint 125cc Go-Kart', manufacturer: 'Apex Motorsport', subCategory: 'Go-Karts', price: 6800, topSpeedKmh: 98, massKg: 165, powerKw: 32, seats: 1, drivetrain: 'RWD', domain: 'road_4wheel', color: '#ef4444', zone: 'sunridge_entertainment' },
  { name: 'Apex Shifter Pro 250 Go-Kart', manufacturer: 'Apex Motorsport', subCategory: 'Go-Karts', price: 11200, topSpeedKmh: 132, massKg: 185, powerKw: 48, seats: 1, drivetrain: 'RWD', domain: 'road_4wheel', color: '#2563eb', zone: 'sunridge_entertainment' },
  { name: 'MicroPulse 1:8 Brushless RC Drift Car', manufacturer: 'MicroPulse RC', subCategory: 'RC Cars', price: 1200, topSpeedKmh: 76, massKg: 6, powerKw: 4, seats: 0, drivetrain: 'AWD', domain: 'rc_micro', color: '#38bdf8', zone: 'vice_bay_central', isElectric: true },
  { name: 'MicroPulse Apex Turbo RC Racer', manufacturer: 'MicroPulse RC', subCategory: 'RC Cars', price: 1650, topSpeedKmh: 92, massKg: 7, powerKw: 6, seats: 0, drivetrain: 'AWD', domain: 'rc_micro', color: '#f43f5e', zone: 'sunridge_entertainment', isElectric: true },
  { name: 'MicroPulse RockCrawler RC Monster Truck', manufacturer: 'MicroPulse RC', subCategory: 'RC Trucks', price: 1450, topSpeedKmh: 64, massKg: 9, powerKw: 5, seats: 0, drivetrain: 'AWD', domain: 'rc_micro', color: '#f59e0b', zone: 'northpoint_forests', isElectric: true },
  { name: 'MicroPulse DesertTrophy RC Stadium Truck', manufacturer: 'MicroPulse RC', subCategory: 'RC Trucks', price: 1550, topSpeedKmh: 78, massKg: 8, powerKw: 5, seats: 0, drivetrain: 'AWD', domain: 'rc_micro', color: '#ea580c', zone: 'eastern_frontier', isElectric: true },
  { name: 'MicroPulse HydroJet RC Speedboat', manufacturer: 'MicroPulse RC', subCategory: 'RC Boats', price: 1350, topSpeedKmh: 68, massKg: 5, powerKw: 4, seats: 0, drivetrain: 'MARINE_PROP', domain: 'water_surface', color: '#06b6d4', zone: 'lakewood_region', isElectric: true },
  { name: 'MicroPulse Marina Catamaran RC Boat', manufacturer: 'MicroPulse RC', subCategory: 'RC Boats', price: 1490, topSpeedKmh: 74, massKg: 6, powerKw: 5, seats: 0, drivetrain: 'MARINE_PROP', domain: 'water_surface', color: '#22c55e', zone: 'vice_bay_coast', isElectric: true },
  { name: 'MicroPulse SkyGlider RC Aeroplane', manufacturer: 'MicroPulse RC', subCategory: 'RC Aircraft', price: 1850, topSpeedKmh: 95, massKg: 4, powerKw: 5, seats: 0, drivetrain: 'JET_TURBINE', domain: 'aircraft', color: '#eab308', zone: 'sunridge_residential', isElectric: true },
  { name: 'MicroPulse Falcon Quad-Drone RC', manufacturer: 'MicroPulse RC', subCategory: 'RC Aircraft', price: 2100, topSpeedKmh: 88, massKg: 3, powerKw: 4, seats: 0, drivetrain: 'ROTOR', domain: 'aircraft', color: '#6366f1', zone: 'vice_bay_central', isElectric: true },
  { name: 'Nagasaki TrailBlazer 700 ATV', manufacturer: 'Nagasaki Off-Road', subCategory: 'ATVs', price: 14200, topSpeedKmh: 108, massKg: 360, powerKw: 58, seats: 2, drivetrain: 'AWD', domain: 'road_4wheel', color: '#16a34a', zone: 'northpoint_forests' },
  { name: 'Maibatsu Grizzly 850 Utility ATV', manufacturer: 'Maibatsu Motors', subCategory: 'ATVs', price: 16800, topSpeedKmh: 114, massKg: 395, powerKw: 68, seats: 2, drivetrain: 'AWD', domain: 'road_4wheel', color: '#b45309', zone: 'eastern_frontier' },
  { name: 'Maibatsu Sanchez 450R Dirt Bike', manufacturer: 'Maibatsu Motors', subCategory: 'Dirt Bikes', price: 11500, topSpeedKmh: 136, massKg: 118, powerKw: 46, seats: 1, drivetrain: 'RWD', domain: 'motorcycle', color: '#dc2626', zone: 'northpoint_mountains' },
  { name: 'Nagasaki Craggy 250 Motocross', manufacturer: 'Nagasaki Off-Road', subCategory: 'Dirt Bikes', price: 9800, topSpeedKmh: 124, massKg: 106, powerKw: 38, seats: 1, drivetrain: 'RWD', domain: 'motorcycle', color: '#22c55e', zone: 'eastern_frontier' },
  { name: 'Nagasaki SandStorm 450 Quad Bike', manufacturer: 'Nagasaki Off-Road', subCategory: 'Quad Bikes', price: 13400, topSpeedKmh: 118, massKg: 310, powerKw: 54, seats: 1, drivetrain: 'RWD', domain: 'road_4wheel', color: '#f97316', zone: 'vice_bay_coast' },
  { name: 'Vapid Raptor Sport Quad', manufacturer: 'Vapid Motors', subCategory: 'Quad Bikes', price: 15200, topSpeedKmh: 125, massKg: 325, powerKw: 62, seats: 1, drivetrain: 'AWD', domain: 'road_4wheel', color: '#2563eb', zone: 'northpoint_forests' },
  { name: 'Northpoint Alpine Lynx 800 Snowmobile', manufacturer: 'Kestrel Polar', subCategory: 'Snowmobiles', price: 17500, topSpeedKmh: 142, massKg: 245, powerKw: 115, seats: 2, drivetrain: 'RWD', domain: 'road_4wheel', color: '#0ea5e9', zone: 'northpoint_mountains' },
  { name: 'Kestrel Glacier Summit Pro Snowmobile', manufacturer: 'Kestrel Polar', subCategory: 'Snowmobiles', price: 19800, topSpeedKmh: 154, massKg: 255, powerKw: 128, seats: 2, drivetrain: 'RWD', domain: 'road_4wheel', color: '#f43f5e', zone: 'northpoint_mountains' },
  { name: 'BF Bifta Coastal Dune Buggy', manufacturer: 'BF Off-Road', subCategory: 'Dune Buggies', price: 24500, topSpeedKmh: 144, massKg: 740, powerKw: 135, seats: 2, drivetrain: 'RWD', domain: 'road_4wheel', color: '#eab308', zone: 'vice_bay_coast' },
  { name: 'BF Sidewinder Twin-Turbo Buggy', manufacturer: 'BF Off-Road', subCategory: 'Dune Buggies', price: 36000, topSpeedKmh: 168, massKg: 820, powerKw: 195, seats: 2, drivetrain: 'AWD', domain: 'road_4wheel', color: '#ef4444', zone: 'eastern_frontier' },
  { name: 'Vapid Wanderer Pop-Top Camper Van', manufacturer: 'Vapid Motors', subCategory: 'Camper Vans', price: 48000, topSpeedKmh: 138, massKg: 2450, powerKw: 140, seats: 4, drivetrain: 'RWD', domain: 'road_4wheel', color: '#0d9488', zone: 'lakewood_region' },
  { name: 'Brute Horizon Nomadic Camper Van', manufacturer: 'Brute Commercial', subCategory: 'Camper Vans', price: 62000, topSpeedKmh: 142, massKg: 2850, powerKw: 165, seats: 4, drivetrain: 'AWD', domain: 'road_4wheel', color: '#0284c7', zone: 'northpoint_forests' },
  { name: 'Brute Sovereign Class-A Motorhome', manufacturer: 'Brute Commercial', subCategory: 'Motorhomes', price: 145000, topSpeedKmh: 128, massKg: 7800, powerKw: 265, seats: 6, drivetrain: 'RWD', domain: 'road_4wheel', color: '#e2e8f0', zone: 'lakewood_region' },
  { name: 'MTL GrandTourer Luxury Motorhome', manufacturer: 'MTL Heavy', subCategory: 'Motorhomes', price: 210000, topSpeedKmh: 132, massKg: 9400, powerKw: 310, seats: 8, drivetrain: 'RWD', domain: 'road_4wheel', color: '#cbd5e1', zone: 'northpoint_mountains' },
];

// Category E — 36 Industrial & Construction Vehicles (Explicitly includes all 15 requested named models + 21 distinct work vehicles)
const INDUSTRIAL_SPECS: RawSpec[] = [
  // 15 Explicitly requested models
  { name: 'Brute Camper', manufacturer: 'Brute Commercial', subCategory: 'Utility Campers', price: 54000, topSpeedKmh: 134, massKg: 3200, powerKw: 155, seats: 4, drivetrain: 'RWD', domain: 'industrial_heavy', color: '#f8fafc', zone: 'lakewood_region' },
  { name: 'Brute Tipper', manufacturer: 'Brute Commercial', subCategory: 'Dump & Tipper Trucks', price: 92000, topSpeedKmh: 118, massKg: 8400, powerKw: 260, seats: 2, drivetrain: 'RWD', domain: 'industrial_heavy', color: '#f59e0b', zone: 'metrovale_industrial', attachment: 'tipper_bed' },
  { name: 'HVY Bulldozer', manufacturer: 'HVY Industries', subCategory: 'Earthmovers', price: 185000, topSpeedKmh: 42, massKg: 19500, powerKw: 310, seats: 1, drivetrain: 'AWD', domain: 'industrial_heavy', color: '#eab308', zone: 'metrovale_industrial', attachment: 'bucket' },
  { name: 'HVY Excavator', manufacturer: 'HVY Industries', subCategory: 'Excavators', price: 220000, topSpeedKmh: 38, massKg: 24000, powerKw: 340, seats: 1, drivetrain: 'AWD', domain: 'industrial_heavy', color: '#d97706', zone: 'eastern_frontier', attachment: 'bucket' },
  { name: 'HVY Mixer', manufacturer: 'HVY Industries', subCategory: 'Cement Mixers', price: 135000, topSpeedKmh: 108, massKg: 14200, powerKw: 295, seats: 2, drivetrain: 'RWD', domain: 'industrial_heavy', color: '#ca8a04', zone: 'metrovale_industrial', attachment: 'mixer_drum' },
  { name: 'JoBuilt Flatbed', manufacturer: 'JoBuilt Heavy', subCategory: 'Flatbed Haulers', price: 112000, topSpeedKmh: 124, massKg: 9800, powerKw: 280, seats: 2, drivetrain: 'RWD', domain: 'industrial_heavy', color: '#2563eb', zone: 'metrovale_industrial', attachment: 'tow_winch' },
  { name: 'JoBuilt Phantom', manufacturer: 'JoBuilt Heavy', subCategory: 'Prime Mover Semi-Trucks', price: 165000, topSpeedKmh: 142, massKg: 11200, powerKw: 440, seats: 2, drivetrain: 'RWD', domain: 'industrial_heavy', color: '#1e293b', zone: 'metrovale_industrial', attachment: 'tow_winch' },
  { name: 'JoBuilt Rubble', manufacturer: 'JoBuilt Heavy', subCategory: 'Dump Trucks', price: 148000, topSpeedKmh: 114, massKg: 15600, powerKw: 350, seats: 2, drivetrain: 'AWD', domain: 'industrial_heavy', color: '#b45309', zone: 'eastern_frontier', attachment: 'tipper_bed' },
  { name: 'MTL Packer', manufacturer: 'MTL Heavy', subCategory: 'Heavy Haulers', price: 154000, topSpeedKmh: 132, massKg: 11800, powerKw: 410, seats: 2, drivetrain: 'RWD', domain: 'industrial_heavy', color: '#dc2626', zone: 'metrovale_industrial', attachment: 'tow_winch' },
  { name: 'Maibatsu Mule', manufacturer: 'Maibatsu Commercial', subCategory: 'Box & Delivery Trucks', price: 78000, topSpeedKmh: 126, massKg: 6400, powerKw: 195, seats: 2, drivetrain: 'RWD', domain: 'industrial_heavy', color: '#e2e8f0', zone: 'vice_bay_central' },
  { name: 'Vapid Sadler', manufacturer: 'Vapid Commercial', subCategory: 'Heavy Duty Work Pickups', price: 58000, topSpeedKmh: 152, massKg: 2950, powerKw: 245, seats: 4, drivetrain: 'AWD', domain: 'industrial_heavy', color: '#334155', zone: 'eastern_frontier', attachment: 'tow_winch' },
  { name: 'Vapid Guardian', manufacturer: 'Vapid Commercial', subCategory: 'Industrial 4x4 Trucks', price: 86000, topSpeedKmh: 158, massKg: 3800, powerKw: 310, seats: 4, drivetrain: 'AWD', domain: 'industrial_heavy', color: '#1d4ed8', zone: 'northpoint_mountains', attachment: 'tow_winch' },
  { name: 'HVY Airtug', manufacturer: 'HVY Industries', subCategory: 'Airport Ground Support', price: 42000, topSpeedKmh: 65, massKg: 4200, powerKw: 120, seats: 2, drivetrain: 'RWD', domain: 'industrial_heavy', color: '#facc15', zone: 'eastern_frontier', attachment: 'tow_winch' },
  { name: 'HVY Lifta', manufacturer: 'HVY Industries', subCategory: 'Heavy Forklifts & Handlers', price: 64000, topSpeedKmh: 52, massKg: 5400, powerKw: 115, seats: 1, drivetrain: 'RWD', domain: 'industrial_heavy', color: '#f97316', zone: 'metrovale_industrial', attachment: 'forklift_tines' },
  { name: 'Nagasaki Caddy', manufacturer: 'Nagasaki Mobility', subCategory: 'Facility Utility Carts', price: 14500, topSpeedKmh: 48, massKg: 620, powerKw: 28, seats: 2, drivetrain: 'RWD', domain: 'industrial_heavy', color: '#0284c7', zone: 'metrovale_business', isElectric: true },
  // 21 additional distinct industrial vehicles covering all requested subtypes
  { name: 'HVY Warehouse Forklift 3000', manufacturer: 'HVY Industries', subCategory: 'Forklifts', price: 38000, topSpeedKmh: 44, massKg: 3900, powerKw: 85, seats: 1, drivetrain: 'RWD', domain: 'industrial_heavy', color: '#eab308', zone: 'metrovale_industrial', attachment: 'forklift_tines' },
  { name: 'JoBuilt FieldMaster 6150 Tractor', manufacturer: 'JoBuilt Agri', subCategory: 'Tractors', price: 95000, topSpeedKmh: 68, massKg: 6800, powerKw: 185, seats: 1, drivetrain: 'AWD', domain: 'industrial_heavy', color: '#16a34a', zone: 'eastern_frontier', attachment: 'tow_winch' },
  { name: 'JoBuilt Orchard Compact Tractor', manufacturer: 'JoBuilt Agri', subCategory: 'Tractors', price: 54000, topSpeedKmh: 58, massKg: 3800, powerKw: 110, seats: 1, drivetrain: 'AWD', domain: 'industrial_heavy', color: '#15803d', zone: 'lakewood_region', attachment: 'tow_winch' },
  { name: 'JoBuilt GoldenHarvest X9 Combine Harvester', manufacturer: 'JoBuilt Agri', subCategory: 'Combine Harvesters', price: 295000, topSpeedKmh: 45, massKg: 18500, powerKw: 420, seats: 1, drivetrain: 'AWD', domain: 'industrial_heavy', color: '#ca8a04', zone: 'eastern_frontier', attachment: 'harvester_header' },
  { name: 'HVY SmoothPave Drum Road Roller', manufacturer: 'HVY Industries', subCategory: 'Road Rollers', price: 118000, topSpeedKmh: 36, massKg: 13500, powerKw: 165, seats: 1, drivetrain: 'AWD', domain: 'industrial_heavy', color: '#f59e0b', zone: 'vice_bay_central' },
  { name: 'HVY Atlas 120T Mobile All-Terrain Crane', manufacturer: 'HVY Industries', subCategory: 'Cranes', price: 380000, topSpeedKmh: 82, massKg: 36000, powerKw: 450, seats: 2, drivetrain: 'AWD', domain: 'industrial_heavy', color: '#d97706', zone: 'metrovale_industrial', attachment: 'crane_boom' },
  { name: 'HVY Titan Wheel Loader 980', manufacturer: 'HVY Industries', subCategory: 'Wheel Loaders', price: 210000, topSpeedKmh: 48, massKg: 21500, powerKw: 320, seats: 1, drivetrain: 'AWD', domain: 'industrial_heavy', color: '#eab308', zone: 'eastern_frontier', attachment: 'bucket' },
  { name: 'HVY DualDig Backhoe Loader 420', manufacturer: 'HVY Industries', subCategory: 'Backhoe Loaders', price: 128000, topSpeedKmh: 54, massKg: 9200, powerKw: 145, seats: 1, drivetrain: 'AWD', domain: 'industrial_heavy', color: '#f59e0b', zone: 'sunridge_residential', attachment: 'bucket' },
  { name: 'MTL QuarryKing Articulated Dump Truck', manufacturer: 'MTL Heavy', subCategory: 'Dump Trucks', price: 245000, topSpeedKmh: 68, massKg: 26000, powerKw: 390, seats: 1, drivetrain: 'AWD', domain: 'industrial_heavy', color: '#ca8a04', zone: 'northpoint_mountains', attachment: 'tipper_bed' },
  { name: 'MTL ConcretePro Twin-Axle Cement Mixer', manufacturer: 'MTL Heavy', subCategory: 'Cement Mixers', price: 142000, topSpeedKmh: 105, massKg: 14800, powerKw: 310, seats: 2, drivetrain: 'RWD', domain: 'industrial_heavy', color: '#0284c7', zone: 'metrovale_business', attachment: 'mixer_drum' },
  { name: 'Brute EcoCycle Rear-Loader Garbage Truck', manufacturer: 'Brute Commercial', subCategory: 'Garbage Trucks', price: 125000, topSpeedKmh: 102, massKg: 13800, powerKw: 275, seats: 2, drivetrain: 'RWD', domain: 'industrial_heavy', color: '#15803d', zone: 'sunridge_residential', attachment: 'tipper_bed' },
  { name: 'Vapid Wrecker Pro Wrecker Tow Truck', manufacturer: 'Vapid Commercial', subCategory: 'Tow Trucks', price: 96000, topSpeedKmh: 128, massKg: 6200, powerKw: 260, seats: 2, drivetrain: 'RWD', domain: 'industrial_heavy', color: '#dc2626', zone: 'vice_bay_central', attachment: 'tow_winch' },
  { name: 'MTL HeavyRecovery Rotator Tow Truck', manufacturer: 'MTL Heavy', subCategory: 'Tow Trucks', price: 175000, topSpeedKmh: 118, massKg: 14500, powerKw: 380, seats: 2, drivetrain: 'RWD', domain: 'industrial_heavy', color: '#b91c1c', zone: 'metrovale_industrial', attachment: 'crane_boom' },
  { name: 'HVY AlpineBlizzard V-Blade Snowplough', manufacturer: 'HVY Industries', subCategory: 'Snowploughs', price: 138000, topSpeedKmh: 98, massKg: 12400, powerKw: 320, seats: 2, drivetrain: 'AWD', domain: 'industrial_heavy', color: '#ea580c', zone: 'northpoint_mountains', attachment: 'bucket' },
  { name: 'Brute SkyReach Boom Cherry Picker', manufacturer: 'Brute Commercial', subCategory: 'Cherry Pickers', price: 115000, topSpeedKmh: 110, massKg: 8200, powerKw: 210, seats: 2, drivetrain: 'RWD', domain: 'industrial_heavy', color: '#0284c7', zone: 'vice_bay_central', attachment: 'crane_boom' },
  { name: 'MTL FireGuard Aerial Ladder Fire Truck', manufacturer: 'MTL Heavy', subCategory: 'Fire Trucks', price: 265000, topSpeedKmh: 126, massKg: 16800, powerKw: 410, seats: 6, drivetrain: 'RWD', domain: 'industrial_heavy', color: '#dc2626', zone: 'vice_bay_central', attachment: 'crane_boom' },
  { name: 'MTL Airport Crash Tender Fire Truck', manufacturer: 'MTL Heavy', subCategory: 'Fire Trucks', price: 340000, topSpeedKmh: 132, massKg: 24000, powerKw: 580, seats: 4, drivetrain: 'AWD', domain: 'industrial_heavy', color: '#ef4444', zone: 'eastern_frontier' },
  { name: 'HVY Colossus 797 Ultra Mining Truck', manufacturer: 'HVY Industries', subCategory: 'Mining Trucks', price: 620000, topSpeedKmh: 64, massKg: 85000, powerKw: 1850, seats: 1, drivetrain: 'RWD', domain: 'industrial_heavy', color: '#eab308', zone: 'eastern_frontier', attachment: 'tipper_bed' },
  { name: 'HVY RockHaul 300 Quarry Mining Truck', manufacturer: 'HVY Industries', subCategory: 'Mining Trucks', price: 480000, topSpeedKmh: 68, massKg: 62000, powerKw: 1420, seats: 1, drivetrain: 'AWD', domain: 'industrial_heavy', color: '#d97706', zone: 'northpoint_mountains', attachment: 'tipper_bed' },
  { name: 'JoBuilt TimberPro Forestry Log Loader', manufacturer: 'JoBuilt Heavy', subCategory: 'Cranes', price: 195000, topSpeedKmh: 96, massKg: 17200, powerKw: 360, seats: 2, drivetrain: 'AWD', domain: 'industrial_heavy', color: '#15803d', zone: 'northpoint_forests', attachment: 'crane_boom' },
  { name: 'Brute Municipal Street Sweeper', manufacturer: 'Brute Commercial', subCategory: 'Utility Campers', price: 82000, topSpeedKmh: 84, massKg: 6800, powerKw: 160, seats: 2, drivetrain: 'RWD', domain: 'industrial_heavy', color: '#0ea5e9', zone: 'vice_bay_central' },
];

// Category F — 62 Cars & Road Vehicles
const ROAD_CAR_SPECS: RawSpec[] = [
  // Supercars & Hypercars (8)
  { name: 'Pegassi Solari V12', manufacturer: 'Pegassi Automobili', subCategory: 'Supercars', price: 285000, topSpeedKmh: 338, massKg: 1460, powerKw: 580, seats: 2, drivetrain: 'AWD', domain: 'road_4wheel', color: '#dc2626', zone: 'vice_bay_central' },
  { name: 'Grotti Tempesta GT', manufacturer: 'Grotti Italia', subCategory: 'Supercars', price: 265000, topSpeedKmh: 332, massKg: 1420, powerKw: 540, seats: 2, drivetrain: 'RWD', domain: 'road_4wheel', color: '#ef4444', zone: 'vice_bay_coast' },
  { name: 'Progen Valkyrie RS', manufacturer: 'Progen Performance', subCategory: 'Supercars', price: 320000, topSpeedKmh: 345, massKg: 1380, powerKw: 610, seats: 2, drivetrain: 'RWD', domain: 'road_4wheel', color: '#f97316', zone: 'metrovale_business' },
  { name: 'Overflod Aetherion Hyper-X', manufacturer: 'Overflod Sweden', subCategory: 'Hypercars', price: 1450000, topSpeedKmh: 412, massKg: 1340, powerKw: 1120, seats: 2, drivetrain: 'AWD', domain: 'road_4wheel', color: '#38bdf8', zone: 'metrovale_business' },
  { name: 'Truffade Chiron-V16 Nero', manufacturer: 'Truffade France', subCategory: 'Hypercars', price: 1850000, topSpeedKmh: 425, massKg: 1880, powerKw: 1180, seats: 2, drivetrain: 'AWD', domain: 'road_4wheel', color: '#1e3a8a', zone: 'vice_bay_central' },
  { name: 'Pegassi Zeno Hybrid Hyper', manufacturer: 'Pegassi Automobili', subCategory: 'Hypercars', price: 1280000, topSpeedKmh: 396, massKg: 1490, powerKw: 980, seats: 2, drivetrain: 'AWD', domain: 'road_4wheel', color: '#10b981', zone: 'vice_bay_coast' },
  { name: 'Dewbauchee Vagner Track Edition', manufacturer: 'Dewbauchee UK', subCategory: 'Hypercars', price: 960000, topSpeedKmh: 382, massKg: 1290, powerKw: 860, seats: 2, drivetrain: 'RWD', domain: 'road_4wheel', color: '#047857', zone: 'sunridge_entertainment' },
  { name: 'Pfister Comet SR2 Turbo', manufacturer: 'Pfister Germany', subCategory: 'Supercars', price: 235000, topSpeedKmh: 326, massKg: 1450, powerKw: 510, seats: 2, drivetrain: 'AWD', domain: 'road_4wheel', color: '#eab308', zone: 'vice_bay_central' },
  // Sports Cars, Muscle Cars & Classics (12)
  { name: 'Obey 9F Quattro Coupe', manufacturer: 'Obey Auto', subCategory: 'Sports Cars', price: 142000, topSpeedKmh: 298, massKg: 1560, powerKw: 420, seats: 2, drivetrain: 'AWD', domain: 'road_4wheel', color: '#2563eb', zone: 'vice_bay_central' },
  { name: 'Annis Elegy RH8 Twin-Turbo', manufacturer: 'Annis Japan', subCategory: 'Sports Cars', price: 118000, topSpeedKmh: 295, massKg: 1680, powerKw: 430, seats: 4, drivetrain: 'AWD', domain: 'road_4wheel', color: '#f8fafc', zone: 'sunridge_entertainment' },
  { name: 'Dinka Jester RR', manufacturer: 'Dinka Motors', subCategory: 'Sports Cars', price: 96000, topSpeedKmh: 278, massKg: 1490, powerKw: 340, seats: 2, drivetrain: 'RWD', domain: 'road_4wheel', color: '#f43f5e', zone: 'vice_bay_coast' },
  { name: ' Karin Sultan RS Turbo', manufacturer: 'Karin Motors', subCategory: 'Sports Cars', price: 84000, topSpeedKmh: 265, massKg: 1440, powerKw: 310, seats: 4, drivetrain: 'AWD', domain: 'road_4wheel', color: '#0284c7', zone: 'sunridge_residential' },
  { name: 'Vapid Dominator GTX', manufacturer: 'Vapid Motors', subCategory: 'Muscle Cars', price: 68000, topSpeedKmh: 268, massKg: 1720, powerKw: 380, seats: 4, drivetrain: 'RWD', domain: 'road_4wheel', color: '#b91c1c', zone: 'sunridge_entertainment' },
  { name: 'Bravado Gauntlet Hellfire', manufacturer: 'Bravado USA', subCategory: 'Muscle Cars', price: 82000, topSpeedKmh: 284, massKg: 1890, powerKw: 520, seats: 4, drivetrain: 'RWD', domain: 'road_4wheel', color: '#7c2d12', zone: 'eastern_frontier' },
  { name: 'Imponte Dukes 440 Charger', manufacturer: 'Imponte', subCategory: 'Muscle Cars', price: 59000, topSpeedKmh: 248, massKg: 1760, powerKw: 330, seats: 4, drivetrain: 'RWD', domain: 'road_4wheel', color: '#ea580c', zone: 'sunridge_residential' },
  { name: 'Declasse Sabre Turbo Custom', manufacturer: 'Declasse', subCategory: 'Muscle Cars', price: 64000, topSpeedKmh: 254, massKg: 1690, powerKw: 345, seats: 4, drivetrain: 'RWD', domain: 'road_4wheel', color: '#7e22ce', zone: 'vice_bay_coast' },
  { name: 'Grotti Stinger GT66 Classic', manufacturer: 'Grotti Italia', subCategory: 'Classic Cars', price: 390000, topSpeedKmh: 245, massKg: 1220, powerKw: 260, seats: 2, drivetrain: 'RWD', domain: 'road_4wheel', color: '#dc2626', zone: 'vice_bay_coast' },
  { name: 'Dewbauchee JB700 Heritage', manufacturer: 'Dewbauchee UK', subCategory: 'Classic Cars', price: 310000, topSpeedKmh: 238, massKg: 1340, powerKw: 240, seats: 2, drivetrain: 'RWD', domain: 'road_4wheel', color: '#94a3b8', zone: 'metrovale_business' },
  { name: 'Pegassi Torero 1988 Vintage', manufacturer: 'Pegassi Automobili', subCategory: 'Classic Cars', price: 420000, topSpeedKmh: 288, massKg: 1390, powerKw: 340, seats: 2, drivetrain: 'RWD', domain: 'road_4wheel', color: '#f8fafc', zone: 'vice_bay_central' },
  { name: 'Lampadati Casco Grand Tourer', manufacturer: 'Lampadati', subCategory: 'Classic Cars', price: 240000, topSpeedKmh: 232, massKg: 1310, powerKw: 225, seats: 2, drivetrain: 'RWD', domain: 'road_4wheel', color: '#1e40af', zone: 'lakewood_region' },
  // Luxury Sedans, Executive Cars, Hatchbacks, Convertibles & Limousines (12)
  { name: 'Enus Deity Presidential Sedan', manufacturer: 'Enus Luxury', subCategory: 'Luxury Sedans', price: 245000, topSpeedKmh: 255, massKg: 2380, powerKw: 440, seats: 4, drivetrain: 'AWD', domain: 'road_4wheel', color: '#0f172a', zone: 'metrovale_business' },
  { name: 'Benefactor Schafter V12 LWB', manufacturer: 'Benefactor', subCategory: 'Luxury Sedans', price: 165000, topSpeedKmh: 272, massKg: 2050, powerKw: 450, seats: 4, drivetrain: 'RWD', domain: 'road_4wheel', color: '#1e293b', zone: 'metrovale_business' },
  { name: 'Ubermacht Oracle XS Executive', manufacturer: 'Ubermacht', subCategory: 'Executive Cars', price: 92000, topSpeedKmh: 258, massKg: 1840, powerKw: 310, seats: 4, drivetrain: 'RWD', domain: 'road_4wheel', color: '#334155', zone: 'vice_bay_central' },
  { name: 'Obey Tailgater S Sport Sedan', manufacturer: 'Obey Auto', subCategory: 'Executive Cars', price: 88000, topSpeedKmh: 256, massKg: 1790, powerKw: 300, seats: 4, drivetrain: 'AWD', domain: 'road_4wheel', color: '#475569', zone: 'metrovale_business' },
  { name: 'Dinka Blista Kanjo Type-R', manufacturer: 'Dinka Motors', subCategory: 'Hatchbacks', price: 32000, topSpeedKmh: 228, massKg: 1240, powerKw: 195, seats: 4, drivetrain: 'FWD', domain: 'road_4wheel', color: '#eab308', zone: 'sunridge_residential' },
  { name: 'Burgerfahrzeug Club GTI Hatch', manufacturer: 'BF Auto', subCategory: 'Hatchbacks', price: 36000, topSpeedKmh: 236, massKg: 1320, powerKw: 210, seats: 4, drivetrain: 'FWD', domain: 'road_4wheel', color: '#dc2626', zone: 'sunridge_residential' },
  { name: 'Weeny Issi Metro Compact', manufacturer: 'Weeny UK', subCategory: 'Hatchbacks', price: 24000, topSpeedKmh: 198, massKg: 1120, powerKw: 135, seats: 4, drivetrain: 'FWD', domain: 'road_4wheel', color: '#0ea5e9', zone: 'vice_bay_central' },
  { name: 'Maxwell Asbo City Hatch', manufacturer: 'Maxwell', subCategory: 'Hatchbacks', price: 18500, topSpeedKmh: 182, massKg: 1050, powerKw: 105, seats: 4, drivetrain: 'FWD', domain: 'road_4wheel', color: '#10b981', zone: 'sunridge_residential' },
  { name: 'Enus Windsor Drop Convertible', manufacturer: 'Enus Luxury', subCategory: 'Convertibles', price: 215000, topSpeedKmh: 252, massKg: 2240, powerKw: 410, seats: 4, drivetrain: 'RWD', domain: 'road_4wheel', color: '#0284c7', zone: 'vice_bay_coast' },
  { name: 'Ubermacht Sentinel Cabrio', manufacturer: 'Ubermacht', subCategory: 'Convertibles', price: 78000, topSpeedKmh: 248, massKg: 1640, powerKw: 265, seats: 4, drivetrain: 'RWD', domain: 'road_4wheel', color: '#f43f5e', zone: 'vice_bay_coast' },
  { name: 'Dundreary Stretch VIP Limousine', manufacturer: 'Dundreary', subCategory: 'Limousines', price: 135000, topSpeedKmh: 205, massKg: 2950, powerKw: 280, seats: 8, drivetrain: 'RWD', domain: 'road_4wheel', color: '#0f172a', zone: 'sunridge_entertainment' },
  { name: 'Benefactor Turreted Executive Limo', manufacturer: 'Benefactor', subCategory: 'Limousines', price: 195000, topSpeedKmh: 218, massKg: 3400, powerKw: 390, seats: 6, drivetrain: 'AWD', domain: 'road_4wheel', color: '#1e293b', zone: 'metrovale_business' },
  // SUVs, Off-Road Vehicles & Pickup Trucks (10)
  { name: 'Gallivanter Baller ST-D SUV', manufacturer: 'Gallivanter', subCategory: 'SUVs', price: 112000, topSpeedKmh: 238, massKg: 2350, powerKw: 370, seats: 5, drivetrain: 'AWD', domain: 'road_4wheel', color: '#1e3a8a', zone: 'vice_bay_central' },
  { name: 'Enus Jubilee Luxury SUV', manufacturer: 'Enus Luxury', subCategory: 'SUVs', price: 185000, topSpeedKmh: 246, massKg: 2620, powerKw: 430, seats: 5, drivetrain: 'AWD', domain: 'road_4wheel', color: '#0f172a', zone: 'metrovale_business' },
  { name: 'Pegassi Toros Performance SUV', manufacturer: 'Pegassi Automobili', subCategory: 'SUVs', price: 198000, topSpeedKmh: 292, massKg: 2180, powerKw: 485, seats: 5, drivetrain: 'AWD', domain: 'road_4wheel', color: '#f59e0b', zone: 'vice_bay_coast' },
  { name: 'Canis Kamacho Trail 4x4', manufacturer: 'Canis Off-Road', subCategory: 'Off-Road Vehicles', price: 72000, topSpeedKmh: 198, massKg: 2280, powerKw: 265, seats: 4, drivetrain: 'AWD', domain: 'road_4wheel', color: '#b45309', zone: 'northpoint_mountains' },
  { name: 'Benefactor Dubsta 6x6 Expedition', manufacturer: 'Benefactor', subCategory: 'Off-Road Vehicles', price: 165000, topSpeedKmh: 208, massKg: 3650, powerKw: 410, seats: 6, drivetrain: 'AWD', domain: 'road_4wheel', color: '#334155', zone: 'northpoint_forests' },
  { name: 'Coil Brawler Baja Off-Roader', manufacturer: 'Coil Motors', subCategory: 'Off-Road Vehicles', price: 115000, topSpeedKmh: 224, massKg: 1950, powerKw: 340, seats: 2, drivetrain: 'AWD', domain: 'road_4wheel', color: '#dc2626', zone: 'eastern_frontier' },
  { name: 'Vapid Caracara 4x4 Raptor Pickup', manufacturer: 'Vapid Motors', subCategory: 'Pickup Trucks', price: 76000, topSpeedKmh: 214, massKg: 2580, powerKw: 335, seats: 4, drivetrain: 'AWD', domain: 'road_4wheel', color: '#2563eb', zone: 'eastern_frontier' },
  { name: 'Bravado Bison CrewCab Pickup', manufacturer: 'Bravado USA', subCategory: 'Pickup Trucks', price: 52000, topSpeedKmh: 196, massKg: 2420, powerKw: 260, seats: 4, drivetrain: 'AWD', domain: 'road_4wheel', color: '#15803d', zone: 'lakewood_region' },
  { name: 'Karin Everon Arctic Hilux Pickup', manufacturer: 'Karin Motors', subCategory: 'Pickup Trucks', price: 68000, topSpeedKmh: 192, massKg: 2340, powerKw: 245, seats: 4, drivetrain: 'AWD', domain: 'road_4wheel', color: '#f97316', zone: 'northpoint_mountains' },
  { name: 'Declasse Yosemite Rancher Pickup', manufacturer: 'Declasse', subCategory: 'Pickup Trucks', price: 46000, topSpeedKmh: 188, massKg: 2150, powerKw: 220, seats: 2, drivetrain: 'RWD', domain: 'road_4wheel', color: '#0284c7', zone: 'eastern_frontier' },
  // Electric Cars, Hybrids, Rally & Racing Cars (8)
  { name: 'Coil Raiden Plaid EV Sedan', manufacturer: 'Coil Motors', subCategory: 'Electric Cars', price: 108000, topSpeedKmh: 295, massKg: 2160, powerKw: 680, seats: 4, drivetrain: 'AWD', domain: 'road_4wheel', color: '#38bdf8', zone: 'metrovale_business', isElectric: true },
  { name: 'Pfister Neon Taycan EV GT', manufacturer: 'Pfister Germany', subCategory: 'Electric Cars', price: 145000, topSpeedKmh: 305, massKg: 2240, powerKw: 560, seats: 4, drivetrain: 'AWD', domain: 'road_4wheel', color: '#06b6d4', zone: 'vice_bay_central', isElectric: true },
  { name: 'Obey Omnis e-GT Electric', manufacturer: 'Obey Auto', subCategory: 'Electric Cars', price: 132000, topSpeedKmh: 288, massKg: 2190, powerKw: 510, seats: 4, drivetrain: 'AWD', domain: 'road_4wheel', color: '#10b981', zone: 'metrovale_business', isElectric: true },
  { name: 'Karin Dilettante Eco-Hybrid', manufacturer: 'Karin Motors', subCategory: 'Hybrid Cars', price: 29000, topSpeedKmh: 185, massKg: 1380, powerKw: 110, seats: 4, drivetrain: 'FWD', domain: 'road_4wheel', color: '#22c55e', zone: 'sunridge_residential' },
  { name: 'Ubermacht Revolter Plug-In Hybrid', manufacturer: 'Ubermacht', subCategory: 'Hybrid Cars', price: 98000, topSpeedKmh: 254, massKg: 1960, powerKw: 310, seats: 4, drivetrain: 'AWD', domain: 'road_4wheel', color: '#0ea5e9', zone: 'vice_bay_central' },
  { name: 'Vapid GB200 Group-B Rally Spec', manufacturer: 'Vapid Motorsport', subCategory: 'Rally Cars', price: 158000, topSpeedKmh: 262, massKg: 1180, powerKw: 380, seats: 2, drivetrain: 'AWD', domain: 'road_4wheel', color: '#f8fafc', zone: 'northpoint_forests' },
  { name: 'Karin Calico GTF Rally WRC', manufacturer: 'Karin Motorsport', subCategory: 'Rally Cars', price: 142000, topSpeedKmh: 258, massKg: 1260, powerKw: 340, seats: 2, drivetrain: 'AWD', domain: 'road_4wheel', color: '#dc2626', zone: 'northpoint_mountains' },
  { name: 'Progen PR4 Open-Wheel Formula Racer', manufacturer: 'Progen Motorsport', subCategory: 'Racing Cars', price: 890000, topSpeedKmh: 365, massKg: 740, powerKw: 690, seats: 1, drivetrain: 'RWD', domain: 'road_4wheel', color: '#ef4444', zone: 'sunridge_entertainment' },
  // Emergency, Public-Service & Commercial Road Fleet (12)
  { name: 'VBMP Interceptor Police Cruiser', manufacturer: 'Vapid Municipal', subCategory: 'Police Vehicles', price: 65000, topSpeedKmh: 258, massKg: 1880, powerKw: 310, seats: 4, drivetrain: 'AWD', domain: 'road_4wheel', color: '#1e3a8a', zone: 'vice_bay_central' },
  { name: 'VBMP Tactical Highway Pursuit SUV', manufacturer: 'Declasse Municipal', subCategory: 'Police Vehicles', price: 78000, topSpeedKmh: 242, massKg: 2450, powerKw: 340, seats: 5, drivetrain: 'AWD', domain: 'road_4wheel', color: '#1e40af', zone: 'metrovale_business' },
  { name: 'Vice Bay Medical Rapid Paramedic Ambulance', manufacturer: 'Brute Emergency', subCategory: 'Ambulances', price: 92000, topSpeedKmh: 185, massKg: 3800, powerKw: 240, seats: 4, drivetrain: 'RWD', domain: 'road_4wheel', color: '#f8fafc', zone: 'vice_bay_central' },
  { name: 'Northpoint Mountain Rescue 4x4 Ambulance', manufacturer: 'Vapid Emergency', subCategory: 'Ambulances', price: 105000, topSpeedKmh: 178, massKg: 3950, powerKw: 265, seats: 4, drivetrain: 'AWD', domain: 'road_4wheel', color: '#dc2626', zone: 'northpoint_mountains' },
  { name: 'MTL Metro Pumper Fire Engine', manufacturer: 'MTL Emergency', subCategory: 'Fire Engines', price: 225000, topSpeedKmh: 135, massKg: 14500, powerKw: 380, seats: 6, drivetrain: 'RWD', domain: 'road_4wheel', color: '#b91c1c', zone: 'vice_bay_central' },
  { name: 'Vapid Stanier Yellow Cab Taxi', manufacturer: 'Vapid Commercial', subCategory: 'Taxis', price: 34000, topSpeedKmh: 205, massKg: 1740, powerKw: 190, seats: 4, drivetrain: 'RWD', domain: 'road_4wheel', color: '#facc15', zone: 'vice_bay_central' },
  { name: 'Karin Asterope Metrovale Executive Taxi', manufacturer: 'Karin Motors', subCategory: 'Taxis', price: 38000, topSpeedKmh: 212, massKg: 1620, powerKw: 185, seats: 4, drivetrain: 'FWD', domain: 'road_4wheel', color: '#eab308', zone: 'metrovale_business' },
  { name: 'Brute Pony Express Parcel Delivery Van', manufacturer: 'Brute Commercial', subCategory: 'Delivery Vans', price: 42000, topSpeedKmh: 168, massKg: 2650, powerKw: 155, seats: 2, drivetrain: 'RWD', domain: 'road_4wheel', color: '#0284c7', zone: 'vice_bay_central' },
  { name: 'Vapid Speedo Refrigerated Food Van', manufacturer: 'Vapid Commercial', subCategory: 'Delivery Vans', price: 46000, topSpeedKmh: 172, massKg: 2780, powerKw: 165, seats: 2, drivetrain: 'RWD', domain: 'road_4wheel', color: '#10b981', zone: 'sunridge_residential' },
  { name: 'Brute CityTransit 40ft Metropolitan Bus', manufacturer: 'Brute Transit', subCategory: 'Buses', price: 165000, topSpeedKmh: 118, massKg: 12800, powerKw: 280, seats: 44, drivetrain: 'RWD', domain: 'road_4wheel', color: '#2563eb', zone: 'vice_bay_central' },
  { name: 'JoBuilt Hauler Aero Semi-Truck', manufacturer: 'JoBuilt Heavy', subCategory: 'Semi-Trucks', price: 172000, topSpeedKmh: 138, massKg: 11600, powerKw: 460, seats: 2, drivetrain: 'RWD', domain: 'road_4wheel', color: '#1e293b', zone: 'metrovale_industrial' },
  { name: 'MTL PetroHaul Fuel Tanker Truck', manufacturer: 'MTL Heavy', subCategory: 'Tanker Trucks', price: 188000, topSpeedKmh: 122, massKg: 16400, powerKw: 410, seats: 2, drivetrain: 'RWD', domain: 'road_4wheel', color: '#64748b', zone: 'metrovale_industrial' },
];

// Category G — 24 Motorcycles
const MOTORCYCLE_SPECS: RawSpec[] = [
  { name: 'Pegassi Bati 801RR Sportbike', manufacturer: 'Pegassi Moto', subCategory: 'Sports Bikes', price: 24500, topSpeedKmh: 288, massKg: 192, powerKw: 142, seats: 2, drivetrain: 'RWD', domain: 'motorcycle', color: '#dc2626', zone: 'vice_bay_central' },
  { name: 'Shitzu Hakuchou Aero Sport', manufacturer: 'Shitzu Japan', subCategory: 'Sports Bikes', price: 28000, topSpeedKmh: 298, massKg: 215, powerKw: 158, seats: 2, drivetrain: 'RWD', domain: 'motorcycle', color: '#2563eb', zone: 'metrovale_business' },
  { name: 'Dinka Double-T Street Fighter', manufacturer: 'Dinka Moto', subCategory: 'Sports Bikes', price: 21000, topSpeedKmh: 268, massKg: 188, powerKw: 125, seats: 2, drivetrain: 'RWD', domain: 'motorcycle', color: '#f97316', zone: 'sunridge_entertainment' },
  { name: 'Nagasaki Shinobi 1000R Superbike', manufacturer: 'Nagasaki Moto', subCategory: 'Superbikes', price: 36000, topSpeedKmh: 318, massKg: 195, powerKw: 168, seats: 1, drivetrain: 'RWD', domain: 'motorcycle', color: '#16a34a', zone: 'vice_bay_coast' },
  { name: 'Pegassi Vortex V4 Corsa Superbike', manufacturer: 'Pegassi Moto', subCategory: 'Superbikes', price: 42000, topSpeedKmh: 326, massKg: 186, powerKw: 176, seats: 1, drivetrain: 'RWD', domain: 'motorcycle', color: '#ef4444', zone: 'sunridge_entertainment' },
  { name: 'Principe Lectro KERS Superbike', manufacturer: 'Principe Moto', subCategory: 'Superbikes', price: 48000, topSpeedKmh: 322, massKg: 190, powerKw: 172, seats: 2, drivetrain: 'RWD', domain: 'motorcycle', color: '#0ea5e9', zone: 'metrovale_business' },
  { name: 'Western Nightblade V-Twin Cruiser', manufacturer: 'Western Motorcycle Co.', subCategory: 'Cruisers', price: 26500, topSpeedKmh: 218, massKg: 295, powerKw: 98, seats: 2, drivetrain: 'RWD', domain: 'motorcycle', color: '#0f172a', zone: 'vice_bay_coast' },
  { name: 'Western Bagger Chrome Custom', manufacturer: 'Western Motorcycle Co.', subCategory: 'Cruisers', price: 24000, topSpeedKmh: 205, massKg: 320, powerKw: 92, seats: 2, drivetrain: 'RWD', domain: 'motorcycle', color: '#7c2d12', zone: 'sunridge_residential' },
  { name: 'LCC Hexer Long-Fork Chopper', manufacturer: 'Liberty Choppers', subCategory: 'Cruisers', price: 27500, topSpeedKmh: 215, massKg: 280, powerKw: 96, seats: 2, drivetrain: 'RWD', domain: 'motorcycle', color: '#b45309', zone: 'eastern_frontier' },
  { name: 'Western Sovereign Grand Touring', manufacturer: 'Western Motorcycle Co.', subCategory: 'Touring Motorcycles', price: 31000, topSpeedKmh: 212, massKg: 365, powerKw: 108, seats: 2, drivetrain: 'RWD', domain: 'motorcycle', color: '#1e3a8a', zone: 'lakewood_region' },
  { name: 'Dinka Vindicator Luxury Tourer', manufacturer: 'Dinka Moto', subCategory: 'Touring Motorcycles', price: 34000, topSpeedKmh: 224, massKg: 350, powerKw: 118, seats: 2, drivetrain: 'RWD', domain: 'motorcycle', color: '#334155', zone: 'northpoint_mountains' },
  { name: 'Ubermacht R1250 Alpine Tourer', manufacturer: 'Ubermacht Moto', subCategory: 'Touring Motorcycles', price: 32500, topSpeedKmh: 228, massKg: 268, powerKw: 112, seats: 2, drivetrain: 'RWD', domain: 'motorcycle', color: '#0284c7', zone: 'northpoint_mountains' },
  { name: 'Maibatsu Manchez Scout 850 Adventure', manufacturer: 'Maibatsu Moto', subCategory: 'Adventure Bikes', price: 19500, topSpeedKmh: 215, massKg: 218, powerKw: 88, seats: 2, drivetrain: 'RWD', domain: 'motorcycle', color: '#d97706', zone: 'northpoint_forests' },
  { name: 'Dinka Enduro Twin-Trail Adventure', manufacturer: 'Dinka Moto', subCategory: 'Adventure Bikes', price: 18200, topSpeedKmh: 208, massKg: 212, powerKw: 82, seats: 2, drivetrain: 'RWD', domain: 'motorcycle', color: '#15803d', zone: 'eastern_frontier' },
  { name: 'Nagasaki BF400 Dakar Rally Bike', manufacturer: 'Nagasaki Moto', subCategory: 'Dirt Bikes', price: 14800, topSpeedKmh: 196, massKg: 142, powerKw: 64, seats: 1, drivetrain: 'RWD', domain: 'motorcycle', color: '#ea580c', zone: 'northpoint_mountains' },
  { name: 'Shitzu Vader 250 Trail Dirt Bike', manufacturer: 'Shitzu Japan', subCategory: 'Dirt Bikes', price: 11200, topSpeedKmh: 175, massKg: 126, powerKw: 48, seats: 1, drivetrain: 'RWD', domain: 'motorcycle', color: '#22c55e', zone: 'northpoint_forests' },
  { name: 'Pegassi Faggio Primavera Scooter', manufacturer: 'Pegassi Moto', subCategory: 'Scooters', price: 4800, topSpeedKmh: 108, massKg: 115, powerKw: 14, seats: 2, drivetrain: 'RWD', domain: 'motorcycle', color: '#38bdf8', zone: 'vice_bay_central' },
  { name: 'Pegassi Faggio Mod Vintage 64', manufacturer: 'Pegassi Moto', subCategory: 'Scooters', price: 6200, topSpeedKmh: 112, massKg: 124, powerKw: 16, seats: 2, drivetrain: 'RWD', domain: 'motorcycle', color: '#f43f5e', zone: 'vice_bay_coast' },
  { name: 'Nagasaki Strider 300 Maxi-Scooter', manufacturer: 'Nagasaki Moto', subCategory: 'Scooters', price: 7900, topSpeedKmh: 142, massKg: 168, powerKw: 26, seats: 2, drivetrain: 'RWD', domain: 'motorcycle', color: '#64748b', zone: 'metrovale_business' },
  { name: 'Coil VoltCycle Zero-SR Electric Moto', manufacturer: 'Coil Mobility', subCategory: 'Electric Motorcycles', price: 24500, topSpeedKmh: 245, massKg: 210, powerKw: 110, seats: 2, drivetrain: 'RWD', domain: 'motorcycle', color: '#06b6d4', zone: 'vice_bay_central', isElectric: true },
  { name: 'Western LiveWire EV Cruiser', manufacturer: 'Western Motorcycle Co.', subCategory: 'Electric Motorcycles', price: 27900, topSpeedKmh: 235, massKg: 245, powerKw: 105, seats: 2, drivetrain: 'RWD', domain: 'motorcycle', color: '#10b981', zone: 'metrovale_business', isElectric: true },
  { name: 'Pegassi Esskey Café Racer 1974', manufacturer: 'Pegassi Moto', subCategory: 'Classic Motorcycles', price: 18500, topSpeedKmh: 198, massKg: 182, powerKw: 68, seats: 2, drivetrain: 'RWD', domain: 'motorcycle', color: '#b45309', zone: 'lakewood_region' },
  { name: 'Principle Nemesis Heritage Twin', manufacturer: 'Principe Moto', subCategory: 'Classic Motorcycles', price: 19800, topSpeedKmh: 204, massKg: 188, powerKw: 72, seats: 2, drivetrain: 'RWD', domain: 'motorcycle', color: '#475569', zone: 'sunridge_residential' },
  { name: 'VBMP Highway Patrol Authority Bike', manufacturer: 'Western Municipal', subCategory: 'Police Motorcycles', price: 29500, topSpeedKmh: 232, massKg: 310, powerKw: 112, seats: 1, drivetrain: 'RWD', domain: 'motorcycle', color: '#1e3a8a', zone: 'vice_bay_central' },
];

function buildFullCatalog(): VehicleCatalogEntry[] {
  const groups: Array<{ category: VehicleCategoryCode; specs: RawSpec[] }> = [
    { category: 'A_AIRCRAFT', specs: AIRCRAFT_SPECS },
    { category: 'B_WATER', specs: WATER_SPECS },
    { category: 'C_RAIL', specs: RAIL_SPECS },
    { category: 'D_RECREATIONAL', specs: RECREATIONAL_SPECS },
    { category: 'E_INDUSTRIAL', specs: INDUSTRIAL_SPECS },
    { category: 'F_ROAD_CARS', specs: ROAD_CAR_SPECS },
    { category: 'G_MOTORCYCLES', specs: MOTORCYCLE_SPECS },
  ];

  const entries: VehicleCatalogEntry[] = [];
  let counter = 1;

  for (const group of groups) {
    for (const s of group.specs) {
      const slug = s.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_|_$/g, '');
      entries.push({
        id: `veh_${String(counter).padStart(3, '0')}_${slug}`,
        codeNumber: counter,
        name: s.name,
        manufacturer: s.manufacturer,
        category: group.category,
        categoryLabel: CATEGORY_LABELS[group.category],
        subCategory: s.subCategory,
        physicsDomain: s.domain,
        drivetrain: s.drivetrain,
        price: s.price,
        topSpeedKmh: s.topSpeedKmh,
        massKg: s.massKg,
        enginePowerKw: s.powerKw,
        seatCount: s.seats,
        fuelCapacityLitres: s.isElectric ? 100 : Math.max(15, Math.round(s.massKg * 0.04)),
        isElectric: s.isElectric,
        canLandOnWater: s.canLandOnWater,
        maxSubmergeDepthMeters: s.maxDepth,
        attachmentType: s.attachment ?? 'none',
        primaryColorHex: s.color,
        secondaryColorHex: '#0f172a',
        spawnZoneId: s.zone,
        description: `${s.manufacturer} ${s.subCategory} (${s.drivetrain} · ${s.topSpeedKmh} km/h · ${s.massKg.toLocaleString()} kg) engineered for ${s.zone.replace(/_/g, ' ')}.`,
      });
      counter++;
    }
  }

  return entries;
}

export const VEHICLE_CATALOG: VehicleCatalogEntry[] = buildFullCatalog();

export const TOTAL_VEHICLE_COUNT = VEHICLE_CATALOG.length; // 212 distinct vehicles

export function getVehicleById(id: string): VehicleCatalogEntry {
  return (
    VEHICLE_CATALOG.find((v) => v.id === id || v.name.toLowerCase() === id.toLowerCase()) ??
    VEHICLE_CATALOG.find((v) => v.name === 'Pegassi Solari V12') ??
    VEHICLE_CATALOG[0]
  );
}

/**
 * Multi-Domain Vehicle Physics Step:
 * Updates aircraft lift/pitch/roll/altitude, marine buoyancy/wave heave/submarine depth,
 * motorcycle lean angle, industrial mechanical attachments, gear shifting, and fuel/battery consumption.
 */
export function simulateMultiDomainVehicleStep(
  spec: VehicleCatalogEntry,
  prev: MultiDomainVehicleRuntimeState,
  inputs: {
    throttle: number; // -1 .. 1
    steer: number; // -1 .. 1
    altitudeControl: number; // -1 (descend/dive) .. 1 (climb/surface)
    attachmentControl: number; // -1 (lower) .. 1 (raise)
    speedMps: number;
    isRaining: boolean;
    dt: number;
  }
): MultiDomainVehicleRuntimeState {
  const dt = Math.min(0.05, Math.max(0.001, inputs.dt));
  let {
    altitudeMeters,
    pitchRad,
    rollRad,
    leanAngleRad,
    submergeDepthMeters,
    attachmentAngleNormalized,
    fuelRemainingPercent,
    mechanicalConditionPercent,
  } = prev;

  const absSpeed = Math.abs(inputs.speedMps);

  // 1. Aircraft Aerodynamics (Lift, Pitch, Roll, Altitude)
  if (spec.physicsDomain === 'aircraft') {
    const isRotor = spec.drivetrain === 'ROTOR';
    const minTakeoffSpeedMps = isRotor ? 0 : 12;
    const liftFactor = isRotor ? 1 : Math.min(1, absSpeed / Math.max(1, minTakeoffSpeedMps));
    const climbRate = inputs.altitudeControl * (isRotor ? 8.5 : 12.0 * liftFactor);
    altitudeMeters = Math.max(0, Math.min(450, altitudeMeters + climbRate * dt));
    pitchRad = -inputs.altitudeControl * 0.24 + inputs.throttle * 0.06;
    rollRad = -inputs.steer * 0.42;
  } else {
    altitudeMeters = Math.max(0, altitudeMeters - 9.81 * dt);
    pitchRad = inputs.throttle * -0.035;
    rollRad = inputs.steer * 0.04;
  }

  // 2. Submarine Depth & Marine Buoyancy
  if (spec.physicsDomain === 'submarine') {
    const maxDepth = spec.maxSubmergeDepthMeters ?? 250;
    submergeDepthMeters = Math.max(
      0,
      Math.min(maxDepth, submergeDepthMeters - inputs.altitudeControl * 6.5 * dt)
    );
  } else {
    submergeDepthMeters = 0;
  }

  // 3. Motorcycle Lean & Balance
  if (spec.physicsDomain === 'motorcycle') {
    const speedFactor = Math.min(1, absSpeed / 16);
    const targetLean = -inputs.steer * 0.58 * speedFactor;
    leanAngleRad += (targetLean - leanAngleRad) * Math.min(1, dt * 10);
  } else {
    leanAngleRad = 0;
  }

  // 4. Industrial & Construction Mechanical Attachments (buckets, cranes, forks, tippers)
  if (spec.attachmentType && spec.attachmentType !== 'none') {
    attachmentAngleNormalized = Math.max(
      0,
      Math.min(1, attachmentAngleNormalized + inputs.attachmentControl * 0.65 * dt)
    );
  }

  // 5. Gear Transmission (-1 Reverse, 1..6 Forward)
  let currentGear = 1;
  if (inputs.speedMps < -0.5) {
    currentGear = -1;
  } else {
    const speedKmh = absSpeed * 3.6;
    const ratio = speedKmh / Math.max(40, spec.topSpeedKmh);
    currentGear = Math.min(6, Math.max(1, Math.ceil(ratio * 6)));
  }

  // 6. Fuel / Battery usage & gentle mechanical wear
  const powerEffort = Math.abs(inputs.throttle) * 0.7 + (absSpeed > 1 ? 0.3 : 0);
  fuelRemainingPercent = Math.max(0, fuelRemainingPercent - powerEffort * 0.018 * dt);
  if (absSpeed > 2) {
    mechanicalConditionPercent = Math.max(15, mechanicalConditionPercent - 0.004 * dt);
  }

  return {
    vehicleId: spec.id,
    altitudeMeters,
    pitchRad,
    rollRad,
    leanAngleRad,
    submergeDepthMeters,
    attachmentAngleNormalized,
    fuelRemainingPercent,
    mechanicalConditionPercent,
    currentGear,
  };
}
