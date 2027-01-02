/**
 * URBANVERSE — 2,050+ km² (2,050,000,000+ m²) Natural Irregular Island Geography & Terrain Engine
 *
 * Pure deterministic TypeScript (zero DOM/WebGL dependencies) so physics, GPS routing,
 * Three.js terrain chunk streaming, full-island map rendering, and Node unit tests all
 * query the exact same world coordinates, coastline SDF, elevation heightfield, water bodies,
 * highways, bridges, and tunnels.
 *
 * Scale: 1 world unit = 1 metre.
 */

export const TARGET_ISLAND_LAND_AREA_KM2 = 2050;
export const CHUNK_SIZE_METERS = 512;

export const ISLAND_WORLD_BOUNDS = {
  minX: -60000,
  maxX: 6000,
  minZ: -34000,
  maxZ: 34000,
  widthMeters: 66000,
  depthMeters: 68000,
  waterSurfaceY: -0.38,
};

export interface SettlementLocation {
  id: string;
  name: string;
  subtitle: string;
  kind: 'city' | 'town' | 'village' | 'airport' | 'harbor' | 'landmark' | 'industrial' | 'beach';
  zoneId:
    | 'vice_bay_central'
    | 'vice_bay_coast'
    | 'metrovale_business'
    | 'metrovale_industrial'
    | 'sunridge_residential'
    | 'sunridge_entertainment'
    | 'northpoint_mountains'
    | 'northpoint_forests'
    | 'lakewood_region'
    | 'eastern_frontier';
  x: number;
  z: number;
  plateauRadius: number;
  targetElevation: number;
  description: string;
}

