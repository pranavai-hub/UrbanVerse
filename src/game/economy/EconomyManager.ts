import { IslandZoneId } from '../world/cities/worldData';

export interface HonestJobContract {
  id: string;
  title: string;
  employerName: string;
  zoneId: IslandZoneId;
  category: 'Taxi' | 'Delivery' | 'Transit Bus' | 'Construction' | 'Vehicle Transport' | 'Farming' | 'Aviation & Marine';
  payPerShift: number;
  respectGain: number;
  requiredVehicleHint: string;
  description: string;
}

export interface LegitimateBusinessAsset {
  id: string;
  name: string;
  sector:
    | 'Restaurants'
    | 'Hotels'
    | 'Vehicle Dealerships'
    | 'Construction'
    | 'Logistics'
    | 'Aviation Services'
    | 'Maritime Services'
    | 'Farms'
    | 'Technology'
    | 'Property Development';
  zoneId: IslandZoneId;
  purchasePrice: number;
  dailyGrossRevenue: number;
  dailyOperatingCost: number;
  employeeCount: number;
  description: string;
}

export interface RealEstateProperty {
  id: string;
  name: string;
  tier: 'Starter Rental' | 'Urban Apartment' | 'Suburban Home' | 'Luxury Penthouse' | 'Alpine / Waterfront Villa';
  zoneId: IslandZoneId;
  purchasePrice: number; // 0 if starter rented room
  dailyRentExpenseOrIncome: number; // negative = rent expense, positive = rental yield if leased out
  garageSlots: number;
  coordinates: { x: number; z: number };
  description: string;
}

export const HONEST_JOBS_CATALOG: HonestJobContract[] = [
  {
    id: 'job_taxi_vice_bay',
    title: 'Ocean Drive Yellow Cab Shift',
    employerName: 'Vice Bay Metro Cab Co.',
    zoneId: 'vice_bay_central',
    category: 'Taxi',
    payPerShift: 650,
    respectGain: 10,
    requiredVehicleHint: 'Vapid Stanier Yellow Cab Taxi',
    description: 'Transport hotel guests and commuters between Ocean Drive, Coral Galleria, and Metrovale Station.',
  },
  {
    id: 'job_delivery_neon_bites',
    title: 'Express Food & Parcel Courier',
    employerName: 'Neon Bites Café & Pony Express',
    zoneId: 'vice_bay_central',
    category: 'Delivery',
    payPerShift: 520,
    respectGain: 8,
    requiredVehicleHint: 'Pegassi Faggio Scooter or Brute Pony Van',
    description: 'Deliver warm meals and commercial parcels across Vice Bay Central and Sunridge Residential.',
  },
  {
    id: 'job_transit_bus_route',
    title: 'Metropolitan Route-1 Bus Driver',
    employerName: 'Brute CityTransit Authority',
    zoneId: 'sunridge_residential',
    category: 'Transit Bus',
    payPerShift: 840,
    respectGain: 14,
    requiredVehicleHint: 'Brute CityTransit 40ft Metropolitan Bus',
    description: 'Drive scheduled passenger stops linking Sunridge Residential, Vice Bay Central, and Metrovale.',
  },
  {
    id: 'job_construction_haul',
    title: 'Heavy Aggregate & Excavator Shift',
    employerName: 'HVY Civic Infrastructure Corp.',
    zoneId: 'metrovale_industrial',
    category: 'Construction',
    payPerShift: 1250,
    respectGain: 18,
    requiredVehicleHint: 'HVY Excavator, Brute Tipper, or HVY Mixer',
    description: 'Operate heavy construction machinery and haul aggregate between Eastern Frontier Quarry and Metrovale.',
  },
  {
    id: 'job_vehicle_transporter',
    title: 'Showroom Supercar Flatbed Transport',
    employerName: 'Apex Auto Showroom & Arjun’s Garage',
    zoneId: 'vice_bay_central',
    category: 'Vehicle Transport',
    payPerShift: 1100,
    respectGain: 15,
    requiredVehicleHint: 'JoBuilt Flatbed or MTL Packer',
    description: 'Deliver newly imported vehicles safely from Harbour Trade docks to Apex Auto Showroom.',
  },
  {
    id: 'job_frontier_harvest',
    title: 'Golden Valley Cooperative Harvest Run',
    employerName: 'Eastern Frontier Agricultural Co-op',
    zoneId: 'eastern_frontier',
    category: 'Farming',
    payPerShift: 980,
    respectGain: 14,
    requiredVehicleHint: 'JoBuilt FieldMaster Tractor or Combine Harvester',
    description: 'Harvest grain crops in Eastern Frontier and transport produce to Lakewood and Vice Bay markets.',
  },
  {
    id: 'job_air_sea_charter',
    title: 'Island Seaplane & Marina Charter Pilot',
    employerName: 'Elena’s Horizon Air & Sea Charters',
    zoneId: 'vice_bay_coast',
    category: 'Aviation & Marine',
    payPerShift: 1650,
    respectGain: 22,
    requiredVehicleHint: 'Aether Pelagic Seaplane or Kestrel Swift Helicopter',
    description: 'Fly VIP passengers and emergency supplies between Vice Bay Marina, Mirror Lake, and Eastern Frontier.',
  },
];

