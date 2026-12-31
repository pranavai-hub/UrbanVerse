import { BoundingBox2D } from '../../types/game';
import { ViceBayBusStop, ViceBayInteractable } from './viceBayInteractions';

export type ParadiseDistrictId =
  | 'pb_dist_main_beach'
  | 'pb_dist_luxury_resort'
  | 'pb_dist_coastal_hotel'
  | 'pb_dist_beachfront_restaurants'
  | 'pb_dist_marina_yacht'
  | 'pb_dist_shopping_promenade'
  | 'pb_dist_water_sports'
  | 'pb_dist_coastal_residential'
  | 'pb_dist_beach_club'
  | 'pb_dist_nature_conservation'
  | 'pb_dist_coastal_camping'
  | 'pb_dist_sunset_viewpoint';

export interface ParadiseDistrictDefinition {
  id: ParadiseDistrictId;
  number: number;
  name: string;
  shortLabel: string;
  accentHex: string;
  category:
    | 'Main Beach'
    | 'Luxury Resort'
    | 'Coastal Hotel'
    | 'Beachfront Dining'
    | 'Marina & Yacht'
    | 'Shopping Promenade'
    | 'Water Sports'
    | 'Coastal Residential'
    | 'Beach Club & Events'
    | 'Nature & Conservation'
    | 'Coastal Camping'
    | 'Sunset Viewpoint';
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  centerX: number;
  centerZ: number;
  speedLimitKmh: number;
  ambientWaveDb: number;
  primaryLandmarks: string[];
  description: string;
}

export const PARADISE_BEACH_CENTER = {
  x: -1550,
  y: 2.2,
  z: -7500,
  radius: 380,
};

/**
 * PHASE 15 — Complete 12-District Coastal Masterplan for Paradise Beach (-1550, -7500).
 * Preserves existing island coordinates, 2.2m coastal terrace elevation, turquoise resort lagoon,
 * and coastal highway links to Metrovale, Evergreen Forest, and Northeast Horizon.
 */
export const PARADISE_12_DISTRICTS: ParadiseDistrictDefinition[] = [
  {
    id: 'pb_dist_main_beach',
    number: 1,
    name: 'Main Paradise Beach',
    shortLabel: 'MAIN BEACH',
    accentHex: '#f59e0b',
    category: 'Main Beach',
    minX: -1440,
    maxX: -1320,
    minZ: -7730,
    maxZ: -7580,
    centerX: -1380,
    centerZ: -7655,
    speedLimitKmh: 20,
    ambientWaveDb: 58,
    primaryLandmarks: ['Paradise Lifeguard HQ & Beach Pavilion', 'Main Golden Sand Shoreline & Volleyball Courts'],
    description: 'Wide golden-sand beach with wet-sand tide line, lifeguard towers, shaded loungers, beach volleyball and safe swimming zones.',
  },
  {
    id: 'pb_dist_luxury_resort',
    number: 2,
    name: 'Luxury Beachfront Resort District',
    shortLabel: 'LUXURY RESORT',
    accentHex: '#0ea5e9',
    category: 'Luxury Resort',
    minX: -1660,
    maxX: -1550,
    minZ: -7730,
    maxZ: -7580,
    centerX: -1605,
    centerZ: -7655,
    speedLimitKmh: 30,
    ambientWaveDb: 48,
    primaryLandmarks: ['Aurelia Grand Beachfront Resort & Spa', 'Azure Lagoon Private Pool Villas'],
    description: 'Five-star oceanfront luxury resort enclave with infinity pools, marble reception atrium, sky suites, and tropical courtyard gardens.',
  },
  {
    id: 'pb_dist_coastal_hotel',
    number: 3,
    name: 'Coastal Hotel District',
    shortLabel: 'COASTAL HOTELS',
    accentHex: '#38bdf8',
    category: 'Coastal Hotel',
    minX: -1550,
    maxX: -1440,
    minZ: -7730,
    maxZ: -7580,
    centerX: -1495,
    centerZ: -7655,
    speedLimitKmh: 35,
    ambientWaveDb: 52,
    primaryLandmarks: ['Coral Crest Boutique Hotel', 'Palm Horizon Family Resort'],
    description: 'Sea-breeze boutique hotels and family coastal resorts overlooking the Oceanfront Boardwalk with panoramic upper balconies.',
  },
  {
    id: 'pb_dist_beachfront_restaurants',
    number: 4,
    name: 'Beachfront Restaurant District',
    shortLabel: 'DINING ROW',
    accentHex: '#fb7185',
    category: 'Beachfront Dining',
    minX: -1550,
    maxX: -1440,
    minZ: -7580,
    maxZ: -7430,
    centerX: -1495,
    centerZ: -7505,
    speedLimitKmh: 25,
    ambientWaveDb: 54,
    primaryLandmarks: ['Blue Marlin Seafood Restaurant', 'Solis Beach Cafe & Gelateria', 'Sunrise Coastal Bakery'],
    description: 'Open-terrace seafood restaurants, beachside cafes, artisan ice cream parlors, and fresh coastal bakeries facing the turquoise lagoon.',
  },
  {
    id: 'pb_dist_marina_yacht',
    number: 5,
    name: 'Marina and Yacht District',
    shortLabel: 'YACHT MARINA',
    accentHex: '#0284c7',
    category: 'Marina & Yacht',
    minX: -1440,
    maxX: -1320,
    minZ: -7430,
    maxZ: -7270,
    centerX: -1380,
    centerZ: -7350,
    speedLimitKmh: 20,
    ambientWaveDb: 55,
    primaryLandmarks: ['Paradise Bay Yacht Club & Marina Office', 'Deep-Water Yacht Berths & Fuel Pier'],
    description: 'Full-service coastal marina featuring timber yacht piers, passenger tour docks, marine fuel & service bays, and navigation channel markers.',
  },
  {
    id: 'pb_dist_shopping_promenade',
    number: 6,
    name: 'Beach Shopping Promenade',
    shortLabel: 'SHOPPING',
    accentHex: '#f472b6',
    category: 'Shopping Promenade',
    minX: -1660,
    maxX: -1550,
    minZ: -7580,
    maxZ: -7430,
    centerX: -1605,
    centerZ: -7505,
    speedLimitKmh: 30,
    ambientWaveDb: 52,
    primaryLandmarks: ['Suncoast Beach Galleria & Souvenirs', 'Paradise Resort Market & Travel Agency'],
    description: 'Palm-lined coastal retail arcade housing beachwear boutiques, souvenir galleries, resort supermarkets, and island excursion desks.',
  },
  {
    id: 'pb_dist_water_sports',
    number: 7,
    name: 'Water Sports and Recreation District',
    shortLabel: 'WATER SPORTS',
    accentHex: '#06b6d4',
    category: 'Water Sports',
    minX: -1440,
    maxX: -1320,
    minZ: -7580,
    maxZ: -7430,
    centerX: -1380,
    centerZ: -7505,
    speedLimitKmh: 20,
    ambientWaveDb: 60,
    primaryLandmarks: ['Reef Rider Water Sports & Surf Center', 'Paradise Fishing & Kayak Launch Pier'],
    description: 'Active beachfront recreation zone offering kayak launches, paddleboarding, surf lessons, pier fishing, and beach football.',
  },
  {
    id: 'pb_dist_coastal_residential',
    number: 8,
    name: 'Coastal Residential District',
    shortLabel: 'COASTAL HOMES',
    accentHex: '#10b981',
    category: 'Coastal Residential',
    minX: -1780,
    maxX: -1660,
    minZ: -7580,
    maxZ: -7430,
    centerX: -1720,
    centerZ: -7505,
    speedLimitKmh: 35,
    ambientWaveDb: 44,
    primaryLandmarks: ['SeaBreeze Private Beach Villa', 'Palm Cove Serviced Apartments', 'Driftwood Coastal Guesthouse'],
    description: 'Sunlit coastal neighborhood of private beach villas, serviced holiday apartments, beach cottages, and quiet palm-shaded cul-de-sacs.',
  },
  {
    id: 'pb_dist_beach_club',
    number: 9,
    name: 'Beach Club and Entertainment District',
    shortLabel: 'BEACH CLUB',
    accentHex: '#a855f7',
    category: 'Beach Club & Events',
    minX: -1550,
    maxX: -1440,
    minZ: -7430,
    maxZ: -7270,
    centerX: -1495,
    centerZ: -7350,
    speedLimitKmh: 30,
    ambientWaveDb: 62,
    primaryLandmarks: ['Mirage Beach Club & Sunset Lounge', 'Paradise Coastal Convention & Event Pavilion'],
    description: 'Coastal lounge deck, sunset music club, and ocean-view convention pavilion hosting live beach festivals and evening gatherings.',
  },
  {
    id: 'pb_dist_nature_conservation',
    number: 10,
    name: 'Nature and Conservation District',
    shortLabel: 'CONSERVATION',
    accentHex: '#22c55e',
    category: 'Nature & Conservation',
    minX: -1780,
    maxX: -1660,
    minZ: -7430,
    maxZ: -7270,
    centerX: -1720,
    centerZ: -7350,
    speedLimitKmh: 25,
    ambientWaveDb: 42,
    primaryLandmarks: ['Paradise Marine Ecology & Conservation Center', 'Protected Coastal Dunes & Seagrass Sanctuary'],
    description: 'Protected coastal wetland, dune habitat, and marine ecology center preserving sea birds, native coastal shrubs, and clean shoreline waters.',
  },
  {
    id: 'pb_dist_coastal_camping',
    number: 11,
    name: 'Coastal Camping District',
    shortLabel: 'CAMPGROUND',
    accentHex: '#eab308',
    category: 'Coastal Camping',
    minX: -1660,
    maxX: -1550,
    minZ: -7430,
    maxZ: -7270,
    centerX: -1605,
    centerZ: -7350,
    speedLimitKmh: 25,
    ambientWaveDb: 46,
    primaryLandmarks: ['Starlight Dunes Campground Lodge', 'Coastal Glamping Cabins & Bonfire Ring'],
    description: 'Dune-side campground offering coastal A-frame cabins, tent decks, shared shower facilities, and a warm evening beach campfire ring.',
  },
  {
    id: 'pb_dist_sunset_viewpoint',
    number: 12,
    name: 'Sunset Viewpoint District',
    shortLabel: 'SUNSET POINT',
    accentHex: '#f97316',
    category: 'Sunset Viewpoint',
    minX: -1780,
    maxX: -1660,
    minZ: -7730,
    maxZ: -7580,
    centerX: -1720,
    centerZ: -7655,
    speedLimitKmh: 25,
    ambientWaveDb: 50,
    primaryLandmarks: ['Horizon Point Sunset Photography Pavilion', 'Cape Paradise Coastal Lighthouse'],
    description: 'Scenic northwestern headland overlook featuring the coastal lighthouse, panoramic sunset viewing terrace, and photography telescopes.',
  },
];