export const ISLAND_SETTLEMENTS: SettlementLocation[] = [
  {
    id: 'vice_bay_city',
    name: 'Vice Bay City',
    subtitle: 'Primary Coastal Metropolis',
    kind: 'city',
    zoneId: 'vice_bay_central',
    x: 0,
    z: 14,
    plateauRadius: 240,
    targetElevation: 0,
    description: 'Primary coastal financial metropolis along Ocean Drive & Vice Bay Harbour, anchored by the 120 m Twin-Tower Waterfall over the lagoon.',
  },
  {
    id: 'metrovale_city',
    name: 'Metrovale City',
    subtitle: 'Northern Corporate & Financial Hub',
    kind: 'city',
    zoneId: 'metrovale_business',
    x: -2400,
    z: -5400,
    plateauRadius: 460,
    targetElevation: 8,
    description: 'High-density corporate city connected north of Vice Bay via the I-95 Express & Estuary Bridge.',
  },
  {
    id: 'ironridge_industrial',
    name: 'Ironridge Industrial Zone',
    subtitle: 'Heavy Manufacturing & Freight Rail Yards',
    kind: 'industrial',
    zoneId: 'metrovale_industrial',
    x: -1100,
    z: -3300,
    plateauRadius: 460,
    targetElevation: 6,
    description: 'Major cargo freight terminals, steelworks, and logistics corridors.',
  },
  {
    id: 'paradise_beach',
    name: 'Paradise Beach',
    subtitle: 'Northeast Resort Lagoon',
    kind: 'beach',
    zoneId: 'eastern_frontier',
    x: -1550,
    z: -7500,
    plateauRadius: 460,
    targetElevation: 2.2,
    description: 'Scenic northeastern sandy peninsula and turquoise resort bay.',
  },
  {
    id: 'evergreen_forest',
    name: 'Evergreen Forest',
    subtitle: 'Northern Timber Reserve',
    kind: 'landmark',
    zoneId: 'northpoint_forests',
    x: -6400,
    z: -7200,
    plateauRadius: 460,
    targetElevation: 48,
    description: 'Expansive 12-district northern timber reserve with ancient groves, woodland lake, river valley, and fire lookout.',
  },
  {
    id: 'frostpeak_mountains',
    name: 'Frostpeak Mountains',
    subtitle: 'Alpine Range & Summit Observatory',
    kind: 'landmark',
    zoneId: 'northpoint_mountains',
    x: -11400,
    z: -8900,
    plateauRadius: 335,
    targetElevation: 395,
    description: 'Expansive 12-district alpine mountain region featuring Frostpeak Summit (567 m), glaciers, aerial cable-car, snowmelt river, and mountain village.',
  },
  {
    id: 'zenith_lake',
    name: 'Zenith Lake',
    subtitle: 'Central Highland Reservoir',
    kind: 'landmark',
    zoneId: 'northpoint_mountains',
    x: -10400,
    z: -5350,
    plateauRadius: 335,
    targetElevation: 25,
    description: 'Expansive 12-district highland reservoir featuring the Hydroelectric Dam, Grand Marina, Mirror Lake Eco-Pavilion, scenic lake ferry, and rowing bay.',
  },
  {
    id: 'riverview_town',
    name: 'Riverview Town',
    subtitle: 'Northwestern Riverside Township',
    kind: 'town',
    zoneId: 'northpoint_forests',
    x: -17200,
    z: -7050,
    plateauRadius: 335,
    targetElevation: 12,
    description: 'Complete 12-district riverside town featuring four river bridges, Willow Sandbar Island, Town Hall Clock Spire, Riverview College, General Hospital, and bridgeside markets.',
  },
  {
    id: 'urbanverse_airport',
    name: 'Urbanverse International Airport',
    subtitle: 'Dual-Runway Aviation Hub',
    kind: 'airport',
    zoneId: 'northpoint_forests',
    x: -17400,
    z: -2400,
    plateauRadius: 680,
    targetElevation: 12,
    description: 'Complete 12-district international aviation hub with dual parallel runways (09L/27R & 09R/27L), taxiways, International & Domestic Terminals, ATC Tower, cargo hangars, and detailed aircraft fleet.',
  },
  {
    id: 'westridge_cliffs',
    name: 'Westridge Cliffs',
    subtitle: 'Western Basalt Sea Cliffs & Lighthouse',
    kind: 'landmark',
    zoneId: 'sunridge_residential',
    x: -21400,
    z: -800,
    plateauRadius: 335,
    targetElevation: 46,
    description: 'Complete 12-district coastal cliff escarpment featuring layered basalt sea cliffs, natural Sea Arch, Pacific Skywalk, Lighthouse, sea caves, and Grand Cliff Resort.',
  },
  {
    id: 'oceanview_bay',
    name: 'Oceanview Bay',
    subtitle: 'Southwest Coastal Bay, Marina & Villas',
    kind: 'beach',
    zoneId: 'sunridge_residential',
    x: -19200,
    z: 5200,
    plateauRadius: 335,
    targetElevation: 4,
    description: 'Complete 12-district crescent bayfront featuring Floating Marina Docks, Royal Yacht Club, Pelican Isle, Grand Bay Resort, waterfront dining pier, and coastal park.',
  },
  {
    id: 'sunridge_hills',
    name: 'Sunridge Hills',
    subtitle: 'Hillside Residential Terraces',
    kind: 'town',
    zoneId: 'sunridge_residential',
    x: -13600,
    z: 5400,
    plateauRadius: 460,
    targetElevation: 28,
    description: 'Tiered hillside neighborhoods above the southern valley.',
  },
  {
    id: 'silver_sands_beach',
    name: 'Silver Sands Beach',
    subtitle: 'Southern White-Sand Beach & Ocean Pier',
    kind: 'beach',
    zoneId: 'sunridge_entertainment',
    x: -10200,
    z: 9600,
    plateauRadius: 335,
    targetElevation: 2.5,
    description: 'Complete 12-district southern beachfront featuring sweeping white sand, natural sea-oat dunes, 140m Ocean Pier, Grand Beach Resort, Solis Beach Club, and Lifeguard HQ.',
  },
  {
    id: 'dreamland_entertainment',
    name: 'Dreamland Entertainment',
    subtitle: 'Stadium, Arena & Nightlife District',
    kind: 'city',
    zoneId: 'sunridge_entertainment',
    x: -6600,
    z: 4600,
    plateauRadius: 420,
    targetElevation: 12,
    description: 'Sports arena, concert amphitheatre, and southern coastal highway hub.',
  },
  {
    id: 'greenfield_farms',
    name: 'Greenfield Farms',
    subtitle: 'Agricultural Heartland & Villages',
    kind: 'village',
    zoneId: 'lakewood_region',
    x: -3600,
    z: 6600,
    plateauRadius: 460,
    targetElevation: 7,
    description: 'Fertile river plain dotted with rural farmsteads, silos, and country roads.',
  },
  {
    id: 'port_royale_harbor',
    name: 'Port Royale Harbor',
    subtitle: 'Deep-Water Southern Maritime Port',
    kind: 'harbor',
    zoneId: 'lakewood_region',
    x: -100,
    z: 7400,
    plateauRadius: 400,
    targetElevation: 2.5,
    description: 'Deep-water container port and southern bay causeway crossing.',
  },
  {
    id: 'eastern_frontier',
    name: 'Eastern Frontier',
    subtitle: 'Eastern Cape Coastal Outpost',
    kind: 'town',
    zoneId: 'eastern_frontier',
    x: 420,
    z: 3600,
    plateauRadius: 320,
    targetElevation: 4.5,
    description: 'Rugged eastern cape peninsula bridging Port Royale and Vice Bay Coast.',
  },
  // === 2,000+ KM² OUTER CONTINENTAL EXPANSION SETTLEMENTS (8 NEW CONNECTED REGIONS) ===
  {
    id: 'azure_lagoon_cove',
    name: 'Azure Lagoon Cove',
    subtitle: 'Northeast Peninsula Coastal Sanctuary',
    kind: 'beach',
    zoneId: 'eastern_frontier',
    x: -17500,
    z: -18500,
    plateauRadius: 300,
    targetElevation: 3.5,
    description: 'Sheltered northeastern lagoon cove, coastal dunes, and seabird estuary.',
  },
  {
    id: 'silverhorn_peaks',
    name: 'Silverhorn Alpine Massif',
    subtitle: 'Western High-Altitude Peaks & Observatory',
    kind: 'landmark',
    zoneId: 'northpoint_mountains',
    x: -29500,
    z: -21000,
    plateauRadius: 240,
    targetElevation: 485,
    description: 'Snow-crowned western alpine summit plateau overlooking Silverhorn Glacial Lake.',
  },
  {
    id: 'redwood_sanctuary',
    name: 'Redwood Wildlife Sanctuary',
    subtitle: 'Ancient Forest & Megafauna Reserve',
    kind: 'landmark',
    zoneId: 'northpoint_forests',
    x: -28500,
    z: -13500,
    plateauRadius: 340,
    targetElevation: 56,
    description: 'Protected highland forest reserve sheltering deer, monkeys, wild cats, and sanctuary elephants.',
  },
  {
    id: 'clearwater_fjord',
    name: 'Clearwater Fjord Port',
    subtitle: 'Northwestern Deep-Bay Harbor',
    kind: 'harbor',
    zoneId: 'northpoint_forests',
    x: -36500,
    z: -15500,
    plateauRadius: 360,
    targetElevation: 7,
    description: 'Northwestern glacial river mouth and deep-water coastal timber harbor.',
  },
  {
    id: 'west_horizon_airfield',
    name: 'West Horizon Airfield',
    subtitle: 'Western Regional Aviation & Logistics Base',
    kind: 'airport',
    zoneId: 'sunridge_residential',
    x: -44500,
    z: -3800,
    plateauRadius: 640,
    targetElevation: 18,
    description: 'Expansive western aviation runway and conservation research supply hub.',
  },
  {
    id: 'canyon_mesa_outpost',
    name: 'Canyon Ridge Town',
    subtitle: 'Western Plateau & Highland Crossing',
    kind: 'town',
    zoneId: 'sunridge_residential',
    x: -39500,
    z: 6500,
    plateauRadius: 380,
    targetElevation: 48,
    description: 'Highland frontier town perched along sandstone canyon terraces.',
  },
  {
    id: 'golden_plains_ranch',
    name: 'Golden Plains Ranches',
    subtitle: 'Pastoral Livestock & Horse Heartlands',
    kind: 'village',
    zoneId: 'lakewood_region',
    x: -23500,
    z: 13500,
    plateauRadius: 480,
    targetElevation: 16,
    description: 'Vast sunlit pastures raising horses, cattle, sheep, goats, and working farm dogs.',
  },
  {
    id: 'mistwood_wetlands',
    name: 'Mistwood Delta Reserve',
    subtitle: 'Southwestern Marsh & Waterfowl Estuary',
    kind: 'landmark',
    zoneId: 'lakewood_region',
    x: -31500,
    z: 16500,
    plateauRadius: 340,
    targetElevation: 5.5,
    description: 'Freshwater delta wetlands teeming with ducks, geese, wading birds, and aquatic wildlife.',
  },
];

export interface WaterwayPolylinePoint {
  x: number;
  z: number;
  halfWidth: number;
  waterSurfaceY: number;
  bedDepth: number;
}

export const ZENITH_LAKE_SPEC = {
  cx: -10400,
  cz: -6350,
  rx: 950,
  rz: 680,
  waterSurfaceY: 22,
  bedDepth: 7,
};