export const LEGITIMATE_BUSINESS_CATALOG: LegitimateBusinessAsset[] = [
  {
    id: 'biz_neon_bites_franchise',
    name: 'Neon Bites Café & Roastery Flagship',
    sector: 'Restaurants',
    zoneId: 'vice_bay_central',
    purchasePrice: 18000,
    dailyGrossRevenue: 2400,
    dailyOperatingCost: 850,
    employeeCount: 14,
    description: 'High-footfall Ocean Drive café and bistro serving commuters, tourists, and creative studios.',
  },
  {
    id: 'biz_apex_auto_dealership',
    name: 'Apex Auto & Motorsport Dealership',
    sector: 'Vehicle Dealerships',
    zoneId: 'vice_bay_central',
    purchasePrice: 65000,
    dailyGrossRevenue: 7800,
    dailyOperatingCost: 2600,
    employeeCount: 28,
    description: 'Premier sports car, electric vehicle, and motorcycle dealership on Ocean Drive North.',
  },
  {
    id: 'biz_aethelgard_boutique_hotel',
    name: 'Aethelgard Oceanfront Hospitality Wing',
    sector: 'Hotels',
    zoneId: 'vice_bay_coast',
    purchasePrice: 110000,
    dailyGrossRevenue: 12500,
    dailyOperatingCost: 4200,
    employeeCount: 52,
    description: 'Five-star coastal hotel suites and conference lounge overlooking Vice Bay Beach.',
  },
  {
    id: 'biz_titan_island_logistics',
    name: 'Titan Inter-Zone Freight & Logistics',
    sector: 'Logistics',
    zoneId: 'metrovale_industrial',
    purchasePrice: 48000,
    dailyGrossRevenue: 5900,
    dailyOperatingCost: 2100,
    employeeCount: 36,
    description: 'Operates JoBuilt Phantom semi-trucks and delivery vans across all 10 island zones.',
  },
  {
    id: 'biz_hvy_civic_construction',
    name: 'Horizon Heavy Construction & Engineering',
    sector: 'Construction',
    zoneId: 'metrovale_industrial',
    purchasePrice: 85000,
    dailyGrossRevenue: 9800,
    dailyOperatingCost: 3400,
    employeeCount: 64,
    description: 'Municipal bridge, tunnel, and commercial high-rise contractor in Metrovale and Lakewood.',
  },
  {
    id: 'biz_elena_sky_charters',
    name: 'Celestia & Aether Executive Aviation Services',
    sector: 'Aviation Services',
    zoneId: 'eastern_frontier',
    purchasePrice: 125000,
    dailyGrossRevenue: 14800,
    dailyOperatingCost: 5100,
    employeeCount: 32,
    description: 'Seaplane, helicopter, and private jet charter network operating out of Eastern Frontier and Metrovale.',
  },
  {
    id: 'biz_azure_marina_slips',
    name: 'Azure Marina Charter & Drydock Services',
    sector: 'Maritime Services',
    zoneId: 'vice_bay_coast',
    purchasePrice: 72000,
    dailyGrossRevenue: 8400,
    dailyOperatingCost: 2900,
    employeeCount: 26,
    description: 'Yacht slips, ferry ticketing, and high-speed marine maintenance at Vice Bay Marina Pier.',
  },
  {
    id: 'biz_golden_valley_agribusiness',
    name: 'Golden Valley Organic Farms & Co-op',
    sector: 'Farms',
    zoneId: 'eastern_frontier',
    purchasePrice: 38000,
    dailyGrossRevenue: 4600,
    dailyOperatingCost: 1500,
    employeeCount: 40,
    description: 'Supplies fresh harvest, dairy, and timber products to restaurants and supermarkets island-wide.',
  },
  {
    id: 'biz_vanguard_cloud_tech',
    name: 'Vanguard Cloud & Autonomous Mobility Lab',
    sector: 'Technology',
    zoneId: 'metrovale_business',
    purchasePrice: 160000,
    dailyGrossRevenue: 18500,
    dailyOperatingCost: 6200,
    employeeCount: 75,
    description: 'FinTech and smart-grid software enterprise in Metrovale Financial Core.',
  },
  {
    id: 'biz_solstice_property_dev',
    name: 'Solstice Architectural & Property Development',
    sector: 'Property Development',
    zoneId: 'lakewood_region',
    purchasePrice: 210000,
    dailyGrossRevenue: 24500,
    dailyOperatingCost: 8100,
    employeeCount: 90,
    description: 'Co-founded with Celeste Morgan’s design studio to develop sustainable residential and commercial landmarks.',
  },
];

