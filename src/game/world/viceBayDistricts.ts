import { BoundingBox2D } from '../../types/game';

export type ViceBayDistrictArchetype =
  | 'skyscraper'
  | 'corporate_tower'
  | 'commercial_arcade'
  | 'suburban_house'
  | 'luxury_villa'
  | 'apartment_midrise'
  | 'retail_mall'
  | 'bistro_cafe'
  | 'industrial_warehouse'
  | 'tech_campus'
  | 'entertainment_venue'
  | 'waterfront_promenade'
  | 'harbour_logistics'
  | 'medical_campus'
  | 'educational_campus'
  | 'civic_government'
  | 'transit_hub'
  | 'urban_park';

export interface ViceBayDistrictSpec {
  id: string;
  number: number;
  name: string;
  shortLabel: string;
  archetype: ViceBayDistrictArchetype;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  centerX: number;
  centerZ: number;
  speedLimitKmh: number;
  accentHex: string;
  description: string;
}

/**
 * PHASE 11 — 18 INTERCONNECTED DISTRICTS OF VICE BAY CITY
 * Ordered from innermost specialised core blocks outward to outer metropolitan districts
 * so point-in-district lookup resolves every specific inner quarter before broad outer sectors.
 */
export const VICE_BAY_18_DISTRICTS: ViceBayDistrictSpec[] = [
  // 1. Central Business District (Aethelgard & Ocean Drive Corporate Core)
  {
    id: 'vb_dist_cbd',
    number: 1,
    name: 'Central Business District',
    shortLabel: 'CBD',
    archetype: 'skyscraper',
    minX: -62,
    maxX: 12,
    minZ: -44,
    maxZ: 6,
    centerX: -24,
    centerZ: -20,
    speedLimitKmh: 50,
    accentHex: '#38bdf8',
    description: 'High-density corporate towers anchored by Aethelgard Bay Tower and Ocean Drive North.',
  },
  // 2. Financial District (Central Bank & Financial High-Rises)
  {
    id: 'vb_dist_financial',
    number: 2,
    name: 'Financial District',
    shortLabel: 'Financial',
    archetype: 'corporate_tower',
    minX: -40,
    maxX: 12,
    minZ: 44,
    maxZ: 90,
    centerX: -22,
    centerZ: 62,
    speedLimitKmh: 50,
    accentHex: '#eab308',
    description: 'Central Bank & Trade Center, brokerage offices, and armored transit avenues.',
  },
  // 3. Medical District (Vice Bay General Hospital & Clinics)
  {
    id: 'vb_dist_medical',
    number: 3,
    name: 'Medical District',
    shortLabel: 'Medical',
    archetype: 'medical_campus',
    minX: -64,
    maxX: -38,
    minZ: -86,
    maxZ: -44,
    centerX: -48,
    centerZ: -61,
    speedLimitKmh: 40,
    accentHex: '#ef4444',
    description: 'Vice Bay General Hospital, trauma helipad, ambulance bay, and pharmacy clinics.',
  },
  // 4. Educational District (Horizon Coastal College & Campus Quad)
  {
    id: 'vb_dist_educational',
    number: 4,
    name: 'Educational District',
    shortLabel: 'Campus',
    archetype: 'educational_campus',
    minX: -38,
    maxX: 0,
    minZ: -86,
    maxZ: -44,
    centerX: -25,
    centerZ: -61,
    speedLimitKmh: 40,
    accentHex: '#06b6d4',
    description: 'Horizon Coastal College, media studios, lecture halls, and campus walkways.',
  },
  // 5. Government & Civic District (Police HQ, Fire Station, City Hall & Courts)
  {
    id: 'vb_dist_government',
    number: 5,
    name: 'Government & Civic District',
    shortLabel: 'Civic',
    archetype: 'civic_government',
    minX: -40,
    maxX: 39,
    minZ: 90,
    maxZ: 120,
    centerX: -24,
    centerZ: 104,
    speedLimitKmh: 45,
    accentHex: '#60a5fa',
    description: 'Vice Bay City Hall, municipal plaza, civic records, and public safety administration.',
  },
  // 6. Urban Park & Recreation District (Bayview Botanical Park & Mirror Pond)
  {
    id: 'vb_dist_park',
    number: 6,
    name: 'Urban Park & Recreation District',
    shortLabel: 'Bayview Park',
    archetype: 'urban_park',
    minX: 12,
    maxX: 41,
    minZ: 4,
    maxZ: 40,
    centerX: 27,
    centerZ: 20,
    speedLimitKmh: 30,
    accentHex: '#22c55e',
    description: 'Bayview Botanical Park, mirror pond, playground, shaded promenades, and coastal sports.',
  },
  // 7. Shopping & Retail District (Coral Galleria, Tailor House & Commercial Strip)
  {
    id: 'vb_dist_shopping',
    number: 7,
    name: 'Shopping & Retail District',
    shortLabel: 'Retail',
    archetype: 'retail_mall',
    minX: -62,
    maxX: -37,
    minZ: 6,
    maxZ: 44,
    centerX: -48,
    centerZ: 20,
    speedLimitKmh: 40,
    accentHex: '#f59e0b',
    description: 'Coral Galleria Mall, fresh supermarket, boutiques, tailors, and pedestrian shopping.',
  },
  // 8. Downtown Commercial District (Grand Hotel, Showrooms & Ocean Drive Strip)
  {
    id: 'vb_dist_commercial',
    number: 8,
    name: 'Downtown Commercial District',
    shortLabel: 'Commercial',
    archetype: 'commercial_arcade',
    minX: -37,
    maxX: 40,
    minZ: -44,
    maxZ: 44,
    centerX: 0,
    centerZ: 10,
    speedLimitKmh: 50,
    accentHex: '#38bdf8',
    description: 'Ocean Drive commercial corridor, Grand Vice Bay Hotel, Apex Showroom, and street cafes.',
  },
  // 9. Restaurant & Café District (Solstice Marina Club & Oceanfront Bistro Quarter)
  {
    id: 'vb_dist_restaurant',
    number: 9,
    name: 'Restaurant & Café District',
    shortLabel: 'Dining',
    archetype: 'bistro_cafe',
    minX: 12,
    maxX: 40,
    minZ: 44,
    maxZ: 72,
    centerX: 25,
    centerZ: 59,
    speedLimitKmh: 40,
    accentHex: '#ec4899',
    description: 'Solstice Bay Marina Restaurant, Oceanfront Bistro, bakeries, and outdoor patio dining.',
  },
  // 10. Waterfront District (Beachfront Promenade, Ferris Wheel & Marina Pier)
  {
    id: 'vb_dist_waterfront',
    number: 10,
    name: 'Waterfront District',
    shortLabel: 'Waterfront',
    archetype: 'waterfront_promenade',
    minX: 40,
    maxX: 145,
    minZ: -95,
    maxZ: 90,
    centerX: 54,
    centerZ: 0,
    speedLimitKmh: 40,
    accentHex: '#06b6d4',
    description: 'Home to Vice Bay’s main city attraction — the 120 m Twin-Tower Waterfall over the calm lagoon — plus Sandy Beach, Coastal Ferris Wheel, Wooden Marina Pier, and yacht moorings.',
  },
  // 11. Harbour District (Deep-Water Freight Docks, Gantry Cranes & Customs)
  {
    id: 'vb_dist_harbour',
    number: 11,
    name: 'Harbour District',
    shortLabel: 'Harbour',
    archetype: 'harbour_logistics',
    minX: 12,
    maxX: 145,
    minZ: 90,
    maxZ: 220,
    centerX: 36,
    centerZ: 108,
    speedLimitKmh: 45,
    accentHex: '#0ea5e9',
    description: 'Harbour Customs Terminal, cargo quay, container cranes, and South Bay ferry slips.',
  },
  // 12. Transport District (Underground Parking, Rail Corridor & Transit Interchanges)
  {
    id: 'vb_dist_transport',
    number: 12,
    name: 'Transport District',
    shortLabel: 'Transport',
    archetype: 'transit_hub',
    minX: -62,
    maxX: 40,
    minZ: -118,
    maxZ: -86,
    centerX: 18,
    centerZ: -102,
    speedLimitKmh: 60,
    accentHex: '#94a3b8',
    description: 'I-95 Causeway Bridge approach, Vice Bay Rail Station, bus loops, and central parking.',
  },
  // 13. Entertainment District (Starlight Theater, Arcade & Nightlife Plaza)
  {
    id: 'vb_dist_entertainment',
    number: 13,
    name: 'Entertainment District',
    shortLabel: 'Entertainment',
    archetype: 'entertainment_venue',
    minX: -62,
    maxX: 40,
    minZ: 120,
    maxZ: 210,
    centerX: -24,
    centerZ: 136,
    speedLimitKmh: 45,
    accentHex: '#a855f7',
    description: 'Starlight Theater, neon arcades, live music lounges, and late-night coastal dining.',
  },
  // 14. Technology & Office District (Aether Tech Hub & Outer Business Parks)
  {
    id: 'vb_dist_tech',
    number: 14,
    name: 'Technology & Office District',
    shortLabel: 'Tech Hub',
    archetype: 'tech_campus',
    minX: -220,
    maxX: -62,
    minZ: -120,
    maxZ: 40,
    centerX: -125,
    centerZ: -36,
    speedLimitKmh: 55,
    accentHex: '#2dd4bf',
    description: 'Aether Tech Innovation Center, clean glass R&D campuses, and software corridors.',
  },
  // 15. Apartment District (Mid-Rise Lofts & Urban Housing Blocks)
  {
    id: 'vb_dist_apartment',
    number: 15,
    name: 'Apartment District',
    shortLabel: 'Apartments',
    archetype: 'apartment_midrise',
    minX: -240,
    maxX: -62,
    minZ: 40,
    maxZ: 220,
    centerX: -135,
    centerZ: 115,
    speedLimitKmh: 45,
    accentHex: '#fb923c',
    description: 'Mid-rise apartment residences, Veridian Lofts terraces, corner bakeries, and courtyards.',
  },
  // 16. Luxury Residential District (Coastal Overlook Villas & Estates)
  {
    id: 'vb_dist_luxury_res',
    number: 16,
    name: 'Luxury Residential District',
    shortLabel: 'Luxury Estates',
    archetype: 'luxury_villa',
    minX: -560,
    maxX: -220,
    minZ: -160,
    maxZ: 140,
    centerX: -320,
    centerZ: -10,
    speedLimitKmh: 45,
    accentHex: '#fbbf24',
    description: 'Elevated hillside estates, palm-framed luxury villas, and private gated driveways.',
  },
  // 17. Industrial District (Northern Freight Warehouses, Depots & Utilities)
  {
    id: 'vb_dist_industrial',
    number: 17,
    name: 'Industrial District',
    shortLabel: 'Industrial',
    archetype: 'industrial_warehouse',
    minX: -560,
    maxX: 40,
    minZ: -480,
    maxZ: -118,
    centerX: -240,
    centerZ: -260,
    speedLimitKmh: 60,
    accentHex: '#94a3b8',
    description: 'Sawtooth factories, logistics warehouses, rail freight spurs, and municipal depots.',
  },
  // 18. Residential District (Southern Suburban Neighborhoods & Townhouses)
  {
    id: 'vb_dist_residential',
    number: 18,
    name: 'Residential District',
    shortLabel: 'Suburbs',
    archetype: 'suburban_house',
    minX: -560,
    maxX: 40,
    minZ: 210,
    maxZ: 420,
    centerX: -220,
    centerZ: 300,
    speedLimitKmh: 40,
    accentHex: '#34d399',
    description: 'Tree-lined suburban neighborhoods, pitched-roof family homes, and pocket parks.',
  },
];