export const LAKEWOOD_BASIN_SPEC = {
  cx: -4100,
  cz: 2600,
  rx: 760,
  rz: 620,
  waterSurfaceY: 3.5,
  bedDepth: 5.5,
};

export const SILVERHORN_ALPINE_LAKE_SPEC = {
  cx: -27500,
  cz: -17200,
  rx: 1250,
  rz: 880,
  waterSurfaceY: 42,
  bedDepth: 8,
};

export const MISTWOOD_SANCTUARY_LAKE_SPEC = {
  cx: -29800,
  cz: 14600,
  rx: 1180,
  rz: 860,
  waterSurfaceY: 4.2,
  bedDepth: 5.5,
};

export const ISLAND_RIVERS: { id: string; name: string; points: WaterwayPolylinePoint[] }[] = [
  {
    id: 'river_north_riverview',
    name: 'Riverview Alpine River',
    points: [
      { x: -11200, z: -6550, halfWidth: 95, waterSurfaceY: 21.5, bedDepth: 5 },
      { x: -13600, z: -7200, halfWidth: 105, waterSurfaceY: 16, bedDepth: 5 },
      { x: -16200, z: -7750, halfWidth: 115, waterSurfaceY: 11, bedDepth: 5 },
      { x: -18600, z: -8600, halfWidth: 130, waterSurfaceY: 5, bedDepth: 5.5 },
      { x: -20800, z: -9800, halfWidth: 155, waterSurfaceY: 0, bedDepth: 6 },
      { x: -22800, z: -11000, halfWidth: 185, waterSurfaceY: -0.38, bedDepth: 6 },
    ],
  },
  {
    id: 'river_east_bay',
    name: 'Metrovale–Lakewood Valley River',
    points: [
      { x: -9500, z: -5950, halfWidth: 90, waterSurfaceY: 21, bedDepth: 5 },
      { x: -7200, z: -4800, halfWidth: 100, waterSurfaceY: 14, bedDepth: 5 },
      { x: -4600, z: -3600, halfWidth: 115, waterSurfaceY: 9, bedDepth: 5 },
      { x: -3400, z: -1200, halfWidth: 120, waterSurfaceY: 6, bedDepth: 5 },
      { x: -4100, z: 2600, halfWidth: 135, waterSurfaceY: 3.5, bedDepth: 5.5 },
      { x: -2400, z: 4800, halfWidth: 140, waterSurfaceY: 1.5, bedDepth: 5.5 },
      { x: -1400, z: 8800, halfWidth: 170, waterSurfaceY: -0.38, bedDepth: 6 },
      { x: -1200, z: 11800, halfWidth: 210, waterSurfaceY: -0.38, bedDepth: 6 },
    ],
  },
  {
    id: 'river_silverhorn_fjord',
    name: 'Silverhorn–Clearwater Glacial River',
    points: [
      { x: -28400, z: -17200, halfWidth: 110, waterSurfaceY: 41.5, bedDepth: 5.5 },
      { x: -31800, z: -16800, halfWidth: 125, waterSurfaceY: 24, bedDepth: 5.5 },
      { x: -35000, z: -16600, halfWidth: 145, waterSurfaceY: 10, bedDepth: 6 },
      { x: -38500, z: -17800, halfWidth: 175, waterSurfaceY: 2.5, bedDepth: 6 },
      { x: -42000, z: -19500, halfWidth: 210, waterSurfaceY: -0.38, bedDepth: 6.5 },
    ],
  },
  {
    id: 'river_redwood_mistwood',
    name: 'Redwood–Mistwood Continental River',
    points: [
      { x: -27400, z: -11500, halfWidth: 110, waterSurfaceY: 34, bedDepth: 5.5 },
      { x: -28200, z: -4200, halfWidth: 125, waterSurfaceY: 20, bedDepth: 5.5 },
      { x: -29400, z: 4200, halfWidth: 140, waterSurfaceY: 11, bedDepth: 5.5 },
      { x: -29800, z: 14600, halfWidth: 165, waterSurfaceY: 4.2, bedDepth: 5.5 },
      { x: -31200, z: 19800, halfWidth: 195, waterSurfaceY: 0.5, bedDepth: 6 },
      { x: -32600, z: 24800, halfWidth: 230, waterSurfaceY: -0.38, bedDepth: 6.5 },
    ],
  },
];

export interface RailwayPolylineSpec {
  id: string;
  name: string;
  points: Array<{ x: number; z: number }>;
}

export const ISLAND_RAILWAY_LINES: RailwayPolylineSpec[] = [
  {
    id: 'rail_north_south_mainline',
    name: 'Urbanverse Coastal & Industrial Mainline',
    points: [
      { x: -100, z: 7400 }, // Port Royale Harbor docks
      { x: -1200, z: 4200 },
      { x: 26, z: 90 }, // Vice Bay Coast rail corridor
      { x: 20, z: -105 }, // Vice Bay North Rail Terminal
      { x: -850, z: -1650 }, // North Bay rail embankment
      { x: -1100, z: -3300 }, // Ironridge Industrial Zone freight yards
      { x: -2400, z: -5400 }, // Metrovale Grand Station
    ],
  },
  {
    id: 'rail_trans_island_airport',
    name: 'Metrovale–Airport Express Rail',
    points: [
      { x: -2400, z: -5400 }, // Metrovale Grand Station
      { x: -6400, z: -6100 }, // Evergreen Pass
      { x: -10400, z: -4800 }, // Zenith South
      { x: -14600, z: -3600 },
      { x: -17400, z: -2400 }, // Urbanverse International Airport
    ],
  },
  {
    id: 'rail_western_frontier_express',
    name: 'Western Frontier Trans-Continental Line',
    points: [
      { x: -17400, z: -2400 }, // Urbanverse International Airport
      { x: -25200, z: -6800 },
      { x: -28500, z: -13500 }, // Redwood Wildlife Sanctuary Depot
      { x: -36500, z: -15500 }, // Clearwater Fjord Port
      { x: -44500, z: -3800 }, // West Horizon Airfield
      { x: -39500, z: 6500 }, // Canyon Ridge Town
      { x: -23500, z: 13500 }, // Golden Plains Ranches
      { x: -6600, z: 4600 }, // Dreamland Entertainment Hub
    ],
  },
];

export type IslandRoadType =
  | 'highway'
  | 'main'
  | 'residential'
  | 'commercial'
  | 'industrial'
  | 'rural'
  | 'forest'
  | 'mountain'
  | 'coastal'
  | 'airport'
  | 'port'
  | 'farm'
  | 'dirt_gravel'
  | 'pedestrian'
  | 'bridge'
  | 'tunnel';