export const REAL_ESTATE_PROPERTIES: RealEstateProperty[] = [
  {
    id: 'prop_sunridge_rented_room',
    name: 'Sunridge Maple Terrace Rented Studio Room',
    tier: 'Starter Rental',
    zoneId: 'sunridge_residential',
    purchasePrice: 0,
    dailyRentExpenseOrIncome: -85,
    garageSlots: 1,
    coordinates: { x: -60, z: 18 },
    description: 'Phoenix Carter’s humble starting residence in Sunridge Residential. Modest daily rent with single parking spot.',
  },
  {
    id: 'prop_veridian_lofts_suite',
    name: 'Veridian Lofts Residence 4B',
    tier: 'Urban Apartment',
    zoneId: 'vice_bay_central',
    purchasePrice: 28000,
    dailyRentExpenseOrIncome: 450,
    garageSlots: 3,
    coordinates: { x: -38, z: -20 },
    description: 'Modern glass-fronted apartment overlooking Ocean Drive with private 3-car underground garage.',
  },
  {
    id: 'prop_lakewood_waterfront_home',
    name: 'Lakewood Causeway Harbourfront Townhouse',
    tier: 'Suburban Home',
    zoneId: 'lakewood_region',
    purchasePrice: 64000,
    dailyRentExpenseOrIncome: 950,
    garageSlots: 4,
    coordinates: { x: -38, z: 72 },
    description: 'Spacious lakeside residence with private boat dock and views of the Lakewood bridge.',
  },
  {
    id: 'prop_aethelgard_sky_penthouse',
    name: 'Aethelgard Luxury Suites Executive Penthouse',
    tier: 'Luxury Penthouse',
    zoneId: 'vice_bay_central',
    purchasePrice: 145000,
    dailyRentExpenseOrIncome: 2200,
    garageSlots: 8,
    coordinates: { x: -38, z: -20 },
    description: 'Panoramic rooftop penthouse with helipad access, concierge service, and 8-vehicle showroom garage.',
  },
  {
    id: 'prop_northpoint_mirror_villa',
    name: 'Mirror Lake Alpine Glass Villa & Heli-Pad',
    tier: 'Alpine / Waterfront Villa',
    zoneId: 'northpoint_mountains',
    purchasePrice: 240000,
    dailyRentExpenseOrIncome: 3600,
    garageSlots: 12,
    coordinates: { x: -60, z: -85 },
    description: 'Architectural masterpiece designed with Celeste Morgan overlooking Mirror Lake and Timberline Pass.',
  },
];

export function calculateDailyNetBusinessIncome(ownedBusinessIds: string[]): {
  dailyGross: number;
  dailyCost: number;
  dailyNet: number;
  totalEmployees: number;
} {
  let dailyGross = 0;
  let dailyCost = 0;
  let totalEmployees = 0;
  for (const id of ownedBusinessIds) {
    const biz = LEGITIMATE_BUSINESS_CATALOG.find((b) => b.id === id);
    if (biz) {
      dailyGross += biz.dailyGrossRevenue;
      dailyCost += biz.dailyOperatingCost;
      totalEmployees += biz.employeeCount;
    }
  }
  return {
    dailyGross,
    dailyCost,
    dailyNet: dailyGross - dailyCost,
    totalEmployees,
  };
}

export type TransactionCategory =
  | 'Salary'
  | 'Bank Transfer'
  | 'Shop Purchase'
  | 'Fuel & Maintenance'
  | 'Business Dividend'
  | 'Business Acquisition'
  | 'Real Estate'
  | 'Vehicle Purchase'
  | 'Mission Reward'
  | 'Legal Fine'
  | 'Civic Service';

export interface FinancialTransaction {
  id: string;
  timeLabel: string;
  category: TransactionCategory;
  description: string;
  amount: number; // positive = inflow, negative = outflow
  liquidNetWorthAfter: number;
}

export function formatGameHourLabel(hour: number): string {
  const h = Math.floor(hour) % 24;
  const m = Math.floor((hour - Math.floor(hour)) * 60);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const dh = h % 12 === 0 ? 12 : h % 12;
  return `${dh.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')} ${ampm}`;
}

export function createLedgerEntry(
  category: TransactionCategory,
  description: string,
  amount: number,
  liquidNetWorthAfter: number,
  gameHour: number
): FinancialTransaction {
  return {
    id: `tx_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
    timeLabel: formatGameHourLabel(gameHour),
    category,
    description,
    amount,
    liquidNetWorthAfter,
  };
}