export function getViceBayDistrict18At(x: number, z: number): ViceBayDistrictSpec | null {
  if (x < -560 || x > 145 || z < -480 || z > 420) {
    return null;
  }
  for (const dist of VICE_BAY_18_DISTRICTS) {
    if (x >= dist.minX && x <= dist.maxX && z >= dist.minZ && z <= dist.maxZ) {
      return dist;
    }
  }
  // Fallback inside Vice Bay outer perimeter
  if (z < -118) return VICE_BAY_18_DISTRICTS[16];
  if (z > 210) return VICE_BAY_18_DISTRICTS[17];
  if (x < -220) return VICE_BAY_18_DISTRICTS[15];
  return VICE_BAY_18_DISTRICTS[7];
}

/**
 * PHASE 11 — 6 NEW ENTERABLE VICE BAY LANDMARK BUILDINGS
 * Merged into VICE_BAY_BUILDINGS while preserving VICE_BAY_CORE_BUILDINGS (12) for Phase 1–10 compatibility.
 * Every building sits strictly on flat local ground (Y = 0) with unobstructed walk-in doors & GPS links.
 */
export const VICE_BAY_METRO_LANDMARKS: BoundingBox2D[] = [
  {
    id: 'bldg_vb_city_hall',
    name: 'Vice Bay City Hall & Civic Center',
    purpose: 'Civic Center',
    region: 'vice_bay_metro',
    floors: 2,
    minX: -36,
    maxX: -14,
    minZ: 94,
    maxZ: 114,
    height: 24,
    enterable: true,
    interiorDoorSide: 'east',
    initiallyUnlocked: true,
    interiorDoor: {
      x: -14,
      z: 104,
      radius: 3.8,
    },
  },
  {
    id: 'bldg_vb_tech_hub',
    name: 'Aether Tech & Innovation Center',
    purpose: 'Technology Hub',
    region: 'vice_bay_metro',
    floors: 2,
    minX: -53,
    maxX: -39,
    minZ: 94,
    maxZ: 114,
    height: 32,
    enterable: true,
    interiorDoorSide: 'east',
    initiallyUnlocked: true,
    interiorDoor: {
      x: -39,
      z: 104,
      radius: 3.6,
    },
  },
  {
    id: 'bldg_vb_harbour_customs',
    name: 'Harbour Logistics & Maritime Terminal',
    purpose: 'Harbour Terminal',
    region: 'vice_bay_metro',
    floors: 1,
    minX: 14,
    maxX: 36,
    minZ: 98,
    maxZ: 114,
    height: 14,
    enterable: true,
    interiorDoorSide: 'west',
    initiallyUnlocked: true,
    interiorDoor: {
      x: 14,
      z: 106,
      radius: 3.8,
    },
  },
  {
    id: 'bldg_vb_starlight_theater',
    name: 'Starlight Entertainment Theater & Arcade',
    purpose: 'Entertainment Pavilion',
    region: 'vice_bay_metro',
    floors: 1,
    minX: -36,
    maxX: -14,
    minZ: 126,
    maxZ: 146,
    height: 18,
    enterable: true,
    interiorDoorSide: 'east',
    initiallyUnlocked: true,
    interiorDoor: {
      x: -14,
      z: 136,
      radius: 3.8,
    },
  },
  {
    id: 'bldg_vb_seaside_bistro',
    name: 'Oceanfront Bistro & Artisanal Bakery',
    purpose: 'Restaurant & Café',
    region: 'vice_bay_metro',
    floors: 1,
    minX: 14,
    maxX: 36,
    minZ: 126,
    maxZ: 144,
    height: 12,
    enterable: true,
    interiorDoorSide: 'west',
    initiallyUnlocked: true,
    interiorDoor: {
      x: 14,
      z: 135,
      radius: 3.6,
    },
  },
  {
    id: 'bldg_vb_luxury_boutique',
    name: 'Ocean Drive Apparel & Tailor House',
    purpose: 'Apparel Boutique',
    region: 'vice_bay_metro',
    floors: 1,
    minX: -53,
    maxX: -39,
    minZ: 126,
    maxZ: 146,
    height: 15,
    enterable: true,
    interiorDoorSide: 'east',
    initiallyUnlocked: true,
    interiorDoor: {
      x: -39,
      z: 136,
      radius: 3.6,
    },
  },
];