export interface HighwaySegmentSpec {
  id: string;
  name: string;
  roadType?: IslandRoadType;
  ax: number;
  az: number;
  bx: number;
  bz: number;
  halfWidth: number;
  width: number;
  speedLimitKmh: number;
  connectedRoadIds: string[];
  isBridge?: boolean;
  bridgeDeckY?: number;
  isTunnel?: boolean;
}

/**
 * Calibrated Island Coastline Geometry (2,050+ km² Land Target).
 * Center and harmonic scale ensure:
 * 1) Genuine irregular coastal contour (Vice Bay natural harbor cove, Paradise Beach, Azure Cove & Port Royale peninsulas) surrounded completely by ocean water.
 * 2) Exact eastern Vice Bay coast passes cleanly at (x = +66 m, z = 0 m), keeping Vice Bay Central untouched.
 */
const CALIBRATED_RADIUS_SCALE = 24750;

function rawHarmonicRadius(theta: number): number {
  const lobe2 = 0.085 * Math.cos(2 * theta - 0.15);
  const lobe3 = 0.065 * Math.sin(3 * theta + 0.45);
  const lobe4 = 0.045 * Math.cos(4 * theta - 1.15);
  const lobe5 = 0.045 * Math.sin(5 * theta + 1.8);
  const lobe7 = 0.025 * Math.cos(7 * theta - 0.6);
  // Deep natural Vice Bay Harbor indentation centered at theta = 0 (X = +66, Z = 0),
  // flanked by broad northeastern (Paradise/Metrovale) and southeastern (Port Royale/Eastern Frontier) capes
  const viceBayHarborCove = -0.22 * Math.exp(-Math.pow(Math.atan2(Math.sin(theta), Math.cos(theta)), 2) / 0.045);
  const portRoyalePeninsula = 0.24 * Math.exp(-Math.pow(theta - 0.66, 2) / 0.22);
  const paradisePeninsula = 0.24 * Math.exp(-Math.pow(theta + 0.64, 2) / 0.22);
  return (
    CALIBRATED_RADIUS_SCALE *
    (1 + lobe2 + lobe3 + lobe4 + lobe5 + lobe7 + viceBayHarborCove + portRoyalePeninsula + paradisePeninsula)
  );
}

// Position Island Center so rawHarmonicRadius(0) lands right at Vice Bay's eastern shoreline (X = +66, Z = 0)
export const ISLAND_CENTER = {
  x: 66 - rawHarmonicRadius(0),
  z: 0,
};

function hash2D(ix: number, iz: number): number {
  let n = Math.imul(ix + 4099, 374761393) + Math.imul(iz + 8191, 668265263);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export function smoothValueNoise2D(x: number, z: number, cellSize: number): number {
  const gx = x / cellSize;
  const gz = z / cellSize;
  const ix = Math.floor(gx);
  const iz = Math.floor(gz);
  const fx = gx - ix;
  const fz = gz - iz;
  const u = fx * fx * (3 - 2 * fx);
  const v = fz * fz * (3 - 2 * fz);

  const a = hash2D(ix, iz);
  const b = hash2D(ix + 1, iz);
  const c = hash2D(ix, iz + 1);
  const d = hash2D(ix + 1, iz + 1);

  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function fbm2D(x: number, z: number, baseCell: number, octaves = 3): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    sum += amp * smoothValueNoise2D(x * freq, z * freq, baseCell);
    norm += amp;
    amp *= 0.5;
    freq *= 2.02;
  }
  return sum / norm;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Signed distance from the natural irregular island coastline in metres.
 * Positive = inland land mass; 0 = shoreline; Negative = surrounding open ocean.
 */
export function getCoastlineSignedDistance(x: number, z: number): number {
  const dx = x - ISLAND_CENTER.x;
  const dz = z - ISLAND_CENTER.z;
  const r = Math.hypot(dx, dz);
  const theta = Math.atan2(dz, dx);

  // Taper coastal fractal noise gently right near Vice Bay origin (0..180m) so (66, 0) stays anchored cleanly
  const originDist = Math.hypot(x - 66, z);
  const noiseWeight = smoothstep(80, 750, originDist);
  const coastNoise = (fbm2D(x + 9123, z - 4411, 1650, 3) - 0.5) * 1450 * noiseWeight;

  const targetRadius = rawHarmonicRadius(theta) + coastNoise;
  return targetRadius - r;
}

export function isPointOnIslandLand(x: number, z: number): boolean {
  return getCoastlineSignedDistance(x, z) >= 0;
}

function distToSegmentSq(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number
): { distSq: number; t: number } {
  const abx = bx - ax;
  const abz = bz - az;
  const lenSq = abx * abx + abz * abz;
  if (lenSq < 1e-6) {
    const dx = px - ax;
    const dz = pz - az;
    return { distSq: dx * dx + dz * dz, t: 0 };
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (pz - az) * abz) / lenSq));
  const cx = ax + t * abx;
  const cz = az + t * abz;
  const dx = px - cx;
  const dz = pz - cz;
  return { distSq: dx * dx + dz * dz, t };
}

/**
 * Queries nearest carved river/lake at (x, z) for water rendering, swimming physics, and terrain carving.
 */