export function isInsideParadiseBeachBounds(x: number, z: number): boolean {
  return x >= -1785 && x <= -1315 && z >= -7735 && z <= -7265;
}

export function getParadiseDistrict12At(x: number, z: number): ParadiseDistrictDefinition | null {
  if (!isInsideParadiseBeachBounds(x, z)) return null;
  for (const d of PARADISE_12_DISTRICTS) {
    if (x >= d.minX && x <= d.maxX && z >= d.minZ && z <= d.maxZ) {
      return d;
    }
  }
  return null;
}

/**
 * 15 Enterable Multi-Room Paradise Beach Coastal Landmarks (Hotels, Resorts, Restaurants, Marina, Shops & Clubs).
 * Protected road centerlines:
 *   N-S: X = -1660, -1550, -1440  (±10 m clear -> buildings inside [-1768,-1672], [-1648,-1562], [-1538,-1452], [-1428,-1402])
 *   E-W: Z = -7620, -7500, -7390, -7305 (±10 m clear -> buildings inside [-7716,-7634], [-7604,-7516], [-7484,-7406], [-7374,-7318], [-7292,-7274])
 * Lagoon water starts at X = -1395 (all buildings strictly maxX <= -1402 on dry coastal terrace!).
 */
export const PARADISE_LANDMARK_BUILDINGS: BoundingBox2D[] = [
  // 1. District 2: Aurelia Grand Beachfront Resort & Spa (5-Star Flagship Resort)
  {
    id: 'bldg_pb_aurelia_grand_resort',
    name: 'Aurelia Grand Beachfront Resort & Spa',
    minX: -1642,
    maxX: -1568,
    minZ: -7708,
    maxZ: -7642,
    height: 20,
    color: '#f8fafc',
    district: 'downtown',
    enterable: true,
    walkInDoor: { x: -1605, z: -7642, radius: 2.8, side: 'south' },
    interiorDoor: { x: -1605, z: -7642, radius: 2.8 },
    interiorDoorSide: 'south',
  },
  // 2. District 3: Coral Crest Boutique Hotel
  {
    id: 'bldg_pb_coral_crest_hotel',
    name: 'Coral Crest Boutique Hotel',
    minX: -1534,
    maxX: -1496,
    minZ: -7706,
    maxZ: -7642,
    height: 16,
    color: '#fef3c7',
    district: 'downtown',
    enterable: true,
    walkInDoor: { x: -1515, z: -7642, radius: 2.8, side: 'south' },
    interiorDoor: { x: -1515, z: -7642, radius: 2.8 },
    interiorDoorSide: 'south',
  },
  // 3. District 3: Palm Horizon Family Resort
  {
    id: 'bldg_pb_palm_horizon_resort',
    name: 'Palm Horizon Family Resort',
    minX: -1490,
    maxX: -1454,
    minZ: -7706,
    maxZ: -7642,
    height: 15,
    color: '#e0f2fe',
    district: 'downtown',
    enterable: true,
    walkInDoor: { x: -1472, z: -7642, radius: 2.8, side: 'south' },
    interiorDoor: { x: -1472, z: -7642, radius: 2.8 },
    interiorDoorSide: 'south',
  },
  // 4. District 12: Horizon Point Sunset Viewpoint Pavilion
  {
    id: 'bldg_pb_sunset_pavilion',
    name: 'Horizon Point Sunset Viewpoint Pavilion',
    minX: -1756,
    maxX: -1706,
    minZ: -7704,
    maxZ: -7654,
    height: 12,
    color: '#ffedd5',
    district: 'residential',
    enterable: true,
    walkInDoor: { x: -1731, z: -7654, radius: 2.8, side: 'south' },
    interiorDoor: { x: -1731, z: -7654, radius: 2.8 },
    interiorDoorSide: 'south',
  },
  // 5. District 1: Paradise Lifeguard HQ & Beachfront Pavilion
  {
    id: 'bldg_pb_lifeguard_hq',
    name: 'Paradise Lifeguard HQ & Beach Pavilion',
    minX: -1428,
    maxX: -1404,
    minZ: -7698,
    maxZ: -7650,
    height: 11,
    color: '#f1f5f9',
    district: 'downtown',
    enterable: true,
    walkInDoor: { x: -1428, z: -7674, radius: 2.8, side: 'west' },
    interiorDoor: { x: -1428, z: -7674, radius: 2.8 },
    interiorDoorSide: 'west',
  },
  // 6. District 8: SeaBreeze Private Beach Villa (Enterable Coastal Residence)
  {
    id: 'bldg_pb_seabreeze_villa',
    name: 'SeaBreeze Private Beach Villa',
    minX: -1756,
    maxX: -1708,
    minZ: -7594,
    maxZ: -7536,
    height: 11,
    color: '#ecfdf5',
    district: 'residential',
    enterable: true,
    walkInDoor: { x: -1732, z: -7536, radius: 2.8, side: 'south' },
    interiorDoor: { x: -1732, z: -7536, radius: 2.8 },
    interiorDoorSide: 'south',
  },
  // 7. District 6: Suncoast Beach Galleria & Souvenir Promenade
  {
    id: 'bldg_pb_suncoast_galleria',
    name: 'Suncoast Beach Galleria & Souvenirs',
    minX: -1642,
    maxX: -1568,
    minZ: -7596,
    maxZ: -7532,
    height: 13,
    color: '#fdf2f8',
    district: 'downtown',
    enterable: true,
    walkInDoor: { x: -1605, z: -7532, radius: 2.8, side: 'south' },
    interiorDoor: { x: -1605, z: -7532, radius: 2.8 },
    interiorDoorSide: 'south',
  },
  // 8. District 6: Paradise Resort Supermarket & Travel Agency
  {
    id: 'bldg_pb_resort_market_travel',
    name: 'Paradise Resort Supermarket & Travel Agency',
    minX: -1640,
    maxX: -1570,
    minZ: -7478,
    maxZ: -7422,
    height: 12,
    color: '#f0f9ff',
    district: 'downtown',
    enterable: true,
    walkInDoor: { x: -1605, z: -7478, radius: 2.8, side: 'north' },
    interiorDoor: { x: -1605, z: -7478, radius: 2.8 },
    interiorDoorSide: 'north',
  },
  // 9. District 4: Blue Marlin Beachfront Seafood Restaurant
  {
    id: 'bldg_pb_blue_marlin_seafood',
    name: 'Blue Marlin Beachfront Seafood Restaurant',
    minX: -1534,
    maxX: -1462,
    minZ: -7594,
    maxZ: -7534,
    height: 12,
    color: '#fff1f2',
    district: 'downtown',
    enterable: true,
    walkInDoor: { x: -1498, z: -7534, radius: 2.8, side: 'south' },
    interiorDoor: { x: -1498, z: -7534, radius: 2.8 },
    interiorDoorSide: 'south',
  },
  // 10. District 4: Solis Beach Cafe, Gelateria & Sunrise Bakery
  {
    id: 'bldg_pb_solis_beach_cafe',
    name: 'Solis Beach Cafe, Gelateria & Bakery',
    minX: -1534,
    maxX: -1462,
    minZ: -7478,
    maxZ: -7422,
    height: 11,
    color: '#fefce8',
    district: 'downtown',
    enterable: true,
    walkInDoor: { x: -1498, z: -7478, radius: 2.8, side: 'north' },
    interiorDoor: { x: -1498, z: -7478, radius: 2.8 },
    interiorDoorSide: 'north',
  },
  // 11. District 7: Reef Rider Water Sports & Surf Center
  {
    id: 'bldg_pb_reef_rider_watersports',
    name: 'Reef Rider Water Sports & Surf Center',
    minX: -1428,
    maxX: -1404,
    minZ: -7578,
    maxZ: -7526,
    height: 11,
    color: '#ecfeff',
    district: 'downtown',
    enterable: true,
    walkInDoor: { x: -1428, z: -7552, radius: 2.8, side: 'west' },
    interiorDoor: { x: -1428, z: -7552, radius: 2.8 },
    interiorDoorSide: 'west',
  },
  // 12. District 10: Paradise Marine Ecology & Conservation Center
  {
    id: 'bldg_pb_marine_conservation',
    name: 'Paradise Marine Ecology & Conservation Center',
    minX: -1756,
    maxX: -1700,
    minZ: -7370,
    maxZ: -7322,
    height: 12,
    color: '#dcfce7',
    district: 'residential',
    enterable: true,
    walkInDoor: { x: -1728, z: -7370, radius: 2.8, side: 'north' },
    interiorDoor: { x: -1728, z: -7370, radius: 2.8 },
    interiorDoorSide: 'north',
  },
  // 13. District 11: Starlight Dunes Coastal Campground Lodge
  {
    id: 'bldg_pb_starlight_camp_lodge',
    name: 'Starlight Dunes Coastal Campground Lodge',
    minX: -1638,
    maxX: -1580,
    minZ: -7370,
    maxZ: -7322,
    height: 11,
    color: '#fef9c3',
    district: 'residential',
    enterable: true,
    walkInDoor: { x: -1609, z: -7370, radius: 2.8, side: 'north' },
    interiorDoor: { x: -1609, z: -7370, radius: 2.8 },
    interiorDoorSide: 'north',
  },
  // 14. District 9: Mirage Beach Club & Coastal Convention Pavilion
  {
    id: 'bldg_pb_mirage_beach_club',
    name: 'Mirage Beach Club & Event Pavilion',
    minX: -1534,
    maxX: -1462,
    minZ: -7372,
    maxZ: -7320,
    height: 14,
    color: '#faf5ff',
    district: 'downtown',
    enterable: true,
    walkInDoor: { x: -1498, z: -7372, radius: 2.8, side: 'north' },
    interiorDoor: { x: -1498, z: -7372, radius: 2.8 },
    interiorDoorSide: 'north',
  },
  // 15. District 5: Paradise Bay Yacht Club & Marina Office
  {
    id: 'bldg_pb_marina_yacht_club',
    name: 'Paradise Bay Yacht Club & Marina Office',
    minX: -1428,
    maxX: -1404,
    minZ: -7478,
    maxZ: -7424,
    height: 13,
    color: '#eff6ff',
    district: 'downtown',
    enterable: true,
    walkInDoor: { x: -1428, z: -7451, radius: 2.8, side: 'west' },
    interiorDoor: { x: -1428, z: -7451, radius: 2.8 },
    interiorDoorSide: 'west',
  },
];