export interface ViceBayRoadSignSpec {
  id: string;
  x: number;
  z: number;
  yaw: number;
  kind: 'speed_50' | 'speed_40' | 'stop' | 'harbour' | 'hospital' | 'civic';
  label: string;
}

export interface ViceBayMainAttractionSpec {
  id: string;
  name: string;
  shortLabel: string;
  subtitle: string;
  districtId: string;
  isMainAttraction: true;
  rank: 1;
  /** Exact 3D tower site in the east calm lagoon (matches WATERFALL_SITE). */
  worldX: number;
  worldZ: number;
  /** Walkable waterfront promenade viewpoint for GPS routing & fast travel (avoids routing into open water). */
  overlookX: number;
  overlookZ: number;
  heightM: number;
  towerHeightM: number;
  description: string;
}

/**
 * Vice Bay City's #1 flagship Main City Attraction.
 * Kept separate from VICE_BAY_METRO_LANDMARKS so the 18 enterable district buildings stay intact.
 */
export const VICE_BAY_MAIN_ATTRACTION: ViceBayMainAttractionSpec = {
  id: 'attr_vb_twin_tower_waterfall',
  name: 'Vice Bay Twin-Tower Waterfall',
  shortLabel: 'Waterfall Towers',
  subtitle: 'Main City Attraction · 120 m',
  districtId: 'vb_dist_waterfront',
  isMainAttraction: true,
  rank: 1,
  worldX: 112.0,
  worldZ: -76.0,
  overlookX: 40.5,
  overlookZ: -48.0,
  heightM: 120,
  towerHeightM: 130,
  description:
    'Signature 120 m waterfall plunging between two 130 m sky-reflective glass towers over the calm Vice Bay lagoon, surrounded by rising base mist. Route sets to the coastal promenade overlook.',
};