export function sampleWaterBodyAt(
  x: number,
  z: number
): { inWater: boolean; waterSurfaceY: number; bedElevationOffset: number; bodyName: string | null } {
  let bankBedOffset = 0;
  let bankSurfaceY = ISLAND_WORLD_BOUNDS.waterSurfaceY;

  // 1. Zenith Lake (Highland Reservoir)
  const zlDx = (x - ZENITH_LAKE_SPEC.cx) / ZENITH_LAKE_SPEC.rx;
  const zlDz = (z - ZENITH_LAKE_SPEC.cz) / ZENITH_LAKE_SPEC.rz;
  const zlNoise = (smoothValueNoise2D(x, z, 360) - 0.5) * 0.22;
  const zlDist = Math.hypot(zlDx, zlDz) + zlNoise;
  if (zlDist < 1.0) {
    const depthFactor = Math.max(0, 1 - zlDist);
    return {
      inWater: true,
      waterSurfaceY: ZENITH_LAKE_SPEC.waterSurfaceY,
      bedElevationOffset: -ZENITH_LAKE_SPEC.bedDepth * depthFactor,
      bodyName: 'Zenith Lake',
    };
  } else if (zlDist < 1.15) {
    bankBedOffset = -ZENITH_LAKE_SPEC.bedDepth * Math.max(0, 1 - zlDist);
    bankSurfaceY = ZENITH_LAKE_SPEC.waterSurfaceY;
  }

  // 2. Lakewood Freshwater Basin
  const lwDx = (x - LAKEWOOD_BASIN_SPEC.cx) / LAKEWOOD_BASIN_SPEC.rx;
  const lwDz = (z - LAKEWOOD_BASIN_SPEC.cz) / LAKEWOOD_BASIN_SPEC.rz;
  const lwNoise = (smoothValueNoise2D(x + 700, z - 300, 320) - 0.5) * 0.2;
  const lwDist = Math.hypot(lwDx, lwDz) + lwNoise;
  if (lwDist < 1.0) {
    const depthFactor = Math.max(0, 1 - lwDist);
    return {
      inWater: true,
      waterSurfaceY: LAKEWOOD_BASIN_SPEC.waterSurfaceY,
      bedElevationOffset: -LAKEWOOD_BASIN_SPEC.bedDepth * depthFactor,
      bodyName: 'Lakewood Basin',
    };
  } else if (lwDist < 1.15 && bankBedOffset === 0) {
    bankBedOffset = -LAKEWOOD_BASIN_SPEC.bedDepth * Math.max(0, 1 - lwDist);
    bankSurfaceY = LAKEWOOD_BASIN_SPEC.waterSurfaceY;
  }

  // 2b. Silverhorn Alpine Glacial Lake
  const slDx = (x - SILVERHORN_ALPINE_LAKE_SPEC.cx) / SILVERHORN_ALPINE_LAKE_SPEC.rx;
  const slDz = (z - SILVERHORN_ALPINE_LAKE_SPEC.cz) / SILVERHORN_ALPINE_LAKE_SPEC.rz;
  if (Math.abs(slDx) < 1.35 && Math.abs(slDz) < 1.35) {
    const slNoise = (smoothValueNoise2D(x - 1100, z + 520, 420) - 0.5) * 0.22;
    const slDist = Math.hypot(slDx, slDz) + slNoise;
    if (slDist < 1.0) {
      const depthFactor = Math.max(0, 1 - slDist);
      return {
        inWater: true,
        waterSurfaceY: SILVERHORN_ALPINE_LAKE_SPEC.waterSurfaceY,
        bedElevationOffset: -SILVERHORN_ALPINE_LAKE_SPEC.bedDepth * depthFactor,
        bodyName: 'Silverhorn Alpine Lake',
      };
    } else if (slDist < 1.15 && bankBedOffset === 0) {
      bankBedOffset = -SILVERHORN_ALPINE_LAKE_SPEC.bedDepth * Math.max(0, 1 - slDist);
      bankSurfaceY = SILVERHORN_ALPINE_LAKE_SPEC.waterSurfaceY;
    }
  }

  // 2c. Mistwood Sanctuary Delta Lake
  const mwDx = (x - MISTWOOD_SANCTUARY_LAKE_SPEC.cx) / MISTWOOD_SANCTUARY_LAKE_SPEC.rx;
  const mwDz = (z - MISTWOOD_SANCTUARY_LAKE_SPEC.cz) / MISTWOOD_SANCTUARY_LAKE_SPEC.rz;
  if (Math.abs(mwDx) < 1.35 && Math.abs(mwDz) < 1.35) {
    const mwNoise = (smoothValueNoise2D(x + 900, z - 850, 380) - 0.5) * 0.22;
    const mwDist = Math.hypot(mwDx, mwDz) + mwNoise;
    if (mwDist < 1.0) {
      const depthFactor = Math.max(0, 1 - mwDist);
      return {
        inWater: true,
        waterSurfaceY: MISTWOOD_SANCTUARY_LAKE_SPEC.waterSurfaceY,
        bedElevationOffset: -MISTWOOD_SANCTUARY_LAKE_SPEC.bedDepth * depthFactor,
        bodyName: 'Mistwood Sanctuary Lake',
      };
    } else if (mwDist < 1.15 && bankBedOffset === 0) {
      bankBedOffset = -MISTWOOD_SANCTUARY_LAKE_SPEC.bedDepth * Math.max(0, 1 - mwDist);
      bankSurfaceY = MISTWOOD_SANCTUARY_LAKE_SPEC.waterSurfaceY;
    }
  }

  // 3. Rivers
  for (const river of ISLAND_RIVERS) {
    for (let i = 0; i < river.points.length - 1; i++) {
      const p0 = river.points[i];
      const p1 = river.points[i + 1];
      const seg = distToSegmentSq(x, z, p0.x, p0.z, p1.x, p1.z);
      const halfW = p0.halfWidth + (p1.halfWidth - p0.halfWidth) * seg.t;
      const d = Math.sqrt(seg.distSq);
      if (d < halfW * 1.45) {
        const surfY = p0.waterSurfaceY + (p1.waterSurfaceY - p0.waterSurfaceY) * seg.t;
        const bed = p0.bedDepth + (p1.bedDepth - p0.bedDepth) * seg.t;
        const centerFactor = Math.max(0, 1 - d / (halfW * 1.15));
        return {
          inWater: d < halfW,
          waterSurfaceY: surfY,
          bedElevationOffset: -bed * centerFactor,
          bodyName: river.name,
        };
      }
    }
  }

  return {
    inWater: false,
    waterSurfaceY: bankSurfaceY,
    bedElevationOffset: bankBedOffset,
    bodyName: null,
  };
}

let cachedHighwaySegments: HighwaySegmentSpec[] = [];

export function registerIslandHighwaySegments(segments: HighwaySegmentSpec[]) {
  cachedHighwaySegments = segments;
}

/**
 * Samples nearest island highway/bridge/tunnel corridor at (x, z) so roads remain smoothly drivable
 * across mountains, valleys, and rivers without clipping into steep slopes or sinking into rivers.
 */