/**
 * 23 Detailed Non-Box Coastal Structures (Beach Cottages, Serviced Apartments, Guesthouses,
 * Lifeguard Towers, Washrooms, Beach Shelters, Lighthouse, Boat Sheds & Glamping Cabins).
 */
export const GENERATED_PARADISE_BUILDINGS: BoundingBox2D[] = [
  // Sunset Viewpoint District (Lighthouse & Coastal Outlook Deck)
  {
    id: 'pb_gen_cape_lighthouse',
    name: 'Cape Paradise Coastal Lighthouse',
    minX: -1696,
    maxX: -1676,
    minZ: -7706,
    maxZ: -7686,
    height: 24,
    color: '#f8fafc',
    district: 'residential',
  },
  {
    id: 'pb_gen_sunset_tea_shelter',
    name: 'Headland Sunset Viewing Gazebo',
    minX: -1696,
    maxX: -1676,
    minZ: -7672,
    maxZ: -7650,
    height: 7,
    color: '#fed7aa',
    district: 'residential',
  },
  // Luxury Resort District (Private Pool Villas & Spa Cabana)
  {
    id: 'pb_gen_luxury_villa_west',
    name: 'Aurelia Royal Ocean Pool Villa I',
    minX: -1644,
    maxX: -1610,
    minZ: -7604,
    maxZ: -7598,
    height: 7,
    color: '#f1f5f9',
    district: 'residential',
  },
  {
    id: 'pb_gen_luxury_spa_pavilion',
    name: 'Aurelia Botanical Spa & Cabana Suite',
    minX: -1596,
    maxX: -1566,
    minZ: -7606,
    maxZ: -7598,
    height: 7,
    color: '#e0f2fe',
    district: 'downtown',
  },
  // Coastal Residential District (Serviced Apartments, Cottages & Guesthouses)
  {
    id: 'pb_gen_palm_cove_apts',
    name: 'Palm Cove Serviced Holiday Apartments',
    minX: -1700,
    maxX: -1674,
    minZ: -7594,
    maxZ: -7536,
    height: 13,
    color: '#d1fae5',
    district: 'residential',
  },
  {
    id: 'pb_gen_driftwood_guesthouse',
    name: 'Driftwood Coastal Guesthouse',
    minX: -1756,
    maxX: -1716,
    minZ: -7478,
    maxZ: -7436,
    height: 10,
    color: '#fef3c7',
    district: 'residential',
  },
  {
    id: 'pb_gen_coral_beach_cottage_1',
    name: 'Hibiscus Lane Beach Cottage 1',
    minX: -1706,
    maxX: -1676,
    minZ: -7478,
    maxZ: -7452,
    height: 8,
    color: '#ffedd5',
    district: 'residential',
  },
  {
    id: 'pb_gen_coral_beach_cottage_2',
    name: 'Hibiscus Lane Beach Cottage 2',
    minX: -1706,
    maxX: -1676,
    minZ: -7444,
    maxZ: -7418,
    height: 8,
    color: '#e0f2fe',
    district: 'residential',
  },
  // Main Beach & Water Sports (Lifeguard Towers, Washrooms & Beach Shelters)
  {
    id: 'pb_gen_lifeguard_tower_north',
    name: 'North Beach Lifeguard Watch Tower',
    minX: -1424,
    maxX: -1410,
    minZ: -7644,
    maxZ: -7634,
    height: 9,
    color: '#ef4444',
    district: 'downtown',
  },
  {
    id: 'pb_gen_beach_washrooms_north',
    name: 'Main Beach Public Washrooms & Showers',
    minX: -1428,
    maxX: -1406,
    minZ: -7604,
    maxZ: -7586,
    height: 6,
    color: '#e2e8f0',
    district: 'downtown',
  },
  {
    id: 'pb_gen_beach_shelter_central',
    name: 'Palm Shade Beach Picnic Shelter',
    minX: -1426,
    maxX: -1406,
    minZ: -7522,
    maxZ: -7512,
    height: 6,
    color: '#fde68a',
    district: 'downtown',
  },
  // Marina & Yacht District (Boat Maintenance Shed, Marine Fuel Station, Pier Office)
  {
    id: 'pb_gen_marina_maintenance_shed',
    name: 'Paradise Marine Hull & Engine Service Bay',
    minX: -1428,
    maxX: -1404,
    minZ: -7372,
    maxZ: -7344,
    height: 10,
    color: '#bae6fd',
    district: 'business',
  },
  {
    id: 'pb_gen_marina_fuel_kiosk',
    name: 'Marina Fuel Dock & Harbour Master Kiosk',
    minX: -1426,
    maxX: -1406,
    minZ: -7336,
    maxZ: -7318,
    height: 7,
    color: '#0369a1',
    district: 'business',
  },
  {
    id: 'pb_gen_marina_south_boathouse',
    name: 'South Lagoon Charter Boathouse',
    minX: -1428,
    maxX: -1404,
    minZ: -7292,
    maxZ: -7274,
    height: 9,
    color: '#e0f2fe',
    district: 'business',
  },
  // Beach Club & Convention Annexes
  {
    id: 'pb_gen_convention_terrace_hall',
    name: 'Oceanview Convention & Banquet Annex',
    minX: -1534,
    maxX: -1494,
    minZ: -7292,
    maxZ: -7274,
    height: 11,
    color: '#f3e8ff',
    district: 'downtown',
  },
  {
    id: 'pb_gen_beach_club_cabana_bar',
    name: 'Mirage Poolside Cabana & Music Deck',
    minX: -1486,
    maxX: -1454,
    minZ: -7292,
    maxZ: -7274,
    height: 8,
    color: '#fae8ff',
    district: 'downtown',
  },
  // Coastal Camping District (Glamping Cabins & Camper Washrooms)
  {
    id: 'pb_gen_camp_cabin_1',
    name: 'Starlight Dune A-Frame Cabin 1',
    minX: -1642,
    maxX: -1618,
    minZ: -7292,
    maxZ: -7274,
    height: 7,
    color: '#fef08a',
    district: 'residential',
  },
  {
    id: 'pb_gen_camp_cabin_2',
    name: 'Starlight Dune A-Frame Cabin 2',
    minX: -1610,
    maxX: -1586,
    minZ: -7292,
    maxZ: -7274,
    height: 7,
    color: '#fed7aa',
    district: 'residential',
  },
  {
    id: 'pb_gen_camp_shower_house',
    name: 'Coastal Campground Washroom & Camp Store',
    minX: -1578,
    maxX: -1562,
    minZ: -7370,
    maxZ: -7338,
    height: 6,
    color: '#fef9c3',
    district: 'residential',
  },
  // Nature & Conservation District (Bird Hide, Wetland Lab & Eco Washroom)
  {
    id: 'pb_gen_conservation_bird_hide',
    name: 'Coastal Wetland Birdwatching Hide',
    minX: -1692,
    maxX: -1672,
    minZ: -7370,
    maxZ: -7342,
    height: 7,
    color: '#bbf7d0',
    district: 'residential',
  },
  {
    id: 'pb_gen_conservation_dune_lab',
    name: 'Seagrass & Reef Restoration Nursery',
    minX: -1756,
    maxX: -1716,
    minZ: -7292,
    maxZ: -7274,
    height: 8,
    color: '#86efac',
    district: 'residential',
  },
  {
    id: 'pb_gen_conservation_trailhead',
    name: 'Dune Reserve Trailhead Pavilion',
    minX: -1706,
    maxX: -1676,
    minZ: -7292,
    maxZ: -7274,
    height: 6,
    color: '#d9f99d',
    district: 'residential',
  },
  // Beach Shopping Promenade Kiosk
  {
    id: 'pb_gen_promenade_gelato_kiosk',
    name: 'Boardwalk Coconut & Artisan Gelato Kiosk',
    minX: -1534,
    maxX: -1512,
    minZ: -7604,
    maxZ: -7598,
    height: 6,
    color: '#ffe4e6',
    district: 'downtown',
  },
];

