import { IslandZoneId } from '../world/cities/worldData';
import {
  FinancialTransaction,
  LEGITIMATE_BUSINESS_CATALOG,
  createLedgerEntry,
} from './EconomyManager';

export type PropertyCategory =
  | 'Apartment'
  | 'Residential House'
  | 'Luxury Villa'
  | 'Penthouse'
  | 'Commercial Shop'
  | 'Office'
  | 'Restaurant'
  | 'Warehouse'
  | 'Garage'
  | 'Industrial Property'
  | 'Hotel';

export const REQUIRED_11_PROPERTY_CATEGORIES: PropertyCategory[] = [
  'Apartment',
  'Residential House',
  'Luxury Villa',
  'Penthouse',
  'Commercial Shop',
  'Office',
  'Restaurant',
  'Warehouse',
  'Garage',
  'Industrial Property',
  'Hotel',
];

export type PropertyOwnershipStatus =
  | 'available'
  | 'owned'
  | 'rented_by_player'
  | 'leased_to_tenant';

export type PropertyFacility =
  | 'Bedroom & Sleep'
  | 'Wardrobe & Outfits'
  | 'Personal Safe & Storage'
  | 'Custom Furniture & Decor'
  | 'Private Garage'
  | 'Helipad'
  | 'Concierge Desk'
  | 'Commercial Retail Counter'
  | 'Executive Boardroom'
  | 'Commercial Kitchen & Dining'
  | 'Freight Loading Dock'
  | 'Hydraulic Service Bay'
  | 'Heavy Assembly Line';

export interface PropertyInteriorAccess {
  enterable: boolean;
  doorCoordinates: { x: number; y: number; z: number };
  interiorSpawn: { x: number; y: number; z: number };
  floorLevel: number;
  accessNotes: string;
}

export interface WorldPropertyDefinition {
  id: string;
  name: string;
  category: PropertyCategory;
  locationLabel: string;
  zoneId: IslandZoneId;
  settlementId: string;
  buildingId: string;
  purchasePrice: number;
  dailyMaintenanceCost: number;
  dailyBaseRent: number;
  garageSlots: number;
  isResidential: boolean;
  isCommercial: boolean;
  coordinates: { x: number; z: number };
  forSaleSignPos: { x: number; y: number; z: number };
  interiorAccess: PropertyInteriorAccess;
  facilities: PropertyFacility[];
  defaultGrossRevenuePerDay?: number;
  defaultOperatingExpensePerDay?: number;
  defaultStaffCount?: number;
  description: string;
}