export function sampleHighwayCorridorAt(x: number, z: number): {
  onRoad: boolean;
  onBridge: boolean;
  inTunnel: boolean;
  blendWeight: number;
  roadY: number;
  roadName: string | null;
  roadType: IslandRoadType | null;
} {
  // Outside core Vice Bay grid (|x| > 130 || |z| > 130)
  let bestDist = Infinity;
  let bestSeg: HighwaySegmentSpec | null = null;
  let bestT = 0;

  for (let i = 0; i < cachedHighwaySegments.length; i++) {
    const seg = cachedHighwaySegments[i];
    const pad = seg.halfWidth * 4.5;
    const minX = Math.min(seg.ax, seg.bx) - pad;
    const maxX = Math.max(seg.ax, seg.bx) + pad;
    const minZ = Math.min(seg.az, seg.bz) - pad;
    const maxZ = Math.max(seg.az, seg.bz) + pad;
    if (x < minX || x > maxX || z < minZ || z > maxZ) continue;

    const hit = distToSegmentSq(x, z, seg.ax, seg.az, seg.bx, seg.bz);
    const dist = Math.sqrt(hit.distSq);
    if (dist < bestDist) {
      bestDist = dist;
      bestSeg = seg;
      bestT = hit.t;
    }
  }

  if (!bestSeg || bestDist > bestSeg.halfWidth * 3.8) {
    return {
      onRoad: false,
      onBridge: false,
      inTunnel: false,
      blendWeight: 0,
      roadY: 0,
      roadName: null,
      roadType: null,
    };
  }

  const onRoad = bestDist <= bestSeg.halfWidth;
  const blendWeight = 1 - smoothstep(bestSeg.halfWidth, bestSeg.halfWidth * 3.8, bestDist);

  let roadY: number;
  const waterHit = sampleWaterBodyAt(x, z);
  const crossesWaterChannel = waterHit.inWater || waterHit.bedElevationOffset < -0.15;

  if (bestSeg.isBridge) {
    const elevA = computeNaturalIslandElevation(bestSeg.ax, bestSeg.az, true);
    const elevB = computeNaturalIslandElevation(bestSeg.bx, bestSeg.bz, true);
    const baseBridgeY = elevA + (elevB - elevA) * bestT;
    const endRamp = smoothstep(0.0, 0.3, Math.min(bestT, 1 - bestT));
    const archLift = Math.sin(bestT * Math.PI) * 2.4;
    const deckClearanceY = Math.max(bestSeg.bridgeDeckY ?? 8.5, baseBridgeY) + archLift;
    roadY = baseBridgeY + (deckClearanceY - baseBridgeY) * endRamp;
  } else if (bestSeg.isTunnel) {
    // Bore straight through the mountain between tunnel portals at a smooth drivable grade
    const elevA = computeNaturalIslandElevation(bestSeg.ax, bestSeg.az, true);
    const elevB = computeNaturalIslandElevation(bestSeg.bx, bestSeg.bz, true);
    roadY = elevA + (elevB - elevA) * bestT;
  } else {
    // Follow 5-point graded centerline terrain profile mid-segment, with engineered cut-and-fill grading on
    // mountain/arterial corridors so climbs never inherit jagged cliff noise or abrupt endpoint snaps.
    const segDx = bestSeg.bx - bestSeg.ax;
    const segDz = bestSeg.bz - bestSeg.az;
    const segLen = Math.max(200, Math.hypot(segDx, segDz));
    const isMountain = bestSeg.roadType === 'mountain';
    const isArterial = bestSeg.roadType === 'main' || bestSeg.roadType === 'highway' || bestSeg.roadType === 'coastal';
    const dtStep = Math.min(isMountain ? 0.2 : 0.14, (isMountain ? 440 : 340) / segLen);
    const sampleAtT = (tVal: number) => {
      const tc = Math.max(0, Math.min(1, tVal));
      return computeNaturalIslandElevation(bestSeg!.ax + segDx * tc, bestSeg!.az + segDz * tc, true);
    };
    const hM2 = sampleAtT(bestT - dtStep * 2);
    const hM1 = sampleAtT(bestT - dtStep);
    const h0 = sampleAtT(bestT);
    const hP1 = sampleAtT(bestT + dtStep);
    const hP2 = sampleAtT(bestT + dtStep * 2);
    let smoothedY = hM2 * 0.14 + hM1 * 0.22 + h0 * 0.28 + hP1 * 0.22 + hP2 * 0.14;
    if (isMountain) {
      const elevA = computeNaturalIslandElevation(bestSeg.ax, bestSeg.az, true);
      const elevB = computeNaturalIslandElevation(bestSeg.bx, bestSeg.bz, true);
      const linearGradeY = elevA + (elevB - elevA) * bestT;
      const midTerrainWeight = Math.sin(bestT * Math.PI) * 0.06;
      roadY = linearGradeY + (smoothedY - linearGradeY) * midTerrainWeight;
    } else {
      if (isArterial) {
        const elevA = computeNaturalIslandElevation(bestSeg.ax, bestSeg.az, true);
        const elevB = computeNaturalIslandElevation(bestSeg.bx, bestSeg.bz, true);
        const linearGradeY = elevA + (elevB - elevA) * smoothstep(0.0, 1.0, bestT);
        smoothedY = smoothedY * 0.72 + linearGradeY * 0.28;
      }
      const endDist = Math.min(bestT, 1 - bestT);
      const endLock = 1 - smoothstep(0.0, Math.min(0.14, 340 / segLen), endDist);
      roadY = smoothedY + (h0 - smoothedY) * endLock;
    }

    // Inside and around flat city/suburb/industrial plateaus, blend highway corridor smoothly onto plateau height
    for (let sIdx = 0; sIdx < ISLAND_SETTLEMENTS.length; sIdx++) {
      const s = ISLAND_SETTLEMENTS[sIdx];
      if (s.id === 'silverhorn_peaks') continue;
      if (isMountain && s.id === 'frostpeak_mountains') continue;
      const sd = Math.hypot(x - s.x, z - s.z);
      const outerPad = s.id === 'frostpeak_mountains' ? 620 : 460;
      if (sd <= s.plateauRadius) {
        roadY = h0;
        break;
      } else if (sd < s.plateauRadius + outerPad) {
        const blend = 1 - smoothstep(s.plateauRadius, s.plateauRadius + outerPad, sd);
        roadY = roadY + (h0 - roadY) * blend;
        break;
      }
    }
  }

  // Whenever an arterial road spans across a river or lake margin, elevate the roadbed onto a bridged causeway deck
  if (crossesWaterChannel) {
    roadY = Math.max(roadY, waterHit.waterSurfaceY + 3.2);
  }

  return {
    onRoad,
    onBridge: Boolean((bestSeg.isBridge || waterHit.inWater) && onRoad),
    inTunnel: Boolean(bestSeg.isTunnel && onRoad),
    blendWeight,
    roadY,
    roadName: bestSeg.name,
    roadType: bestSeg.roadType ?? (bestSeg.isBridge ? 'bridge' : bestSeg.isTunnel ? 'tunnel' : 'main'),
  };
}

/**
 * Computes raw natural geological elevation (coastline, beaches, sea cliffs, plains, hills, Frostpeak alpine range,
 * settlement plateaus, and optional carved river/lake channels) at any world (x, z) in metres.
 */