export const ALL_PARADISE_BUILDINGS: BoundingBox2D[] = [
  ...PARADISE_LANDMARK_BUILDINGS,
  ...GENERATED_PARADISE_BUILDINGS,
];

/**
 * 4 Route 501 Paradise Beach Coastal Resort Shuttle Stops.
 */
export const PARADISE_BUS_STOPS: ViceBayBusStop[] = [
  {
    id: 'bus_stop_pb_aurelia_resorts',
    name: 'Aurelia Grand Resort & Coral Crest Hotels Stop',
    district: 'Luxury Beachfront Resort District',
    pos: { x: -1556, y: 2.2, z: -7628 },
    nextStopId: 'bus_stop_pb_promenade_dining',
    nextStopLabel: 'Beach Shopping Promenade & Blue Marlin Dining',
    fareCredits: 4,
  },
  {
    id: 'bus_stop_pb_promenade_dining',
    name: 'Suncoast Galleria & Central Beach Pier Stop',
    district: 'Beach Shopping Promenade',
    pos: { x: -1544, y: 2.2, z: -7508 },
    nextStopId: 'bus_stop_pb_marina_club',
    nextStopLabel: 'Paradise Bay Yacht Marina & Mirage Beach Club',
    fareCredits: 4,
  },
  {
    id: 'bus_stop_pb_marina_club',
    name: 'Mirage Beach Club & Yacht Marina Stop',
    district: 'Marina and Yacht District',
    pos: { x: -1448, y: 2.2, z: -7396 },
    nextStopId: 'bus_stop_pb_conservation_camp',
    nextStopLabel: 'Starlight Dunes Campground & Conservation Center',
    fareCredits: 4,
  },
  {
    id: 'bus_stop_pb_conservation_camp',
    name: 'Starlight Campground & Sunset Reserve Stop',
    district: 'Coastal Camping District',
    pos: { x: -1654, y: 2.2, z: -7396 },
    nextStopId: 'bus_stop_pb_aurelia_resorts',
    nextStopLabel: 'Aurelia Grand Resort & Coral Crest Hotels',
    fareCredits: 4,
  },
];