export const PHASE6_PROPERTY_DATABASE: WorldPropertyDefinition[] = [
  {
    id: 'prop_veridian_lofts_suite',
    name: 'Veridian Lofts Residence 4B',
    category: 'Apartment',
    locationLabel: 'Ocean Drive West, Vice Bay City',
    zoneId: 'vice_bay_central',
    settlementId: 'vice_bay_city',
    buildingId: 'bldg_veridian_residences',
    purchasePrice: 28000,
    dailyMaintenanceCost: 95,
    dailyBaseRent: 545,
    garageSlots: 3,
    isResidential: true,
    isCommercial: false,
    coordinates: { x: -38, z: -20 },
    forSaleSignPos: { x: -34.5, y: 0, z: -18.5 },
    interiorAccess: {
      enterable: true,
      doorCoordinates: { x: -36, y: 0, z: -20 },
      interiorSpawn: { x: -49.5, y: 0, z: -20 },
      floorLevel: 1,
      accessNotes: 'Walk through the east glass lobby entrance or take the Veridian residential lift to Floor 2.',
    },
    facilities: [
      'Bedroom & Sleep',
      'Wardrobe & Outfits',
      'Personal Safe & Storage',
      'Custom Furniture & Decor',
      'Private Garage',
    ],
    description:
      'Modern glass-fronted apartment overlooking Ocean Drive with two-floor loft living, wardrobe, personal safe, and 3-car garage.',
  },
  {
    id: 'prop_sunridge_rented_room',
    name: 'Sunridge Maple Terrace Courtyard House',
    category: 'Residential House',
    locationLabel: 'Maple Terrace, Sunridge Hills',
    zoneId: 'sunridge_residential',
    settlementId: 'sunridge_hills',
    buildingId: 'bldg_veridian_residences',
    purchasePrice: 16500,
    dailyMaintenanceCost: 60,
    dailyBaseRent: 310,
    garageSlots: 2,
    isResidential: true,
    isCommercial: false,
    coordinates: { x: -13600, z: 5400 },
    forSaleSignPos: { x: -56, y: 0, z: 18 },
    interiorAccess: {
      enterable: true,
      doorCoordinates: { x: -36, y: 0, z: -20 },
      interiorSpawn: { x: -46, y: 0, z: -22 },
      floorLevel: 0,
      accessNotes: 'Direct courtyard doorway with starter bedroom, wardrobe closet, and driveway bay.',
    },
    facilities: [
      'Bedroom & Sleep',
      'Wardrobe & Outfits',
      'Personal Safe & Storage',
      'Custom Furniture & Decor',
      'Private Garage',
    ],
    description:
      'Phoenix Carter’s starter residence in Sunridge Residential. Can be leased daily or purchased outright as a permanent home.',
  },
  {
    id: 'prop_lakewood_waterfront_home',
    name: 'Lakewood Causeway Harbourfront Townhouse',
    category: 'Residential House',
    locationLabel: 'South Causeway Waterfront, Zenith Lake & Riverview',
    zoneId: 'lakewood_region',
    settlementId: 'riverview_town',
    buildingId: 'bldg_solstice_club',
    purchasePrice: 64000,
    dailyMaintenanceCost: 180,
    dailyBaseRent: 1130,
    garageSlots: 4,
    isResidential: true,
    isCommercial: false,
    coordinates: { x: -17200, z: -7050 },
    forSaleSignPos: { x: -34, y: 0, z: 70 },
    interiorAccess: {
      enterable: true,
      doorCoordinates: { x: 16, y: 0, z: 60 },
      interiorSpawn: { x: 24, y: 0, z: 59 },
      floorLevel: 0,
      accessNotes: 'Waterfront terrace entrance with private boat slip access and 4-car residential garage.',
    },
    facilities: [
      'Bedroom & Sleep',
      'Wardrobe & Outfits',
      'Personal Safe & Storage',
      'Custom Furniture & Decor',
      'Private Garage',
    ],
    description:
      'Spacious two-story harbourfront townhouse with private boat dock, customisable timber interior, and 4-car garage.',
  },
  {
    id: 'prop_northpoint_mirror_villa',
    name: 'Mirror Lake Alpine Glass Villa & Heli-Pad',
    category: 'Luxury Villa',
    locationLabel: 'Mirror Lake Overlook, Frostpeak Mountains',
    zoneId: 'northpoint_mountains',
    settlementId: 'zenith_lake',
    buildingId: 'bldg_palm_hotel',
    purchasePrice: 240000,
    dailyMaintenanceCost: 620,
    dailyBaseRent: 4220,
    garageSlots: 12,
    isResidential: true,
    isCommercial: false,
    coordinates: { x: -10400, z: -5350 },
    forSaleSignPos: { x: -55, y: 0, z: -82 },
    interiorAccess: {
      enterable: true,
      doorCoordinates: { x: -16, y: 0, z: 20 },
      interiorSpawn: { x: -28, y: 4.2, z: 22 },
      floorLevel: 1,
      accessNotes: 'Private alpine glass pavilion entrance with heated 12-car gallery and executive helipad.',
    },
    facilities: [
      'Bedroom & Sleep',
      'Wardrobe & Outfits',
      'Personal Safe & Storage',
      'Custom Furniture & Decor',
      'Private Garage',
      'Helipad',
      'Concierge Desk',
    ],
    description:
      'Architectural masterpiece designed with Celeste Morgan overlooking Mirror Lake and Frostpeak Pass.',
  },
  {
    id: 'prop_aethelgard_sky_penthouse',
    name: 'Aethelgard Luxury Suites Executive Penthouse',
    category: 'Penthouse',
    locationLabel: 'Aethelgard Bay Tower Sky Deck, Vice Bay City',
    zoneId: 'vice_bay_central',
    settlementId: 'vice_bay_city',
    buildingId: 'bldg_aethelgard_tower',
    purchasePrice: 145000,
    dailyMaintenanceCost: 410,
    dailyBaseRent: 2610,
    garageSlots: 8,
    isResidential: true,
    isCommercial: false,
    coordinates: { x: -24, z: -20 },
    forSaleSignPos: { x: -14.5, y: 0, z: -18.5 },
    interiorAccess: {
      enterable: true,
      doorCoordinates: { x: -16, y: 0, z: -20 },
      interiorSpawn: { x: -25, y: 4.2, z: -25 },
      floorLevel: 1,
      accessNotes: 'Enter Aethelgard Bay Tower ground lobby and ride the high-speed executive lift to Floor 2.',
    },
    facilities: [
      'Bedroom & Sleep',
      'Wardrobe & Outfits',
      'Personal Safe & Storage',
      'Custom Furniture & Decor',
      'Private Garage',
      'Helipad',
      'Concierge Desk',
    ],
    description:
      'Panoramic rooftop penthouse with helipad access, private concierge, designer furniture suite, and 8-vehicle showroom garage.',
  },
  {
    id: 'prop_coral_galleria_boutique',
    name: 'Coral Galleria Flagship Commercial Shop',
    category: 'Commercial Shop',
    locationLabel: 'Coral Galleria Mall, Vice Bay Central',
    zoneId: 'vice_bay_central',
    settlementId: 'vice_bay_city',
    buildingId: 'bldg_coral_mall',
    purchasePrice: 42000,
    dailyMaintenanceCost: 160,
    dailyBaseRent: 780,
    garageSlots: 2,
    isResidential: false,
    isCommercial: true,
    coordinates: { x: -46, z: 20 },
    forSaleSignPos: { x: -34.5, y: 0, z: 18.5 },
    interiorAccess: {
      enterable: true,
      doorCoordinates: { x: -36, y: 0, z: 20 },
      interiorSpawn: { x: -46, y: 0, z: 16 },
      floorLevel: 0,
      accessNotes: 'Walk directly into Coral Galleria’s ground-floor retail concourse and supermarket checkout.',
    },
    facilities: ['Commercial Retail Counter', 'Personal Safe & Storage', 'Private Garage'],
    defaultGrossRevenuePerDay: 3400,
    defaultOperatingExpensePerDay: 1180,
    defaultStaffCount: 16,
    description:
      'High-traffic retail storefront and organic market inside Coral Galleria with full inventory & staff management.',
  },
  {
    id: 'prop_aethelgard_corporate_floor',
    name: 'Aethelgard Tower Commercial Office Floor',
    category: 'Office',
    locationLabel: 'Metrovale Financial Core & Aethelgard Corridor',
    zoneId: 'metrovale_business',
    settlementId: 'metrovale_city',
    buildingId: 'bldg_aethelgard_tower',
    purchasePrice: 88000,
    dailyMaintenanceCost: 290,
    dailyBaseRent: 1580,
    garageSlots: 4,
    isResidential: false,
    isCommercial: true,
    coordinates: { x: -2400, z: -5400 },
    forSaleSignPos: { x: -14.5, y: 0, z: -23.5 },
    interiorAccess: {
      enterable: true,
      doorCoordinates: { x: -16, y: 0, z: -20 },
      interiorSpawn: { x: -24, y: 0, z: -21 },
      floorLevel: 0,
      accessNotes: 'Ground atrium corporate reception and Floor 2 boardroom strategy suite.',
    },
    facilities: ['Executive Boardroom', 'Concierge Desk', 'Personal Safe & Storage', 'Private Garage'],
    defaultGrossRevenuePerDay: 6800,
    defaultOperatingExpensePerDay: 2350,
    defaultStaffCount: 34,
    description:
      'Class-A commercial office headquarters equipped with financial terminals, conference rooms, and corporate lease revenue.',
  },
  {
    id: 'prop_solstice_marina_bistro',
    name: 'Solstice Bay Waterfront Restaurant & Bistro',
    category: 'Restaurant',
    locationLabel: 'Marina Pier South, Vice Bay Coast',
    zoneId: 'vice_bay_coast',
    settlementId: 'vice_bay_city',
    buildingId: 'bldg_solstice_club',
    purchasePrice: 76000,
    dailyMaintenanceCost: 260,
    dailyBaseRent: 1420,
    garageSlots: 3,
    isResidential: false,
    isCommercial: true,
    coordinates: { x: 24, z: 60 },
    forSaleSignPos: { x: 14.5, y: 0, z: 58 },
    interiorAccess: {
      enterable: true,
      doorCoordinates: { x: 16, y: 0, z: 60 },
      interiorSpawn: { x: 26, y: 0, z: 58 },
      floorLevel: 0,
      accessNotes: 'Enter through the west promenade doors to access the chef counter, dining room, and acoustic stage.',
    },
    facilities: ['Commercial Kitchen & Dining', 'Concierge Desk', 'Personal Safe & Storage'],
    defaultGrossRevenuePerDay: 6100,
    defaultOperatingExpensePerDay: 2150,
    defaultStaffCount: 24,
    description:
      'Acclaimed coastal restaurant and live music venue serving fresh seafood and gourmet dining on the Vice Bay waterfront.',
  },
  {
    id: 'prop_harbour_freight_warehouse',
    name: 'Harbour Exchange Logistics & Bonded Warehouse',
    category: 'Warehouse',
    locationLabel: 'Port Royale Deep-Water Maritime Terminal',
    zoneId: 'lakewood_region',
    settlementId: 'port_royale_harbor',
    buildingId: 'bldg_harbour_exchange',
    purchasePrice: 54000,
    dailyMaintenanceCost: 195,
    dailyBaseRent: 990,
    garageSlots: 6,
    isResidential: false,
    isCommercial: true,
    coordinates: { x: -100, z: 7400 },
    forSaleSignPos: { x: -14.5, y: 0, z: 58 },
    interiorAccess: {
      enterable: true,
      doorCoordinates: { x: -16, y: 0, z: 60 },
      interiorSpawn: { x: -25, y: 0, z: 60 },
      floorLevel: 0,
      accessNotes: 'East entrance leading into the bonded storage hall, vault desk, and freight dispatch floor.',
    },
    facilities: ['Freight Loading Dock', 'Personal Safe & Storage', 'Private Garage'],
    defaultGrossRevenuePerDay: 4700,
    defaultOperatingExpensePerDay: 1620,
    defaultStaffCount: 22,
    description:
      'High-capacity commercial warehouse and freight distribution hub servicing Port Royale Harbor and Vice Bay retailers.',
  },
  {
    id: 'prop_vice_underground_garage',
    name: 'Vice Bay Underground Service & Fleet Garage',
    category: 'Garage',
    locationLabel: 'South Boulevard Ramp, Vice Bay Central',
    zoneId: 'vice_bay_central',
    settlementId: 'vice_bay_city',
    buildingId: 'bldg_vice_parking_garage',
    purchasePrice: 39000,
    dailyMaintenanceCost: 130,
    dailyBaseRent: 720,
    garageSlots: 16,
    isResidential: false,
    isCommercial: true,
    coordinates: { x: 24, z: 85 },
    forSaleSignPos: { x: 13.5, y: 0, z: 82 },
    interiorAccess: {
      enterable: true,
      doorCoordinates: { x: 14, y: 0, z: 85 },
      interiorSpawn: { x: 26, y: 0, z: 85 },
      floorLevel: 0,
      accessNotes: 'Drive or walk straight down the west vehicle ramp into the 16-bay hydraulic service concourse.',
    },
    facilities: ['Hydraulic Service Bay', 'Private Garage', 'Personal Safe & Storage'],
    defaultGrossRevenuePerDay: 3150,
    defaultOperatingExpensePerDay: 980,
    defaultStaffCount: 12,
    description:
      'Commercial 16-vehicle underground storage garage and hydraulic tuning center generating daily parking & service revenue.',
  },
  {
    id: 'prop_ironridge_foundry_plant',
    name: 'Ironridge Heavy Industrial Assembly & Logistics Plant',
    category: 'Industrial Property',
    locationLabel: 'Ironridge Industrial Corridor & Apex North',
    zoneId: 'metrovale_industrial',
    settlementId: 'ironridge_industrial',
    buildingId: 'bldg_apex_showroom',
    purchasePrice: 115000,
    dailyMaintenanceCost: 420,
    dailyBaseRent: 2150,
    garageSlots: 10,
    isResidential: false,
    isCommercial: true,
    coordinates: { x: -1100, z: -3300 },
    forSaleSignPos: { x: 13.0, y: 0, z: -11.5 },
    interiorAccess: {
      enterable: true,
      doorCoordinates: { x: 16, y: 0, z: -20 },
      interiorSpawn: { x: 26, y: 0, z: -20 },
      floorLevel: 0,
      accessNotes: 'West industrial bay doors with heavy machinery staging and diagnostic telemetry console.',
    },
    facilities: ['Heavy Assembly Line', 'Freight Loading Dock', 'Hydraulic Service Bay', 'Private Garage'],
    defaultGrossRevenuePerDay: 9400,
    defaultOperatingExpensePerDay: 3450,
    defaultStaffCount: 48,
    description:
      'Heavy industrial manufacturing and automotive engineering plant supplying commercial fleets across all 17 island settlements.',
  },
  {
    id: 'prop_grand_vice_bay_hotel',
    name: 'Grand Vice Bay Oceanfront Hotel & Resort',
    category: 'Hotel',
    locationLabel: 'Ocean Drive Central, Vice Bay City',
    zoneId: 'vice_bay_coast',
    settlementId: 'vice_bay_city',
    buildingId: 'bldg_palm_hotel',
    purchasePrice: 195000,
    dailyMaintenanceCost: 560,
    dailyBaseRent: 3450,
    garageSlots: 10,
    isResidential: true,
    isCommercial: true,
    coordinates: { x: -24, z: 20 },
    forSaleSignPos: { x: -14.5, y: 0, z: 18.5 },
    interiorAccess: {
      enterable: true,
      doorCoordinates: { x: -16, y: 0, z: 20 },
      interiorSpawn: { x: -24, y: 0, z: 18 },
      floorLevel: 0,
      accessNotes: 'Enter through the east palm-lined porte-cochère into the Grand Lobby or take the panoramic lift to Floor 2 Suites.',
    },
    facilities: [
      'Concierge Desk',
      'Bedroom & Sleep',
      'Wardrobe & Outfits',
      'Personal Safe & Storage',
      'Custom Furniture & Decor',
      'Private Garage',
      'Commercial Kitchen & Dining',
    ],
    defaultGrossRevenuePerDay: 14200,
    defaultOperatingExpensePerDay: 4950,
    defaultStaffCount: 58,
    description:
      'Flagship five-star oceanfront hotel offering both personal penthouse residence privileges and high-yield hospitality operations.',
  },
];