export function computeNaturalIslandElevation(
  x: number,
  z: number,
  ignoreCarvedWater = false
): number {
  const coastDist = getCoastlineSignedDistance(x, z);

  // Ocean underwater bathymetry outside island shore
  if (coastDist < 0) {
    const seaDepth = Math.max(-22, coastDist * 0.045);
    return Math.min(-0.15, seaDepth);
  }

  // Rolling continental elevation + biome mountain ranges
  const macroNoise = fbm2D(x + 2100, z + 3900, 2600, 3);
  const detailNoise = fbm2D(x - 1400, z + 8200, 420, 3);
  let elev = 1.5 + macroNoise * 22 + detailNoise * 7;

  // Gentle coastal beach slope (unless Westridge Sea Cliffs!)
  const westridgeDist = Math.hypot((x - -21400) / 2200, (z - -800) / 3400);
  const cliffFactor = Math.max(0, 1 - smoothstep(0.3, 1.15, westridgeDist));
  const beachFactor = smoothstep(0, 180, coastDist);

  if (cliffFactor > 0.1) {
    elev += cliffFactor * 62 * smoothstep(0, 65, coastDist);
  } else {
    elev *= beachFactor;
  }

  // Frostpeak Alpine Mountain Range (North Central: soaring peaks up to ~580m)
  const fpDist = Math.hypot((x - -11400) / 4200, (z - -9400) / 3100);
  if (fpDist < 1.35) {
    const ridgeNoise = 1 - Math.abs(fbm2D(x * 1.4, z * 1.4, 950, 3) * 2 - 1);
    const envelope = Math.pow(Math.max(0, 1 - fpDist / 1.35), 1.45);
    elev += envelope * (180 + ridgeNoise * 410);
  }

  // Evergreen Timber Highlands (Northeast Highlands)
  const egDist = Math.hypot((x - -6200) / 3400, (z - -7600) / 2800);
  if (egDist < 1.2) {
    const envelope = Math.pow(Math.max(0, 1 - egDist / 1.2), 1.3);
    elev += envelope * (38 + detailNoise * 65);
  }

  // Sunridge Hills (Southwest)
  const srDist = Math.hypot((x - -13600) / 3600, (z - 5400) / 3000);
  if (srDist < 1.25) {
    const envelope = Math.pow(Math.max(0, 1 - srDist / 1.25), 1.35);
    elev += envelope * (42 + macroNoise * 85);
  }

  // Emerald Ridge Central Highlands (West of Vice Bay)
  const erDist = Math.hypot((x - -3200) / 2400, (z - -1600) / 2000);
  if (erDist < 1.1) {
    const envelope = Math.pow(Math.max(0, 1 - erDist / 1.1), 1.4);
    elev += envelope * (28 + detailNoise * 44);
  }

  // Silverhorn Alpine Massif (Western High Mountain Range: soaring peaks up to ~640m)
  const shDist = Math.hypot((x - -29500) / 5600, (z - -21000) / 4200);
  if (shDist < 1.35) {
    const ridgeNoise = 1 - Math.abs(fbm2D(x * 1.2, z * 1.2, 1150, 3) * 2 - 1);
    const envelope = Math.pow(Math.max(0, 1 - shDist / 1.35), 1.45);
    elev += envelope * (210 + ridgeNoise * 435);
  }

  // Redwood Sanctuary Forest Highlands
  const rwDist = Math.hypot((x - -28500) / 4800, (z - -13500) / 4200);
  if (rwDist < 1.25) {
    const envelope = Math.pow(Math.max(0, 1 - rwDist / 1.25), 1.35);
    elev += envelope * (44 + detailNoise * 68);
  }

  // Canyon Ridge Western Uplands
  const crDist = Math.hypot((x - -39500) / 4400, (z - 6500) / 3800);
  if (crDist < 1.25) {
    const envelope = Math.pow(Math.max(0, 1 - crDist / 1.25), 1.38);
    elev += envelope * (38 + macroNoise * 76);
  }

  // Flatten settlement plateaus smoothly for cities, towns, airport, ports & alpine summits
  for (let i = 0; i < ISLAND_SETTLEMENTS.length; i++) {
    const s = ISLAND_SETTLEMENTS[i];
    const radius = s.id === 'silverhorn_peaks' ? 160 : s.plateauRadius;
    const outer =
      s.id === 'silverhorn_peaks'
        ? 480
        : s.id === 'frostpeak_mountains'
        ? 1120
        : s.plateauRadius * 1.9;
    const d = Math.hypot(x - s.x, z - s.z);
    if (d < outer) {
      const w = 1 - smoothstep(radius, outer, d);
      elev = elev + (s.targetElevation - elev) * w;
    }
  }

  // Carve lakes and river beds below water surface
  if (!ignoreCarvedWater) {
    const water = sampleWaterBodyAt(x, z);
    if (water.bedElevationOffset < 0) {
      elev = Math.min(elev, water.waterSurfaceY + water.bedElevationOffset);
    }
  }

  return elev;
}

export type TerrainBiome =
  | 'ocean'
  | 'beach'
  | 'wetland'
  | 'grassland'
  | 'urban'
  | 'road'
  | 'farmland'
  | 'forest'
  | 'highland'
  | 'alpine_rock'
  | 'alpine_snow'
  | 'river_lake';