export const VICE_BAY_MAIN_ATTRACTIONS: readonly ViceBayMainAttractionSpec[] = [
  VICE_BAY_MAIN_ATTRACTION,
];

export const VICE_BAY_ROAD_SIGNS: ViceBayRoadSignSpec[] = [
  { id: 'sign_cbd_n', x: 9.2, z: -28, yaw: 0, kind: 'speed_50', label: '50 KM/H CBD' },
  { id: 'sign_hosp_nw', x: -10.2, z: -46, yaw: Math.PI, kind: 'hospital', label: 'HOSPITAL WEST' },
  { id: 'sign_stop_c1', x: -9.5, z: -10.5, yaw: 0, kind: 'stop', label: 'SIGNAL AHEAD' },
  { id: 'sign_stop_c2', x: 9.5, z: 48, yaw: Math.PI, kind: 'civic', label: 'CITY HALL SOUTH' },
  { id: 'sign_harbour_s', x: 9.5, z: 92, yaw: Math.PI, kind: 'harbour', label: 'HARBOUR DOCKS' },
  { id: 'sign_coast_e', x: 35.5, z: 12, yaw: -Math.PI / 2, kind: 'speed_40', label: '40 KM/H WATERFRONT' },
  { id: 'sign_waterfall_e', x: 35.2, z: -42, yaw: -Math.PI / 2, kind: 'civic', label: 'WATERFALL TOWERS' },
  { id: 'sign_west_r1', x: -51.5, z: -12, yaw: 0, kind: 'speed_50', label: '50 KM/H ROUTE 1' },
  { id: 'sign_ent_s', x: -9.2, z: 122, yaw: 0, kind: 'speed_40', label: '40 KM/H ENTERTAINMENT' },
];