export interface PropertySearchFilter {
  category?: PropertyCategory | 'all';
  zoneId?: IslandZoneId | 'all';
  ownershipFilter?: 'all' | 'available' | 'owned' | 'rented';
  maxPrice?: number;
  searchQuery?: string;
}

export function filterWorldProperties(
  properties: WorldPropertyDefinition[],
  ownedIds: string[],
  rentalAgreements: Record<string, PropertyRentalAgreement>,
  filter: PropertySearchFilter
): WorldPropertyDefinition[] {
  return properties.filter((prop) => {
    if (filter.category && filter.category !== 'all' && prop.category !== filter.category) {
      return false;
    }
    if (filter.zoneId && filter.zoneId !== 'all' && prop.zoneId !== filter.zoneId) {
      return false;
    }
    if (typeof filter.maxPrice === 'number' && filter.maxPrice > 0 && prop.purchasePrice > filter.maxPrice) {
      return false;
    }
    const isOwned = ownedIds.includes(prop.id);
    const agreement = rentalAgreements[prop.id];
    const isRented = Boolean(agreement && agreement.active);

    if (filter.ownershipFilter === 'available' && (isOwned || isRented)) {
      return false;
    }
    if (filter.ownershipFilter === 'owned' && !isOwned) {
      return false;
    }
    if (filter.ownershipFilter === 'rented' && !isRented) {
      return false;
    }
    if (filter.searchQuery && filter.searchQuery.trim().length > 0) {
      const q = filter.searchQuery.toLowerCase();
      const hay = `${prop.name} ${prop.category} ${prop.locationLabel} ${prop.description}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export interface PropertyTransactionRecord {
  id: string;
  propertyId: string;
  propertyName: string;
  category: PropertyCategory;
  action: 'purchase' | 'sale' | 'tenant_lease' | 'player_rent' | 'interior_upgrade';
  amount: number;
  timeLabel: string;
  netWorthAfter: number;
}

export interface ResidenceOutfitDefinition {
  id: string;
  name: string;
  styleTag: string;
  jacketColorHex: number;
  trouserColorHex: number;
  accentColorHex: number;
  reputationBonus: number;
  description: string;
}

export const RESIDENCE_WARDROBE_OUTFITS: ResidenceOutfitDefinition[] = [
  {
    id: 'outfit_ocean_drive_streetwear',
    name: 'Ocean Drive UV Streetwear Jacket',
    styleTag: 'Signature Urban',
    jacketColorHex: 0x1e293b,
    trouserColorHex: 0x0f172a,
    accentColorHex: 0x38bdf8,
    reputationBonus: 5,
    description: 'Phoenix Carter’s signature midnight jacket with cyan UV trim.',
  },
  {
    id: 'outfit_metrovale_executive_suit',
    name: 'Metrovale Executive Bespoke Suit',
    styleTag: 'Corporate & Banking',
    jacketColorHex: 0x1e1b4b,
    trouserColorHex: 0x1e293b,
    accentColorHex: 0xfacc15,
    reputationBonus: 15,
    description: 'Tailored indigo wool blazer and gold lapel pin for Aethelgard boardroom negotiations.',
  },
  {
    id: 'outfit_solstice_evening_gala',
    name: 'Solstice Marina Crimson Velvet Blazer',
    styleTag: 'Luxury Hospitality',
    jacketColorHex: 0x9f1239,
    trouserColorHex: 0x0f172a,
    accentColorHex: 0xfef08a,
    reputationBonus: 18,
    description: 'Evening gala attire worn at Solstice Bay Restaurant & Grand Hotel VIP lounges.',
  },
  {
    id: 'outfit_apex_motorsport_leather',
    name: 'Apex Racing Carbon & Emerald Jacket',
    styleTag: 'Motorsport Spec',
    jacketColorHex: 0x065f46,
    trouserColorHex: 0x111827,
    accentColorHex: 0x10b981,
    reputationBonus: 12,
    description: 'Lightweight track jacket engineered by Apex Luxury Showroom.',
  },
  {
    id: 'outfit_frostpeak_alpine_parka',
    name: 'Frostpeak Summit Insulated Parka',
    styleTag: 'Alpine Expedition',
    jacketColorHex: 0x0284c7,
    trouserColorHex: 0x334155,
    accentColorHex: 0xf8fafc,
    reputationBonus: 10,
    description: 'All-weather mountain parka built for Mirror Lake and Frostpeak Pass.',
  },
  {
    id: 'outfit_coastal_marina_linen',
    name: 'Paradise Beach Coastal Linen Ensemble',
    styleTag: 'Resort & Yachting',
    jacketColorHex: 0x0d9488,
    trouserColorHex: 0x1e293b,
    accentColorHex: 0x2dd4bf,
    reputationBonus: 10,
    description: 'Breezy turquoise coastal jacket tailored for Marina Pier and yacht charters.',
  },
];

export interface PersonalStorageItem {
  id: string;
  name: string;
  category: 'Document' | 'Collectible' | 'Equipment' | 'Valuable';
  estimatedValue: number;
  description: string;
}

export const RESIDENCE_STORAGE_ITEMS: PersonalStorageItem[] = [
  {
    id: 'item_aethelgard_property_deed_folio',
    name: 'Vice Bay Master Land Registry Portfolio',
    category: 'Document',
    estimatedValue: 2500,
    description: 'Official stamped property deeds and architectural blueprints for Vice Bay and Metrovale.',
  },
  {
    id: 'item_celeste_studio_sketchbook',
    name: 'Celeste Morgan’s Mirror Lake Architectural Model',
    category: 'Collectible',
    estimatedValue: 4800,
    description: 'Hand-crafted scale model of the Mirror Lake Alpine Glass Villa co-designed with Celeste.',
  },
  {
    id: 'item_apex_titanium_tool_case',
    name: 'Apex Motorsport Diagnostic & Telemetry Rig',
    category: 'Equipment',
    estimatedValue: 3200,
    description: 'Portable ECU calibration deck and precision torque wrench kit.',
  },
  {
    id: 'item_metrovale_reserve_bullion',
    name: 'Urbanverse National Bank Reserve Bond Certificate',
    category: 'Valuable',
    estimatedValue: 10000,
    description: 'Bearer municipal bond certificate insured by the Metrovale Central Reserve.',
  },
  {
    id: 'item_marina_compass_chronograph',
    name: 'Port Royale Maritime Chronograph Watch',
    category: 'Valuable',
    estimatedValue: 6400,
    description: 'Limited-edition harbourmaster timepiece in brushed platinum.',
  },
];

export interface InteriorFurnitureOption {
  id: string;
  slot: 'sofa' | 'lighting' | 'art' | 'workstation';
  name: string;
  price: number;
  colorHex: number;
  comfortBonus: number;
  description: string;
}

export const INTERIOR_FURNITURE_CATALOG: InteriorFurnitureOption[] = [
  {
    id: 'furn_sofa_nordic_slate',
    slot: 'sofa',
    name: 'Nordic Slate Modular Sectional',
    price: 0,
    colorHex: 0x334155,
    comfortBonus: 5,
    description: 'Standard woven slate-grey lounge sofa.',
  },
  {
    id: 'furn_sofa_italian_cognac',
    slot: 'sofa',
    name: 'Italian Cognac Leather Chesterfield',
    price: 2400,
    colorHex: 0xb45309,
    comfortBonus: 15,
    description: 'Hand-stitched full-grain cognac leather lounge suite.',
  },
  {
    id: 'furn_sofa_ocean_velvet',
    slot: 'sofa',
    name: 'Aethelgard Royal Cyan Velvet Lounge',
    price: 3600,
    colorHex: 0x0284c7,
    comfortBonus: 22,
    description: 'Designer curved velvet sofa with brushed brass base.',
  },
  {
    id: 'furn_light_warm_ambient',
    slot: 'lighting',
    name: 'Warm Studio Architectural Sconces',
    price: 0,
    colorHex: 0xfef08a,
    comfortBonus: 5,
    description: 'Balanced warm-white recessed architectural lighting.',
  },
  {
    id: 'furn_light_sunset_gold',
    slot: 'lighting',
    name: 'Solstice Sunset Chandelier & Cove Rig',
    price: 1850,
    colorHex: 0xf59e0b,
    comfortBonus: 14,
    description: 'Golden-hour pendant chandelier and indirect ceiling cove illumination.',
  },
  {
    id: 'furn_light_cyber_aqua',
    slot: 'lighting',
    name: 'Ocean Drive Cyan Acoustic Light Panels',
    price: 2200,
    colorHex: 0x38bdf8,
    comfortBonus: 18,
    description: 'Soft diffused coastal cyan architectural wall panels.',
  },
  {
    id: 'furn_art_coastal_canvas',
    slot: 'art',
    name: 'Vice Bay Coastline Panoramic Triptych',
    price: 0,
    colorHex: 0x0ea5e9,
    comfortBonus: 4,
    description: 'Framed aerial photography of Ocean Drive and Paradise Beach.',
  },
  {
    id: 'furn_art_celeste_sculpture',
    slot: 'art',
    name: 'Celeste Morgan Bronze & Glass Kinetic Sculpture',
    price: 4200,
    colorHex: 0xfacc15,
    comfortBonus: 25,
    description: 'Original gallery centerpiece crafted in brushed bronze and optical glass.',
  },
  {
    id: 'furn_work_standard_desk',
    slot: 'workstation',
    name: 'Oak Study Desk & Dual Monitors',
    price: 0,
    colorHex: 0x475569,
    comfortBonus: 5,
    description: 'Clean executive desk with dual financial monitors.',
  },
  {
    id: 'furn_work_architect_command',
    slot: 'workstation',
    name: 'Vanguard Triple-Display Trading & CAD Suite',
    price: 4900,
    colorHex: 0x10b981,
    comfortBonus: 28,
    description: 'Carbon-fiber command desk with real-time island market and architectural telemetry.',
  },
];

export interface PropertyInteriorCustomizationState {
  propertyId: string;
  sofaId: string;
  lightingId: string;
  artId: string;
  workstationId: string;
  totalInvested: number;
}

export function createDefaultInteriorCustomization(
  propertyId: string
): PropertyInteriorCustomizationState {
  return {
    propertyId,
    sofaId: 'furn_sofa_nordic_slate',
    lightingId: 'furn_light_warm_ambient',
    artId: 'furn_art_coastal_canvas',
    workstationId: 'furn_work_standard_desk',
    totalInvested: 0,
  };
}

export interface TenantNPCProfile {
  id: string;
  name: string;
  occupation: string;
  reliabilityRating: number; // 1..100
  preferredCategory: 'residential' | 'commercial' | 'both';
  rentPremiumMultiplier: number;
  bio: string;
}

export const REAL_ESTATE_TENANT_NPCS: TenantNPCProfile[] = [
  {
    id: 'tenant_liam_oconnor',
    name: 'Liam O’Connor',
    occupation: 'Marine Structural Engineer',
    reliabilityRating: 98,
    preferredCategory: 'residential',
    rentPremiumMultiplier: 1.08,
    bio: 'Senior bridge engineer working on the Port Royale and Lakewood crossings. Always pays rent on time.',
  },
  {
    id: 'tenant_sofia_rossi',
    name: 'Sofia Rossi',
    occupation: 'Coral Galleria Fashion Buyer',
    reliabilityRating: 95,
    preferredCategory: 'both',
    rentPremiumMultiplier: 1.12,
    bio: 'Boutique director seeking high-visibility Ocean Drive residences and retail spaces.',
  },
  {
    id: 'tenant_kenji_takahashi',
    name: 'Kenji Takahashi',
    occupation: 'Vanguard FinTech Quantitative Analyst',
    reliabilityRating: 99,
    preferredCategory: 'both',
    rentPremiumMultiplier: 1.15,
    bio: 'Executive analyst commuting between Metrovale Financial Core and Aethelgard Bay Tower.',
  },
  {
    id: 'tenant_amara_okafor',
    name: 'Chef Amara Okafor',
    occupation: 'Coastal Culinary Restaurateur',
    reliabilityRating: 96,
    preferredCategory: 'commercial',
    rentPremiumMultiplier: 1.14,
    bio: 'Award-winning hospitality operator expanding waterfront dining and hotel catering across Vice Bay.',
  },
  {
    id: 'tenant_julian_vance',
    name: 'Dr. Julian Vance',
    occupation: 'Horizon College Research Fellow',
    reliabilityRating: 97,
    preferredCategory: 'residential',
    rentPremiumMultiplier: 1.05,
    bio: 'Environmental oceanographer lecturing at Horizon Coastal College.',
  },
  {
    id: 'tenant_nadia_al_mansoor',
    name: 'Nadia Al-Mansoor',
    occupation: 'Port Royale Freight & Customs Director',
    reliabilityRating: 99,
    preferredCategory: 'commercial',
    rentPremiumMultiplier: 1.18,
    bio: 'Operates bonded logistics warehouses and commercial fleet garages across the island.',
  },
];

export interface PropertyRentalAgreement {
  propertyId: string;
  role: 'player_is_landlord' | 'player_is_tenant';
  tenantNpcId: string | null;
  tenantName: string;
  dailyRentAmount: number;
  dailyMaintenanceCost: number;
  active: boolean;
  signedAtLabel: string;
}

export type BusinessOpeningHoursMode =
  | 'standard_day'
  | 'extended_18h'
  | '24_7_operations';

export interface CommercialBusinessOperationState {
  propertyOrBusinessId: string;
  name: string;
  assignedEmployees: number;
  recommendedEmployees: number;
  openingHoursMode: BusinessOpeningHoursMode;
  stockLevelPercent: number; // 0..100
  businessReputation: number; // 0..100
  baseDailyGrossRevenue: number;
  baseDailyOperatingCost: number;
}

export interface CommercialProfitAndLossReport {
  propertyOrBusinessId: string;
  name: string;
  openingHoursLabel: string;
  assignedEmployees: number;
  stockLevelPercent: number;
  businessReputation: number;
  dailyGrossSales: number;
  dailyPayrollAndOperatingCost: number;
  dailyPropertyMaintenance: number;
  dailyNetProfit: number;
  stockConsumedPercent: number;
  statusNote: string;
}

export function createDefaultCommercialOperation(
  id: string
): CommercialBusinessOperationState | null {
  const prop = PHASE6_PROPERTY_DATABASE.find((p) => p.id === id && p.isCommercial);
  if (prop) {
    return {
      propertyOrBusinessId: prop.id,
      name: prop.name,
      assignedEmployees: prop.defaultStaffCount ?? 16,
      recommendedEmployees: prop.defaultStaffCount ?? 16,
      openingHoursMode: 'extended_18h',
      stockLevelPercent: 92,
      businessReputation: 84,
      baseDailyGrossRevenue: prop.defaultGrossRevenuePerDay ?? 3600,
      baseDailyOperatingCost: prop.defaultOperatingExpensePerDay ?? 1250,
    };
  }
  const biz = LEGITIMATE_BUSINESS_CATALOG.find((b) => b.id === id);
  if (biz) {
    return {
      propertyOrBusinessId: biz.id,
      name: biz.name,
      assignedEmployees: biz.employeeCount,
      recommendedEmployees: biz.employeeCount,
      openingHoursMode: 'extended_18h',
      stockLevelPercent: 90,
      businessReputation: 85,
      baseDailyGrossRevenue: biz.dailyGrossRevenue,
      baseDailyOperatingCost: biz.dailyOperatingCost,
    };
  }
  return null;
}

export function calculateCommercialProfitAndLoss(
  op: CommercialBusinessOperationState,
  dailyPropertyMaintenance = 0
): CommercialProfitAndLossReport {
  const hoursMultiplier =
    op.openingHoursMode === '24_7_operations'
      ? 1.24
      : op.openingHoursMode === 'extended_18h'
        ? 1.1
        : 0.92;
  const hoursCostMultiplier =
    op.openingHoursMode === '24_7_operations'
      ? 1.32
      : op.openingHoursMode === 'extended_18h'
        ? 1.12
        : 0.9;

  const staffRatio = Math.max(
    0.25,
    Math.min(1.35, op.assignedEmployees / Math.max(1, op.recommendedEmployees))
  );
  const stockFactor =
    op.stockLevelPercent <= 0
      ? 0.05
      : op.stockLevelPercent < 25
        ? 0.45 + (op.stockLevelPercent / 25) * 0.35
        : Math.min(1.12, 0.8 + (op.stockLevelPercent / 100) * 0.32);
  const repFactor = 0.65 + (Math.max(10, Math.min(100, op.businessReputation)) / 100) * 0.5;

  const dailyGrossSales = Math.round(
    op.baseDailyGrossRevenue * hoursMultiplier * Math.min(1.22, staffRatio) * stockFactor * repFactor
  );
  const dailyPayrollAndOperatingCost = Math.round(
    op.baseDailyOperatingCost * hoursCostMultiplier * (0.4 + 0.6 * staffRatio)
  );
  const dailyNetProfit =
    dailyGrossSales - dailyPayrollAndOperatingCost - dailyPropertyMaintenance;

  const stockConsumedPercent = Math.min(
    op.stockLevelPercent,
    Math.round(12 * hoursMultiplier * Math.min(1.2, staffRatio))
  );

  const openingHoursLabel =
    op.openingHoursMode === '24_7_operations'
      ? '24/7 Continuous (00:00 – 24:00)'
      : op.openingHoursMode === 'extended_18h'
        ? 'Extended Commercial (06:00 – 24:00)'
        : 'Standard Day Shift (08:00 – 20:00)';

  const statusNote =
    op.stockLevelPercent < 20
      ? 'Low stock warning — replenish wholesale inventory to prevent revenue loss.'
      : staffRatio < 0.75
        ? 'Understaffed — assign additional staff to reach optimal customer throughput.'
        : 'Operations optimal — customer satisfaction and reputation trending upward.';

  return {
    propertyOrBusinessId: op.propertyOrBusinessId,
    name: op.name,
    openingHoursLabel,
    assignedEmployees: op.assignedEmployees,
    stockLevelPercent: op.stockLevelPercent,
    businessReputation: op.businessReputation,
    dailyGrossSales,
    dailyPayrollAndOperatingCost,
    dailyPropertyMaintenance,
    dailyNetProfit,
    stockConsumedPercent,
    statusNote,
  };
}

export function calculatePropertyResaleValue(
  prop: WorldPropertyDefinition,
  interiorState?: PropertyInteriorCustomizationState
): number {
  const baseResale = Math.round(prop.purchasePrice * 0.85);
  const furnitureRecovery = Math.round((interiorState?.totalInvested ?? 0) * 0.75);
  return baseResale + furnitureRecovery;
}

export interface EconomicCycleSettlementResult {
  settledDayNumber: number;
  rentalIncomeCollected: number;
  propertyMaintenancePaid: number;
  playerRentPaid: number;
  commercialGrossRevenue: number;
  commercialOperatingExpenses: number;
  commercialNetProfit: number;
  totalNetBankDelta: number;
  updatedCommercialOperations: Record<string, CommercialBusinessOperationState>;
  newLedgerEntries: FinancialTransaction[];
  summaryBanner: string;
}

/**
 * Scheduled daily economic settlement engine (runs once per scheduled day / sleep cycle / manual audit,
 * never per-frame, with idempotency guard against duplicate payments on the same day number).
 */
export function runScheduledEconomicSettlement(params: {
  dayNumber: number;
  lastSettledDayNumber: number;
  ownedPropertyIds: string[];
  ownedBusinessIds: string[];
  rentalAgreements: Record<string, PropertyRentalAgreement>;
  commercialOperations: Record<string, CommercialBusinessOperationState>;
  currentCredits: number;
  currentBankBalance: number;
  timeOfDay: number;
}): EconomicCycleSettlementResult | null {
  if (params.dayNumber <= params.lastSettledDayNumber) {
    return null; // Prevent duplicate settlement on the same economic cycle day
  }

  let rentalIncomeCollected = 0;
  let propertyMaintenancePaid = 0;
  let playerRentPaid = 0;
  let commercialGrossRevenue = 0;
  let commercialOperatingExpenses = 0;

  const updatedCommercialOperations: Record<string, CommercialBusinessOperationState> = {
    ...params.commercialOperations,
  };
  const newLedgerEntries: FinancialTransaction[] = [];
  let runningNetWorth = params.currentCredits + params.currentBankBalance;

  // 1. Owned Properties: Maintenance & Landlord Rental Agreements
  for (const propId of params.ownedPropertyIds) {
    const prop = PHASE6_PROPERTY_DATABASE.find((p) => p.id === propId);
    if (!prop) continue;
    propertyMaintenancePaid += prop.dailyMaintenanceCost;

    const agreement = params.rentalAgreements[propId];
    if (agreement && agreement.active && agreement.role === 'player_is_landlord') {
      rentalIncomeCollected += agreement.dailyRentAmount;
    }
  }

  // 2. Player-as-Tenant Rental Agreements (if renting a residence not owned outright)
  for (const agreement of Object.values(params.rentalAgreements)) {
    if (
      agreement.active &&
      agreement.role === 'player_is_tenant' &&
      !params.ownedPropertyIds.includes(agreement.propertyId)
    ) {
      playerRentPaid += agreement.dailyRentAmount;
    }
  }

  // 3. Commercial Properties & Owned Businesses P&L
  const activeCommercialIds = Array.from(
    new Set([
      ...params.ownedPropertyIds.filter((id) =>
        PHASE6_PROPERTY_DATABASE.some((p) => p.id === id && p.isCommercial)
      ),
      ...params.ownedBusinessIds,
    ])
  );

  for (const id of activeCommercialIds) {
    // If a commercial property is leased out to a passive tenant, skip active store P&L to avoid double-counting
    const lease = params.rentalAgreements[id];
    if (lease && lease.active && lease.role === 'player_is_landlord') {
      continue;
    }

    const op =
      updatedCommercialOperations[id] ?? createDefaultCommercialOperation(id);
    if (!op) continue;

    const pnl = calculateCommercialProfitAndLoss(op, 0);
    commercialGrossRevenue += pnl.dailyGrossSales;
    commercialOperatingExpenses += pnl.dailyPayrollAndOperatingCost;

    const nextStock = Math.max(0, op.stockLevelPercent - pnl.stockConsumedPercent);
    const repDelta = nextStock >= 25 && op.assignedEmployees >= op.recommendedEmployees * 0.8 ? 2 : -3;
    updatedCommercialOperations[id] = {
      ...op,
      stockLevelPercent: nextStock,
      businessReputation: Math.max(15, Math.min(100, op.businessReputation + repDelta)),
    };
  }

  if (rentalIncomeCollected > 0) {
    runningNetWorth += rentalIncomeCollected;
    newLedgerEntries.push(
      createLedgerEntry(
        'Real Estate',
        `Scheduled tenant rent collection (Day #${params.dayNumber})`,
        rentalIncomeCollected,
        runningNetWorth,
        params.timeOfDay
      )
    );
  }

  const totalPropertyOutflow = propertyMaintenancePaid + playerRentPaid;
  if (totalPropertyOutflow > 0) {
    runningNetWorth -= totalPropertyOutflow;
    newLedgerEntries.push(
      createLedgerEntry(
        'Real Estate',
        `Recurring property maintenance ($${propertyMaintenancePaid}) & lease bills ($${playerRentPaid})`,
        -totalPropertyOutflow,
        runningNetWorth,
        params.timeOfDay
      )
    );
  }

  const commercialNetProfit = commercialGrossRevenue - commercialOperatingExpenses;
  if (activeCommercialIds.length > 0 && commercialNetProfit !== 0) {
    runningNetWorth += commercialNetProfit;
    newLedgerEntries.push(
      createLedgerEntry(
        'Business Dividend',
        `Commercial P&L Settlement (Sales $${commercialGrossRevenue.toLocaleString()} − OpEx $${commercialOperatingExpenses.toLocaleString()})`,
        commercialNetProfit,
        runningNetWorth,
        params.timeOfDay
      )
    );
  }

  const totalNetBankDelta =
    rentalIncomeCollected - totalPropertyOutflow + commercialNetProfit;

  return {
    settledDayNumber: params.dayNumber,
    rentalIncomeCollected,
    propertyMaintenancePaid,
    playerRentPaid,
    commercialGrossRevenue,
    commercialOperatingExpenses,
    commercialNetProfit,
    totalNetBankDelta,
    updatedCommercialOperations,
    newLedgerEntries,
    summaryBanner: `DAY #${params.dayNumber} ECONOMIC SETTLEMENT: NET ${
      totalNetBankDelta >= 0 ? '+' : '-'
    }$${Math.abs(totalNetBankDelta).toLocaleString()} (RENT +$${rentalIncomeCollected.toLocaleString()} · BIZ +$${commercialNetProfit.toLocaleString()} · BILLS -$${totalPropertyOutflow.toLocaleString()})`,
  };
}

export interface Phase6EconomySaveSnapshot {
  bankBalance: number;
  financialLedger: FinancialTransaction[];
  ownedPropertyIds: string[];
  ownedBusinessIds: string[];
  viewedPropertyIds: string[];
  preferredResidenceId: string;
  propertyPurchaseHistory: PropertyTransactionRecord[];
  propertyInteriorCustomizations: Record<string, PropertyInteriorCustomizationState>;
  rentalAgreements: Record<string, PropertyRentalAgreement>;
  commercialOperations: Record<string, CommercialBusinessOperationState>;
  activeOutfitId: string;
  storedPersonalItemIds: string[];
  economicDayNumber: number;
  lastEconomicSettlementDay: number;
}

const PHASE6_STORAGE_KEY = 'urbanverse_phase6_economy_v1';
let memoryPhase6Snapshot: Phase6EconomySaveSnapshot | null = null;

export function savePhase6EconomySnapshot(snapshot: Phase6EconomySaveSnapshot): void {
  memoryPhase6Snapshot = JSON.parse(JSON.stringify(snapshot)) as Phase6EconomySaveSnapshot;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(PHASE6_STORAGE_KEY, JSON.stringify(snapshot));
    }
  } catch {
    // ignore storage errors
  }
}