export function sampleBiomeAndHeight(x: number, z: number): {
  height: number;
  biome: TerrainBiome;
  isLand: boolean;
  onRoad: boolean;
  onBridge: boolean;
} {
  const coastDist = getCoastlineSignedDistance(x, z);
  const naturalH = computeNaturalIslandElevation(x, z, false);
  const roadHit = sampleHighwayCorridorAt(x, z);
  const waterHit = sampleWaterBodyAt(x, z);

  let finalH = naturalH;
  if (roadHit.blendWeight > 0) {
    finalH = naturalH + (roadHit.roadY - naturalH) * roadHit.blendWeight;
  }

  if (coastDist < 0 && !roadHit.onBridge) {
    return { height: finalH, biome: 'ocean', isLand: false, onRoad: false, onBridge: false };
  }

  if (roadHit.onRoad) {
    return {
      height: finalH,
      biome: 'road',
      isLand: true,
      onRoad: true,
      onBridge: roadHit.onBridge,
    };
  }

  if (waterHit.inWater) {
    return { height: finalH, biome: 'river_lake', isLand: true, onRoad: false, onBridge: false };
  }

  if (finalH >= 260) {
    return { height: finalH, biome: 'alpine_snow', isLand: true, onRoad: false, onBridge: false };
  }
  if (finalH >= 135) {
    return { height: finalH, biome: 'alpine_rock', isLand: true, onRoad: false, onBridge: false };
  }

  // Urban plateaus (prioritized over coastal sand once inland from shoreline)
  if (coastDist >= 22) {
    for (const s of ISLAND_SETTLEMENTS) {
      if (
        (s.kind === 'city' || s.kind === 'town' || s.kind === 'industrial' || s.kind === 'airport' || s.kind === 'harbor') &&
        Math.hypot(x - s.x, z - s.z) < s.plateauRadius * 1.25
      ) {
        return { height: finalH, biome: 'urban', isLand: true, onRoad: false, onBridge: false };
      }
    }
  }

  if (coastDist < 85 && finalH < 4.5) {
    return { height: finalH, biome: 'beach', isLand: true, onRoad: false, onBridge: false };
  }

  // Coastal & river-delta wetlands (Lakewood basin marshes, Mistwood Reserve marshes, Clearwater & Riverview deltas)
  const nearLakewoodMarsh = Math.hypot((x - -4100) / 1700, (z - 2600) / 1400) < 1.1 && finalH < 8.5;
  const nearMistwoodMarsh = Math.hypot((x - -30600) / 3600, (z - 16200) / 3200) < 1.15 && finalH < 9.5;
  const nearRiverDeltaMarsh =
    (Math.hypot((x - -19000) / 2600, (z - -8800) / 1900) < 1.0 ||
      Math.hypot((x - -1500) / 1800, (z - 8600) / 1900) < 1.0 ||
      Math.hypot((x - -38500) / 2800, (z - -17500) / 2400) < 1.0) &&
    finalH < 8.5;
  if (nearLakewoodMarsh || nearMistwoodMarsh || nearRiverDeltaMarsh || (waterHit.bedElevationOffset < -0.1 && finalH < 9.5)) {
    return { height: finalH, biome: 'wetland', isLand: true, onRoad: false, onBridge: false };
  }

  // Farmland & pastoral ranch belts (Greenfield Farms + Golden Plains Ranches)
  if (
    (Math.hypot(x - -3600, z - 6600) < 2300 || Math.hypot(x - -23500, z - 13500) < 3600) &&
    finalH < 28
  ) {
    return { height: finalH, biome: 'farmland', isLand: true, onRoad: false, onBridge: false };
  }

  if (finalH >= 55) {
    return { height: finalH, biome: 'highland', isLand: true, onRoad: false, onBridge: false };
  }

  // Natural rolling grasslands in sunnier southern/western lowlands & open valley meadows (organic noise-warped transition)
  const moistureNoise = fbm2D(x - 3200, z + 5100, 3200, 2);
  if (finalH < 34 && (z + (moistureNoise - 0.5) * 5200 > 900 || moistureNoise > 0.58)) {
    return { height: finalH, biome: 'grassland', isLand: true, onRoad: false, onBridge: false };
  }

  return { height: finalH, biome: 'forest', isLand: true, onRoad: false, onBridge: false };
}

export interface IslandGeographicAudit {
  targetLandAreaKm2: number;
  boundingWidthMeters: number;
  boundingDepthMeters: number;
  totalDomainAreaKm2: number;
  actualLandAreaKm2: number;
  actualLandAreaM2: number;
  waterAreaKm2: number;
  maxElevationMeters: number;
  totalChunksCount: number;
  chunkSizeMeters: number;
  sampleStepMeters: number;
  regionAreasKm2: Record<string, number>;
}

let cachedGeoAudit: IslandGeographicAudit | null = null;

/**
 * Integrates the actual irregular terrain heightfield across the entire world bounding domain
 * on a deterministic 250m grid to calculate genuine playable land area (km² & m²) and region areas.
 */
export function computeActualIslandGeographyMetrics(
  zoneCenters: Array<{ id: string; centerX: number; centerZ: number }>
): IslandGeographicAudit {
  const step = 250; // 250 m × 250 m cell = 62,500 m² per sample (~71,800 samples, ~4ms)
  const cellAreaM2 = step * step;
  let landCells = 0;
  let waterCells = 0;
  let maxElev = 0;
  const regionCellCounts: Record<string, number> = {};
  for (const z of zoneCenters) {
    regionCellCounts[z.id] = 0;
  }

  for (let x = ISLAND_WORLD_BOUNDS.minX + step * 0.5; x < ISLAND_WORLD_BOUNDS.maxX; x += step) {
    for (let z = ISLAND_WORLD_BOUNDS.minZ + step * 0.5; z < ISLAND_WORLD_BOUNDS.maxZ; z += step) {
      if (isPointOnIslandLand(x, z)) {
        landCells++;
        const h = computeNaturalIslandElevation(x, z, false);
        if (h > maxElev) maxElev = h;

        if (zoneCenters.length > 0) {
          let bestId = zoneCenters[0].id;
          let bestDistSq = Infinity;
          for (let i = 0; i < zoneCenters.length; i++) {
            const zc = zoneCenters[i];
            const dSq = (x - zc.centerX) * (x - zc.centerX) + (z - zc.centerZ) * (z - zc.centerZ);
            if (dSq < bestDistSq) {
              bestDistSq = dSq;
              bestId = zc.id;
            }
          }
          regionCellCounts[bestId] = (regionCellCounts[bestId] ?? 0) + 1;
        }
      } else {
        waterCells++;
      }
    }
  }

  const actualLandAreaM2 = landCells * cellAreaM2;
  const actualLandAreaKm2 = Number((actualLandAreaM2 / 1_000_000).toFixed(2));
  const waterAreaKm2 = Number(((waterCells * cellAreaM2) / 1_000_000).toFixed(2));
  const regionAreasKm2: Record<string, number> = {};
  for (const id of Object.keys(regionCellCounts)) {
    regionAreasKm2[id] = Number(((regionCellCounts[id] * cellAreaM2) / 1_000_000).toFixed(2));
  }

  const cols = Math.ceil(ISLAND_WORLD_BOUNDS.widthMeters / CHUNK_SIZE_METERS);
  const rows = Math.ceil(ISLAND_WORLD_BOUNDS.depthMeters / CHUNK_SIZE_METERS);

  cachedGeoAudit = {
    targetLandAreaKm2: TARGET_ISLAND_LAND_AREA_KM2,
    boundingWidthMeters: ISLAND_WORLD_BOUNDS.widthMeters,
    boundingDepthMeters: ISLAND_WORLD_BOUNDS.depthMeters,
    totalDomainAreaKm2: Number(
      ((ISLAND_WORLD_BOUNDS.widthMeters * ISLAND_WORLD_BOUNDS.depthMeters) / 1_000_000).toFixed(2)
    ),
    actualLandAreaKm2,
    actualLandAreaM2,
    waterAreaKm2,
    maxElevationMeters: Math.round(maxElev),
    totalChunksCount: cols * rows,
    chunkSizeMeters: CHUNK_SIZE_METERS,
    sampleStepMeters: step,
    regionAreasKm2,
  };
  return cachedGeoAudit;
}

export function getCachedIslandGeographyAudit(): IslandGeographicAudit | null {
  return cachedGeoAudit;
}