// ============================================================================
// STATEFUL PARADISE BEACH RECREATION, RESORT & MARINA OPERATIONS ENGINE
// ============================================================================

export interface ParadiseBeachOperationsState {
  checkedInResortName: string | null;
  hotelStayNights: number;
  guestSatisfactionPct: number;
  volleyballMatchesWon: number;
  beachFootballGoals: number;
  swimLapsCompleted: number;
  fishCaughtCount: number;
  kayakTripsCompleted: number;
  paddleboardMinutes: number;
  surfWavesRidden: number;
  yachtToursCompleted: number;
  marinaFuelDispensedLiters: number;
  sunsetPhotosTaken: number;
  conservationBagsCollected: number;
  beachEventsAttended: number;
  waterQualityIndex: number;
  activeWeatherAdvisory: string;
}

export interface ParadiseBeachOperationResult {
  success: boolean;
  message: string;
  cashDelta: number;
  healthRestore: number;
  stateSnapshot: ParadiseBeachOperationsState;
}

class ParadiseBeachOperationsEngine {
  private state: ParadiseBeachOperationsState = {
    checkedInResortName: null,
    hotelStayNights: 0,
    guestSatisfactionPct: 94,
    volleyballMatchesWon: 0,
    beachFootballGoals: 0,
    swimLapsCompleted: 0,
    fishCaughtCount: 0,
    kayakTripsCompleted: 0,
    paddleboardMinutes: 0,
    surfWavesRidden: 0,
    yachtToursCompleted: 0,
    marinaFuelDispensedLiters: 420,
    sunsetPhotosTaken: 0,
    conservationBagsCollected: 0,
    beachEventsAttended: 0,
    waterQualityIndex: 97,
    activeWeatherAdvisory: 'Clear Turquoise Swell — Safe Swimming Green Flag',
  };

  getState(): ParadiseBeachOperationsState {
    return { ...this.state };
  }

  resetForTesting() {
    this.state = {
      checkedInResortName: null,
      hotelStayNights: 0,
      guestSatisfactionPct: 94,
      volleyballMatchesWon: 0,
      beachFootballGoals: 0,
      swimLapsCompleted: 0,
      fishCaughtCount: 0,
      kayakTripsCompleted: 0,
      paddleboardMinutes: 0,
      surfWavesRidden: 0,
      yachtToursCompleted: 0,
      marinaFuelDispensedLiters: 420,
      sunsetPhotosTaken: 0,
      conservationBagsCollected: 0,
      beachEventsAttended: 0,
      waterQualityIndex: 97,
      activeWeatherAdvisory: 'Clear Turquoise Swell — Safe Swimming Green Flag',
    };
  }