export function parsePhase6EconomySnapshot(rawJson: string | null): Phase6EconomySaveSnapshot | null {
  if (!rawJson || typeof rawJson !== 'string') return null;
  try {
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    if (
      typeof parsed.bankBalance !== 'number' ||
      !Number.isFinite(parsed.bankBalance) ||
      !Array.isArray(parsed.financialLedger) ||
      !Array.isArray(parsed.ownedPropertyIds) ||
      !Array.isArray(parsed.ownedBusinessIds) ||
      !Array.isArray(parsed.viewedPropertyIds) ||
      typeof parsed.preferredResidenceId !== 'string' ||
      !Array.isArray(parsed.propertyPurchaseHistory) ||
      typeof parsed.propertyInteriorCustomizations !== 'object' ||
      parsed.propertyInteriorCustomizations === null ||
      Array.isArray(parsed.propertyInteriorCustomizations) ||
      typeof parsed.rentalAgreements !== 'object' ||
      parsed.rentalAgreements === null ||
      Array.isArray(parsed.rentalAgreements) ||
      typeof parsed.commercialOperations !== 'object' ||
      parsed.commercialOperations === null ||
      Array.isArray(parsed.commercialOperations) ||
      typeof parsed.activeOutfitId !== 'string' ||
      !Array.isArray(parsed.storedPersonalItemIds) ||
      typeof parsed.economicDayNumber !== 'number' ||
      !Number.isFinite(parsed.economicDayNumber) ||
      typeof parsed.lastEconomicSettlementDay !== 'number' ||
      !Number.isFinite(parsed.lastEconomicSettlementDay)
    ) {
      return null;
    }

    return {
      bankBalance: Math.max(0, parsed.bankBalance),
      financialLedger: parsed.financialLedger as FinancialTransaction[],
      ownedPropertyIds: parsed.ownedPropertyIds.filter((v): v is string => typeof v === 'string'),
      ownedBusinessIds: parsed.ownedBusinessIds.filter((v): v is string => typeof v === 'string'),
      viewedPropertyIds: parsed.viewedPropertyIds.filter((v): v is string => typeof v === 'string'),
      preferredResidenceId: parsed.preferredResidenceId,
      propertyPurchaseHistory: parsed.propertyPurchaseHistory as PropertyTransactionRecord[],
      propertyInteriorCustomizations:
        parsed.propertyInteriorCustomizations as Record<string, PropertyInteriorCustomizationState>,
      rentalAgreements: parsed.rentalAgreements as Record<string, PropertyRentalAgreement>,
      commercialOperations:
        parsed.commercialOperations as Record<string, CommercialBusinessOperationState>,
      activeOutfitId: parsed.activeOutfitId,
      storedPersonalItemIds: parsed.storedPersonalItemIds.filter(
        (v): v is string => typeof v === 'string'
      ),
      economicDayNumber: Math.max(1, Math.floor(parsed.economicDayNumber)),
      lastEconomicSettlementDay: Math.max(0, Math.floor(parsed.lastEconomicSettlementDay)),
    };
  } catch {
    return null;
  }
}

export function loadPhase6EconomySnapshot(): Phase6EconomySaveSnapshot | null {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(PHASE6_STORAGE_KEY);
      const validated = parsePhase6EconomySnapshot(raw);
      if (validated) {
        return validated;
      }
    }
  } catch {
    // ignore parse errors
  }
  return memoryPhase6Snapshot
    ? (JSON.parse(JSON.stringify(memoryPhase6Snapshot)) as Phase6EconomySaveSnapshot)
    : null;
}