  executeInteraction(interactableId: string): ParadiseBeachOperationResult | null {
    switch (interactableId) {
      case 'int_pb_aurelia_reception': {
        this.state.checkedInResortName = 'Aurelia Grand Beachfront Resort & Spa';
        this.state.hotelStayNights += 1;
        this.state.guestSatisfactionPct = Math.min(100, this.state.guestSatisfactionPct + 2);
        return {
          success: true,
          message: `Checked into Aurelia Grand Resort Ocean Suite (Night #${this.state.hotelStayNights}). Infinity pool & balcony suite access unlocked!`,
          cashDelta: -180,
          healthRestore: 35,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_pb_coral_crest_reception': {
        this.state.checkedInResortName = 'Coral Crest Boutique Hotel';
        this.state.hotelStayNights += 1;
        return {
          success: true,
          message: `Checked into Coral Crest Boutique Hotel (Night #${this.state.hotelStayNights}). Welcome coastal espresso & keycard issued!`,
          cashDelta: -110,
          healthRestore: 30,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_pb_palm_horizon_reception': {
        this.state.checkedInResortName = 'Palm Horizon Family Resort';
        this.state.hotelStayNights += 1;
        return {
          success: true,
          message: `Checked into Palm Horizon Family Resort (Night #${this.state.hotelStayNights}). Beach cabana pass activated!`,
          cashDelta: -95,
          healthRestore: 30,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_pb_aurelia_suite_bed':
      case 'int_pb_coral_suite_bed':
      case 'int_pb_villa_bed':
      case 'int_pb_camp_lodge_bunk': {
        return {
          success: true,
          message: 'Rested with ocean breeze and waves. Full stamina and health restored!',
          cashDelta: 0,
          healthRestore: 100,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_pb_beach_volleyball': {
        this.state.volleyballMatchesWon += 1;
        return {
          success: true,
          message: `Won Paradise Beach 2v2 Volleyball Set (#${this.state.volleyballMatchesWon})! Tournament prize +$140.`,
          cashDelta: 140,
          healthRestore: 10,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_pb_beach_football': {
        this.state.beachFootballGoals += 2;
        return {
          success: true,
          message: `Scored 2 goals in Paradise Sand Football (Total: ${this.state.beachFootballGoals} goals)! Match bonus +$110.`,
          cashDelta: 110,
          healthRestore: 10,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_pb_safe_swim_zone':
      case 'int_pb_aurelia_pool': {
        this.state.swimLapsCompleted += 1;
        return {
          success: true,
          message: `Completed refreshing coastal swim session (#${this.state.swimLapsCompleted}) inside the lifeguard-monitored green-flag zone!`,
          cashDelta: 0,
          healthRestore: 25,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_pb_fishing_pier': {
        this.state.fishCaughtCount += 1;
        const speciesList = ['Coastal Snapper', 'Silver Sea Bass', 'Golden Mahi-Mahi', 'Lagoon Sea Bream'];
        const catchName = speciesList[(this.state.fishCaughtCount - 1) % speciesList.length];
        return {
          success: true,
          message: `Reeled in a fresh ${catchName} from Paradise Pier (Total catch: ${this.state.fishCaughtCount}). Sold to Blue Marlin Kitchen for +$95!`,
          cashDelta: 95,
          healthRestore: 5,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_pb_kayak_launch': {
        this.state.kayakTripsCompleted += 1;
        return {
          success: true,
          message: `Completed turquoise lagoon coastal kayak loop (#${this.state.kayakTripsCompleted}) past the coral headland!`,
          cashDelta: -25,
          healthRestore: 15,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_pb_paddleboard_launch': {
        this.state.paddleboardMinutes += 20;
        return {
          success: true,
          message: `Glided 20 minutes on a stand-up paddleboard over clear lagoon shallows (Total: ${this.state.paddleboardMinutes} min)!`,
          cashDelta: -20,
          healthRestore: 15,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_pb_surf_break': {
        this.state.surfWavesRidden += 3;
        return {
          success: true,
          message: `Carved 3 clean emerald reef rollers at Reef Rider Surf Break (Total waves: ${this.state.surfWavesRidden})!`,
          cashDelta: -30,
          healthRestore: 15,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_pb_marina_yacht_tour': {
        this.state.yachtToursCompleted += 1;
        return {
          success: true,
          message: `Chartered Paradise Bay Coastal Sightseeing Launch (Tour #${this.state.yachtToursCompleted}) around Cape Horizon Lighthouse!`,
          cashDelta: -75,
          healthRestore: 20,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_pb_marina_fuel_bay': {
        this.state.marinaFuelDispensedLiters += 120;
        return {
          success: true,
          message: `Serviced marina berth & dispensed 120L marine diesel (Session total: ${this.state.marinaFuelDispensedLiters}L). Harbour stipend +$160!`,
          cashDelta: 160,
          healthRestore: 0,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_pb_sunset_photo_deck': {
        this.state.sunsetPhotosTaken += 1;
        return {
          success: true,
          message: `Captured panoramic Horizon Point sunset frame (#${this.state.sunsetPhotosTaken}) for Urbanverse Travel Magazine (+$120)!`,
          cashDelta: 120,
          healthRestore: 10,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_pb_conservation_cleanup': {
        this.state.conservationBagsCollected += 1;
        this.state.waterQualityIndex = Math.min(100, this.state.waterQualityIndex + 1);
        return {
          success: true,
          message: `Logged marine seagrass survey & beach cleanup bag (#${this.state.conservationBagsCollected}). Water Quality: ${this.state.waterQualityIndex}/100 (+$135 eco grant)!`,
          cashDelta: 135,
          healthRestore: 5,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_pb_mirage_beach_event': {
        this.state.beachEventsAttended += 1;
        return {
          success: true,
          message: `Joined Mirage Beach Club Sunset Acoustic Session (Events: ${this.state.beachEventsAttended}). Refreshing tropical mocktail served!`,
          cashDelta: -35,
          healthRestore: 25,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_pb_blue_marlin_dining': {
        return {
          success: true,
          message: 'Enjoyed grilled coastal snapper & citrus platter at Blue Marlin Seafood Restaurant (+45 Health).',
          cashDelta: -42,
          healthRestore: 45,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_pb_solis_cafe_counter': {
        return {
          success: true,
          message: 'Ordered iced coastal espresso, artisan gelato & warm brioche at Solis Beach Cafe (+30 Health).',
          cashDelta: -18,
          healthRestore: 30,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_pb_lifeguard_safety_board': {
        this.state.activeWeatherAdvisory = 'Green Flag — 0.4m Calm Swell, 26°C Water, Lifeguards On Duty';
        return {
          success: true,
          message: `Lifeguard Surf & Tide Report: ${this.state.activeWeatherAdvisory}.`,
          cashDelta: 0,
          healthRestore: 15,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_pb_camp_bonfire': {
        return {
          success: true,
          message: 'Warmed by the Starlight Dunes coastal campfire listening to the evening tide (+25 Health).',
          cashDelta: 0,
          healthRestore: 25,
          stateSnapshot: this.getState(),
        };
      }
      case 'int_pb_travel_agency_desk': {
        return {
          success: true,
          message: 'Reviewed Island Ferry, Seaplane & Coastal Tour timetables at Paradise Travel Agency.',
          cashDelta: 0,
          healthRestore: 0,
          stateSnapshot: this.getState(),
        };
      }
      default:
        return null;
    }
  }
}

export const paradiseBeachOperations = new ParadiseBeachOperationsEngine();

const Y0 = PARADISE_BEACH_CENTER.y; // 2.2 m
const Y1 = PARADISE_BEACH_CENTER.y + 4.2; // 6.4 m upper suites / balconies

/**
 * 52 Functional Interactables across all 12 Paradise Beach districts.
 */
export const PARADISE_INTERACTABLES: ViceBayInteractable[] = [
  // === 15 Building Walk-In Doors ===
  ...PARADISE_LANDMARK_BUILDINGS.map((b) => {
    const door = b.walkInDoor!;
    return {
      id: `door_${b.id}`,
      buildingId: b.id,
      buildingName: b.name,
      type: 'door' as const,
      label: `${b.name} Entrance`,
      promptAction: `Open / Close ${b.name} Door`,
      x: door.x,
      y: Y0,
      z: door.z,
      radius: 2.8,
      facingYaw: door.side === 'west' ? Math.PI / 2 : door.side === 'east' ? -Math.PI / 2 : door.side === 'north' ? 0 : Math.PI,
    };
  }),

  // === 8 Multi-Floor Resort/Hotel/Club Elevators (Ground 2.2m <-> Upper Floor 6.4m) ===
  {
    id: 'int_pb_aurelia_elev_up',
    buildingId: 'bldg_pb_aurelia_grand_resort',
    buildingName: 'Aurelia Grand Beachfront Resort & Spa',
    type: 'elevator',
    label: 'Aurelia Resort Elevator (Sky Suites)',
    promptAction: 'Take Elevator to Floor 2 Ocean Suites',
    x: -1637.5,
    y: Y0,
    z: -7703.5,
    radius: 2.6,
    targetFloor: 1,
    targetPos: { x: -1635.5, y: Y1, z: -7701.5 },
  },
  {
    id: 'int_pb_aurelia_elev_down',
    buildingId: 'bldg_pb_aurelia_grand_resort',
    buildingName: 'Aurelia Grand Beachfront Resort & Spa',
    type: 'elevator',
    label: 'Aurelia Resort Elevator (Lobby)',
    promptAction: 'Take Elevator to Ground Floor Lobby',
    x: -1637.5,
    y: Y1,
    z: -7703.5,
    radius: 2.6,
    targetFloor: 0,
    targetPos: { x: -1635.5, y: Y0, z: -7701.5 },
  },
  {
    id: 'int_pb_coral_elev_up',
    buildingId: 'bldg_pb_coral_crest_hotel',
    buildingName: 'Coral Crest Boutique Hotel',
    type: 'elevator',
    label: 'Coral Crest Hotel Elevator (Upper Suites)',
    promptAction: 'Take Elevator to Floor 2 Balcony Suites',
    x: -1529.5,
    y: Y0,
    z: -7701.5,
    radius: 2.6,
    targetFloor: 1,
    targetPos: { x: -1527.5, y: Y1, z: -7699.5 },
  },
  {
    id: 'int_pb_coral_elev_down',
    buildingId: 'bldg_pb_coral_crest_hotel',
    buildingName: 'Coral Crest Boutique Hotel',
    type: 'elevator',
    label: 'Coral Crest Hotel Elevator (Lobby)',
    promptAction: 'Take Elevator to Ground Lobby',
    x: -1529.5,
    y: Y1,
    z: -7701.5,
    radius: 2.6,
    targetFloor: 0,
    targetPos: { x: -1527.5, y: Y0, z: -7699.5 },
  },
  {
    id: 'int_pb_mirage_elev_up',
    buildingId: 'bldg_pb_mirage_beach_club',
    buildingName: 'Mirage Beach Club & Event Pavilion',
    type: 'elevator',
    label: 'Mirage Sky Terrace Lift',
    promptAction: 'Ride Lift to Sunset VIP Terrace',
    x: -1529.5,
    y: Y0,
    z: -7367.5,
    radius: 2.6,
    targetFloor: 1,
    targetPos: { x: -1527.5, y: Y1, z: -7365.5 },
  },
  {
    id: 'int_pb_mirage_elev_down',
    buildingId: 'bldg_pb_mirage_beach_club',
    buildingName: 'Mirage Beach Club & Event Pavilion',
    type: 'elevator',
    label: 'Mirage Main Deck Lift',
    promptAction: 'Ride Lift to Ground Beach Club',
    x: -1529.5,
    y: Y1,
    z: -7367.5,
    radius: 2.6,
    targetFloor: 0,
    targetPos: { x: -1527.5, y: Y0, z: -7365.5 },
  },
  {
    id: 'int_pb_marina_elev_up',
    buildingId: 'bldg_pb_marina_yacht_club',
    buildingName: 'Paradise Bay Yacht Club & Marina Office',
    type: 'elevator',
    label: 'Yacht Club Captain Lounge Lift',
    promptAction: 'Ride Lift to Floor 2 Harbour Bridge Lounge',
    x: -1408.5,
    y: Y0,
    z: -7473.5,
    radius: 2.6,
    targetFloor: 1,
    targetPos: { x: -1410.5, y: Y1, z: -7471.5 },
  },
  {
    id: 'int_pb_marina_elev_down',
    buildingId: 'bldg_pb_marina_yacht_club',
    buildingName: 'Paradise Bay Yacht Club & Marina Office',
    type: 'elevator',
    label: 'Yacht Club Ground Marina Lift',
    promptAction: 'Ride Lift to Marina Office Ground Floor',
    x: -1408.5,
    y: Y1,
    z: -7473.5,
    radius: 2.6,
    targetFloor: 0,
    targetPos: { x: -1410.5, y: Y0, z: -7471.5 },
  },

  // === 21 Stateful Resort, Dining, Marina, Recreation & Conservation Interactables ===
  {
    id: 'int_pb_aurelia_reception',
    buildingId: 'bldg_pb_aurelia_grand_resort',
    buildingName: 'Aurelia Grand Beachfront Resort & Spa',
    type: 'computer',
    label: 'Aurelia Grand Resort Reception Desk',
    promptAction: 'Check In to Luxury Ocean Suite ($180)',
    x: -1605,
    y: Y0,
    z: -7664,
    radius: 3.4,
    creditDelta: -180,
    healthRestore: 35,
  },
  {
    id: 'int_pb_aurelia_suite_bed',
    buildingId: 'bldg_pb_aurelia_grand_resort',
    buildingName: 'Aurelia Grand Beachfront Resort & Spa',
    type: 'residence_bed',
    label: 'Aurelia Sky Suite King Bed',
    promptAction: 'Rest & Recover in Oceanfront Suite',
    x: -1605,
    y: Y1,
    z: -7684,
    radius: 3.2,
    healthRestore: 100,
  },
  {
    id: 'int_pb_aurelia_pool',
    buildingId: 'bldg_pb_aurelia_grand_resort',
    buildingName: 'Aurelia Grand Beachfront Resort & Spa',
    type: 'seat',
    label: 'Aurelia Infinity Lagoon Pool Deck',
    promptAction: 'Swim Refreshing Pool Laps',
    x: -1605,
    y: Y0,
    z: -7634,
    radius: 3.6,
    healthRestore: 25,
  },
  {
    id: 'int_pb_coral_crest_reception',
    buildingId: 'bldg_pb_coral_crest_hotel',
    buildingName: 'Coral Crest Boutique Hotel',
    type: 'computer',
    label: 'Coral Crest Hotel Front Desk',
    promptAction: 'Check In to Boutique Room ($110)',
    x: -1515,
    y: Y0,
    z: -7664,
    radius: 3.2,
    creditDelta: -110,
    healthRestore: 30,
  },
  {
    id: 'int_pb_coral_suite_bed',
    buildingId: 'bldg_pb_coral_crest_hotel',
    buildingName: 'Coral Crest Boutique Hotel',
    type: 'residence_bed',
    label: 'Coral Crest Balcony Suite Bed',
    promptAction: 'Rest in Boutique Coastal Suite',
    x: -1515,
    y: Y1,
    z: -7682,
    radius: 3.0,
    healthRestore: 100,
  },
  {
    id: 'int_pb_palm_horizon_reception',
    buildingId: 'bldg_pb_palm_horizon_resort',
    buildingName: 'Palm Horizon Family Resort',
    type: 'computer',
    label: 'Palm Horizon Family Resort Reception',
    promptAction: 'Book Family Cabana Stay ($95)',
    x: -1472,
    y: Y0,
    z: -7664,
    radius: 3.2,
    creditDelta: -95,
    healthRestore: 30,
  },
  {
    id: 'int_pb_villa_bed',
    buildingId: 'bldg_pb_seabreeze_villa',
    buildingName: 'SeaBreeze Private Beach Villa',
    type: 'residence_bed',
    label: 'SeaBreeze Villa Master Suite',
    promptAction: 'Rest in Private Beach Villa',
    x: -1732,
    y: Y0,
    z: -7564,
    radius: 3.2,
    healthRestore: 100,
  },
  {
    id: 'int_pb_blue_marlin_dining',
    buildingId: 'bldg_pb_blue_marlin_seafood',
    buildingName: 'Blue Marlin Beachfront Seafood Restaurant',
    type: 'restaurant',
    label: 'Blue Marlin Ocean Terrace Dining',
    promptAction: 'Order Fresh Coastal Seafood Platter ($42)',
    x: -1498,
    y: Y0,
    z: -7556,
    radius: 3.4,
    creditDelta: -42,
    healthRestore: 45,
  },
  {
    id: 'int_pb_solis_cafe_counter',
    buildingId: 'bldg_pb_solis_beach_cafe',
    buildingName: 'Solis Beach Cafe, Gelateria & Bakery',
    type: 'restaurant',
    label: 'Solis Gelato & Coastal Espresso Bar',
    promptAction: 'Order Artisan Gelato & Espresso ($18)',
    x: -1498,
    y: Y0,
    z: -7452,
    radius: 3.4,
    creditDelta: -18,
    healthRestore: 30,
  },
  {
    id: 'int_pb_travel_agency_desk',
    buildingId: 'bldg_pb_resort_market_travel',
    buildingName: 'Paradise Resort Supermarket & Travel Agency',
    type: 'computer',
    label: 'Paradise Island Travel & Excursion Desk',
    promptAction: 'Inspect Coastal Excursion & Ferry Schedules',
    x: -1605,
    y: Y0,
    z: -7450,
    radius: 3.2,
  },
  {
    id: 'int_pb_lifeguard_safety_board',
    buildingId: 'bldg_pb_lifeguard_hq',
    buildingName: 'Paradise Lifeguard HQ & Beach Pavilion',
    type: 'computer',
    label: 'Lifeguard Tide, Swell & Flag Station',
    promptAction: 'Check Beach Safety & Tide Conditions',
    x: -1416,
    y: Y0,
    z: -7674,
    radius: 3.2,
  },
  {
    id: 'int_pb_beach_volleyball',
    buildingId: 'bldg_pb_lifeguard_hq',
    buildingName: 'Main Paradise Beach',
    type: 'computer',
    label: 'Main Beach Volleyball Tournament Court',
    promptAction: 'Play Paradise Beach Volleyball Match (+$140)',
    x: -1402,
    y: Y0,
    z: -7672,
    radius: 4.5,
    creditDelta: 140,
  },
  {
    id: 'int_pb_beach_football',
    buildingId: 'bldg_pb_reef_rider_watersports',
    buildingName: 'Water Sports and Recreation District',
    type: 'computer',
    label: 'Paradise Sand Beach Football Pitch',
    promptAction: 'Play Coastal Beach Football Match (+$110)',
    x: -1402,
    y: Y0,
    z: -7564,
    radius: 4.5,
    creditDelta: 110,
  },
  {
    id: 'int_pb_safe_swim_zone',
    buildingId: 'bldg_pb_lifeguard_hq',
    buildingName: 'Main Paradise Beach',
    type: 'seat',
    label: 'Green-Flag Safe Swimming Shoreline',
    promptAction: 'Swim in Turquoise Paradise Lagoon',
    x: -1396,
    y: Y0,
    z: -7648,
    radius: 4.5,
    healthRestore: 25,
  },
  {
    id: 'int_pb_fishing_pier',
    buildingId: 'bldg_pb_reef_rider_watersports',
    buildingName: 'Paradise Fishing & Kayak Launch Pier',
    type: 'computer',
    label: 'Paradise Timber Fishing Pier End',
    promptAction: 'Cast Coastal Fishing Line (+$95)',
    x: -1374,
    y: Y0,
    z: -7500,
    radius: 4.2,
    creditDelta: 95,
  },
  {
    id: 'int_pb_kayak_launch',
    buildingId: 'bldg_pb_reef_rider_watersports',
    buildingName: 'Reef Rider Water Sports & Surf Center',
    type: 'computer',
    label: 'Reef Rider Lagoon Kayak Launch',
    promptAction: 'Launch Guided Coastal Kayak ($25)',
    x: -1412,
    y: Y0,
    z: -7544,
    radius: 3.6,
    creditDelta: -25,
  },
  {
    id: 'int_pb_paddleboard_launch',
    buildingId: 'bldg_pb_reef_rider_watersports',
    buildingName: 'Reef Rider Water Sports & Surf Center',
    type: 'computer',
    label: 'Stand-Up Paddleboard Shore Dock',
    promptAction: 'Rent & Ride Lagoon Paddleboard ($20)',
    x: -1398,
    y: Y0,
    z: -7532,
    radius: 3.8,
    creditDelta: -20,
  },
  {
    id: 'int_pb_surf_break',
    buildingId: 'bldg_pb_reef_rider_watersports',
    buildingName: 'Reef Rider Water Sports & Surf Center',
    type: 'computer',
    label: 'Reef Rider Beginner Surf Break Launch',
    promptAction: 'Surf Emerald Lagoon Rollers ($30)',
    x: -1398,
    y: Y0,
    z: -7590,
    radius: 4.0,
    creditDelta: -30,
  },
  {
    id: 'int_pb_marina_yacht_tour',
    buildingId: 'bldg_pb_marina_yacht_club',
    buildingName: 'Paradise Bay Yacht Club & Marina Office',
    type: 'computer',
    label: 'Marina Yacht Charter & Sightseeing Pier',
    promptAction: 'Board Coastal Sightseeing Boat Tour ($75)',
    x: -1382,
    y: Y0,
    z: -7452,
    radius: 4.2,
    creditDelta: -75,
  },
  {
    id: 'int_pb_marina_fuel_bay',
    buildingId: 'bldg_pb_marina_yacht_club',
    buildingName: 'Marina Fuel Dock & Harbour Master Kiosk',
    type: 'garage_service',
    label: 'Marina Marine Fuel & Maintenance Berth',
    promptAction: 'Operate Marine Fuel & Berth Service (+$160)',
    x: -1396,
    y: Y0,
    z: -7356,
    radius: 4.2,
    creditDelta: 160,
  },
  {
    id: 'int_pb_sunset_photo_deck',
    buildingId: 'bldg_pb_sunset_pavilion',
    buildingName: 'Horizon Point Sunset Viewpoint Pavilion',
    type: 'computer',
    label: 'Horizon Point Sunset Photography Telescope',
    promptAction: 'Capture Sunset Panorama Photo (+$120)',
    x: -1731,
    y: Y0,
    z: -7678,
    radius: 3.8,
    creditDelta: 120,
  },
  {
    id: 'int_pb_conservation_cleanup',
    buildingId: 'bldg_pb_marine_conservation',
    buildingName: 'Paradise Marine Ecology & Conservation Center',
    type: 'computer',
    label: 'Marine Conservation Survey & Cleanup Station',
    promptAction: 'Complete Coastal Eco Cleanup & Reef Survey (+$135)',
    x: -1728,
    y: Y0,
    z: -7346,
    radius: 3.6,
    creditDelta: 135,
  },
  {
    id: 'int_pb_mirage_beach_event',
    buildingId: 'bldg_pb_mirage_beach_club',
    buildingName: 'Mirage Beach Club & Event Pavilion',
    type: 'restaurant',
    label: 'Mirage Beach Club Sunset Stage & Bar',
    promptAction: 'Attend Sunset Beach Music Event ($35)',
    x: -1498,
    y: Y0,
    z: -7346,
    radius: 3.8,
    creditDelta: -35,
    healthRestore: 25,
  },
  {
    id: 'int_pb_camp_lodge_bunk',
    buildingId: 'bldg_pb_starlight_camp_lodge',
    buildingName: 'Starlight Dunes Coastal Campground Lodge',
    type: 'residence_bed',
    label: 'Starlight Campground Coastal Cabin Bunk',
    promptAction: 'Rest in Coastal Campground Cabin',
    x: -1609,
    y: Y0,
    z: -7346,
    radius: 3.4,
    healthRestore: 100,
  },
  {
    id: 'int_pb_camp_bonfire',
    buildingId: 'bldg_pb_starlight_camp_lodge',
    buildingName: 'Coastal Camping District',
    type: 'seat',
    label: 'Starlight Dunes Beach Campfire Circle',
    promptAction: 'Relax by the Coastal Campfire',
    x: -1609,
    y: Y0,
    z: -7316,
    radius: 3.8,
    healthRestore: 25,
  },

  // === 4 Route 501 Resort Shuttle Bus Stops ===
  ...PARADISE_BUS_STOPS.map((stop) => ({
    id: stop.id,
    buildingId: stop.id,
    buildingName: stop.name,
    type: 'bus_stop' as const,
    label: `Route 501 Shuttle — ${stop.name}`,
    promptAction: `Board Route 501 Resort Shuttle to ${stop.nextStopLabel} ($${stop.fareCredits})`,
    x: stop.pos.x,
    y: stop.pos.y,
    z: stop.pos.z,
    radius: 3.4,
    creditDelta: -stop.fareCredits,
  })),
];
