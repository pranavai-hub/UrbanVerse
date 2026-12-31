import { GPSRouteResult, Vector3Tuple } from '../../types/game';
import { MARINA_PIER_BOUNDS, distance2D, groundHeightAt } from '../physics/collision';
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
  DISTRICT_ZONES,
  VICE_BAY_BUILDINGS,
} from '../world/cities/worldData';
import {
  HighwaySegmentSpec,
  IslandRoadType,
  getCoastlineSignedDistance,
  isPointOnIslandLand,
  registerIslandHighwaySegments,
  sampleHighwayCorridorAt,
} from '../world/islandGeography';
import { getSpeedLimitForRoadType } from './roadNetworkAudit';

export interface RoadGraphNode {
  id: string;
  label: string;
  x: number;
  z: number;
  region: 'vice_bay' | 'metrovale' | 'sunridge' | 'northpoint' | 'lakewood' | 'eastern_frontier';
  zoneId?: string;
  isBridge?: boolean;
  isTunnel?: boolean;
  walkingOnly?: boolean;
}

export interface RoadGraphEdge {
  from: string;
  to: string;
  roadName: string;
  roadType?: IslandRoadType;
  isBridge?: boolean;
  isTunnel?: boolean;
  bridgeDeckY?: number;
  halfWidth?: number;
  walkingOnly?: boolean;
}

/**
 * Connected 500 km² Island Road Network Graph spanning all 17 settlements and 10 zones.
 * Includes local Vice Bay avenues, intercity expressways, river/estuary bridges, mountain passes, and rock tunnels.
 */
export const ROAD_GRAPH_NODES: RoadGraphNode[] = [
  // Local Vice Bay & Immediate Causeway Loop (Preserved core grid)
  { id: 'mv_north_hub', label: 'I-95 North Interchange & Metrovale Approach', x: 0, z: -105, region: 'metrovale', zoneId: 'metrovale_business' },
  { id: 'mv_east_station', label: 'Vice Bay North Rail Terminal', x: 26, z: -105, region: 'metrovale', zoneId: 'metrovale_business' },
  { id: 'mv_industrial_yard', label: 'North Freight Logistics Ramp', x: 42, z: -105, region: 'metrovale', zoneId: 'metrovale_industrial' },
  { id: 'mv_west_junction', label: 'Northpoint West Viaduct Junction', x: -60, z: -105, region: 'metrovale', zoneId: 'metrovale_business' },
  { id: 'i95_bridge_span', label: 'I-95 Intercity Suspension Bridge', x: 0, z: -75, region: 'vice_bay', zoneId: 'vice_bay_central', isBridge: true },

  // Local Northpoint / Emerald Ridge Loop + Timberline Tunnel
  { id: 'np_mirror_lake', label: 'Emerald Ridge Overlook', x: -60, z: -85, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'np_timberline_tunnel', label: 'Timberline Rock Tunnel Pass', x: -60, z: -48, region: 'northpoint', zoneId: 'northpoint_forests', isTunnel: true },
  { id: 'np_emerald_ridge', label: 'Emerald Ridge Highlands & Forest Camp', x: -60, z: -40, region: 'northpoint', zoneId: 'northpoint_forests' },

  // Local Vice Bay North Coastal Access
  { id: 'ef_frontier_cross', label: 'Vice Bay North East Highway Ramp', x: 42, z: -60, region: 'eastern_frontier', zoneId: 'vice_bay_coast' },
  { id: 'ef_coastal_strip', label: 'North Harbor Promenade Gate', x: 58, z: -48, region: 'eastern_frontier', zoneId: 'vice_bay_coast' },

  // Vice Bay Central & Vice Bay Coast Grid
  { id: 'vb_north_cross', label: 'Ocean Drive & North Cross Blvd', x: 0, z: -40, region: 'vice_bay', zoneId: 'vice_bay_central' },
  { id: 'vb_hospital_entry', label: 'Vice Bay General Hospital Entrance', x: -38, z: -61, region: 'vice_bay', zoneId: 'vice_bay_central' },
  { id: 'vb_police_entry', label: 'Vice Bay Police Precinct & College Plaza', x: 0, z: -61, region: 'vice_bay', zoneId: 'vice_bay_central' },
  { id: 'vb_aethelgard_south', label: 'Aethelgard Bay Tower South Atrium', x: -25, z: -7, region: 'vice_bay', zoneId: 'vice_bay_central' },
  { id: 'vb_apex_entry', label: 'Apex Showroom & North East Plaza', x: 12, z: -20, region: 'vice_bay', zoneId: 'vice_bay_central' },
  { id: 'vb_veridian_entry', label: 'Veridian Lofts & Aethelgard Plaza', x: -38, z: -20, region: 'vice_bay', zoneId: 'vice_bay_central' },
  { id: 'vb_west_central', label: 'Coastal Route 1 & Central Blvd', x: -60, z: 0, region: 'vice_bay', zoneId: 'sunridge_residential' },
  { id: 'vb_central_hub', label: 'Ocean Drive Central Intersection', x: 0, z: 0, region: 'vice_bay', zoneId: 'vice_bay_central' },
  { id: 'vb_spawn_promenade', label: 'Ocean Drive South Promenade', x: 0, z: 14, region: 'vice_bay', zoneId: 'vice_bay_central' },
  { id: 'vb_park_plaza', label: 'Bayview Botanical Park & Playground Plaza', x: 26, z: 8, region: 'vice_bay', zoneId: 'vice_bay_central' },
  { id: 'vb_coral_entry', label: 'Coral Galleria & Grand Hotel Walk', x: -38, z: 20, region: 'vice_bay', zoneId: 'vice_bay_central' },
  { id: 'vb_beach_gate', label: 'Vice Bay Beach & Marina Gate', x: 44, z: 0, region: 'vice_bay', zoneId: 'vice_bay_coast' },
  { id: 'vb_marina_pier', label: 'Vice Bay Marina Pier Boardwalk', x: 64, z: 0, region: 'vice_bay', zoneId: 'vice_bay_coast', walkingOnly: true },
  { id: 'vb_south_cross', label: 'Ocean Drive & South Harbour Blvd', x: 0, z: 40, region: 'vice_bay', zoneId: 'vice_bay_central' },
  { id: 'vb_bank_solstice', label: 'Central Bank & Solstice Restaurant Plaza', x: 0, z: 60, region: 'vice_bay', zoneId: 'vice_bay_coast' },
  { id: 'vb_fire_entry', label: 'Vice Bay Fire Station #1 Forecourt', x: -38, z: 61, region: 'vice_bay', zoneId: 'vice_bay_central' },
  { id: 'vb_harbour_south', label: 'Harbour Trade & Solstice Plaza', x: 0, z: 75, region: 'vice_bay', zoneId: 'vice_bay_coast' },
  { id: 'vb_parking_garage_entry', label: 'Vice Bay Underground Parking & Service Garage', x: 10, z: 85, region: 'vice_bay', zoneId: 'vice_bay_coast' },

  // Phase 11 Vice Bay South Civic, Harbour, Tech & Entertainment Grid
  { id: 'vb_civic_plaza_hub', label: 'City Hall & Civic Avenue Junction', x: 0, z: 104, region: 'vice_bay', zoneId: 'vice_bay_central' },
  { id: 'vb_city_hall_entry', label: 'Vice Bay City Hall East Steps', x: -12, z: 104, region: 'vice_bay', zoneId: 'vice_bay_central' },
  { id: 'vb_tech_hub_entry', label: 'Aether Tech Innovation Entrance', x: -37, z: 104, region: 'vice_bay', zoneId: 'vice_bay_central' },
  { id: 'vb_harbour_customs_entry', label: 'Harbour Logistics & Customs Terminal', x: 12, z: 106, region: 'vice_bay', zoneId: 'vice_bay_coast' },
  { id: 'vb_harbour_blvd_cross', label: 'Harbour Cross Boulevard & Ocean Drive', x: 0, z: 120, region: 'vice_bay', zoneId: 'vice_bay_coast' },
  { id: 'vb_harbour_quay_east', label: 'Harbour Waterfront & Freight Quay', x: 40, z: 120, region: 'vice_bay', zoneId: 'vice_bay_coast' },
  { id: 'vb_entertainment_cross', label: 'Starlight Theater & Bistro Plaza', x: 0, z: 136, region: 'vice_bay', zoneId: 'vice_bay_central' },
  { id: 'vb_starlight_entry', label: 'Starlight Theater Marquee Entrance', x: -12, z: 136, region: 'vice_bay', zoneId: 'vice_bay_central' },
  { id: 'vb_bistro_entry', label: 'Oceanfront Bistro & Bakery Patio', x: 12, z: 135, region: 'vice_bay', zoneId: 'vice_bay_coast' },
  { id: 'vb_boutique_entry', label: 'Ocean Drive Apparel & Tailor Plaza', x: -37, z: 136, region: 'vice_bay', zoneId: 'vice_bay_central' },
  { id: 'vb_south_marina_way', label: 'South Marina Boulevard & Ocean Drive', x: 0, z: 152, region: 'vice_bay', zoneId: 'vice_bay_coast' },
  { id: 'vb_west_south_harbour', label: 'Coastal Route 1 & Harbour Blvd', x: -60, z: 120, region: 'vice_bay', zoneId: 'sunridge_entertainment' },
  { id: 'vb_west_marina_way', label: 'Coastal Route 1 & South Marina Way', x: -60, z: 152, region: 'vice_bay', zoneId: 'sunridge_entertainment' },
  { id: 'vb_tech_district_west', label: 'Aether Tech Campus West Corridor', x: -120, z: -40, region: 'vice_bay', zoneId: 'vice_bay_central' },
  { id: 'vb_apartment_district_sw', label: 'Veridian Apartment Ring Avenue', x: -120, z: 80, region: 'vice_bay', zoneId: 'vice_bay_central' },

  // Local Sunridge & Lakewood Approaches
  { id: 'sr_residential_ave', label: 'Sunridge Maple Terrace Approach', x: -60, z: 18, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'sr_east_junction', label: 'Coastal Route 1 & South Junction', x: -60, z: 40, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'sr_amphitheatre', label: 'South Causeway West Ramp', x: -60, z: 75, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'lw_lakeside_bridge', label: 'Vice Bay South Shore Bridge', x: -38, z: 72, region: 'lakewood', zoneId: 'lakewood_region', isBridge: true },

  // === 500 km² ISLAND-WIDE HIGHWAY, BRIDGE & TUNNEL NETWORK ===
  { id: 'hwy_vb_west_gate', label: 'Emerald Ridge Expressway Gate', x: -1600, z: -1200, region: 'vice_bay', zoneId: 'vice_bay_central' },
  { id: 'hwy_ironridge', label: 'Ironridge Industrial Zone', x: -1100, z: -3300, region: 'metrovale', zoneId: 'metrovale_industrial' },
  { id: 'hwy_metrovale', label: 'Metrovale City Express Hub', x: -2400, z: -5400, region: 'metrovale', zoneId: 'metrovale_business' },
  { id: 'hwy_paradise', label: 'Paradise Beach Resort Highway', x: -1550, z: -7500, region: 'eastern_frontier', zoneId: 'eastern_frontier' },
  { id: 'hwy_evergreen', label: 'Evergreen Forest Timber Pass', x: -6400, z: -7200, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'hwy_frostpeak_tunnel', label: 'Frostpeak Alpine Tunnel Portal', x: -9100, z: -8300, region: 'northpoint', zoneId: 'northpoint_mountains', isTunnel: true },
  { id: 'hwy_frostpeak', label: 'Frostpeak Mountains Summit', x: -11400, z: -8900, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'hwy_zenith_bridge', label: 'Zenith Highland Valley Bridge', x: -7800, z: -5400, region: 'northpoint', zoneId: 'northpoint_mountains', isBridge: true },
  { id: 'hwy_zenith_lake', label: 'Zenith Lake South Overlook', x: -10400, z: -5350, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'hwy_riverview_bridge', label: 'Riverview Steel Arch Bridge', x: -15200, z: -7350, region: 'northpoint', zoneId: 'northpoint_forests', isBridge: true },
  { id: 'hwy_riverview', label: 'Riverview Town', x: -17200, z: -7050, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'hwy_airport', label: 'Urbanverse International Airport', x: -17400, z: -2400, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'hwy_westridge', label: 'Westridge Cliffs Coastal Overlook', x: -21400, z: -800, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'hwy_oceanview', label: 'Oceanview Bay Promenade', x: -19200, z: 5200, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'hwy_sunridge', label: 'Sunridge Hills Parkway', x: -13600, z: 5400, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'hwy_silver_sands', label: 'Silver Sands Beach Highway', x: -10200, z: 9600, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'hwy_dreamland', label: 'Dreamland Entertainment Hub', x: -6600, z: 4600, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'hwy_lakewood_bridge', label: 'Lakewood River Crossing Bridge', x: -4100, z: 4200, region: 'lakewood', zoneId: 'lakewood_region', isBridge: true },
  { id: 'hwy_greenfield', label: 'Greenfield Farms Rural Highway', x: -3600, z: 6600, region: 'lakewood', zoneId: 'lakewood_region' },
  { id: 'hwy_port_bridge', label: 'Port Royale Estuary West Abutment', x: -2250, z: 7035, region: 'lakewood', zoneId: 'lakewood_region', isBridge: true },
  { id: 'hwy_port_bridge_e', label: 'Port Royale Estuary East Abutment', x: -1350, z: 7195, region: 'lakewood', zoneId: 'lakewood_region', isBridge: true },
  { id: 'hwy_port_royale', label: 'Port Royale Harbor', x: -100, z: 7400, region: 'lakewood', zoneId: 'lakewood_region' },
  { id: 'hwy_eastern_frontier', label: 'Eastern Frontier Cape Highway', x: 420, z: 3600, region: 'eastern_frontier', zoneId: 'vice_bay_coast' },
  // === PHASE 30 BRIDGES, SWITCHBACKS & RIVER CROSSING NODES ===
  { id: 'hwy_airport_river_e', label: 'Metrovale–Airport Bridge East Approach', x: -3050, z: -1310, region: 'lakewood', zoneId: 'lakewood_region', isBridge: true },
  { id: 'hwy_airport_river_w', label: 'Metrovale–Airport Bridge West Approach', x: -3850, z: -1370, region: 'lakewood', zoneId: 'lakewood_region', isBridge: true },
  { id: 'hwy_dreamland_lake_n', label: 'Lakewood North Parkway Bridge Approach', x: -3500, z: 1000, region: 'lakewood', zoneId: 'lakewood_region', isBridge: true },
  { id: 'hwy_dreamland_lake_s', label: 'Lakewood South Parkway Bridge Approach', x: -5100, z: 2860, region: 'lakewood', zoneId: 'lakewood_region', isBridge: true },
  { id: 'hwy_turnpike_north', label: 'Central Highland North Bank Bend', x: -4200, z: -4050, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'hwy_westridge_river_e', label: 'Westridge–Mesa Bridge East Span', x: -28450, z: 1330, region: 'sunridge', zoneId: 'sunridge_residential', isBridge: true },
  { id: 'hwy_westridge_river_w', label: 'Westridge–Mesa Bridge West Span', x: -29600, z: 1675, region: 'sunridge', zoneId: 'sunridge_residential', isBridge: true },
  { id: 'hwy_fp_pass_hairpin_w', label: 'Frostpeak Summit West Hairpin Overlook', x: -13200, z: -8600, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'hwy_fp_pass_upper', label: 'Frostpeak Upper Alpine Switchback', x: -11950, z: -7900, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'hwy_fp_pass_lower_w', label: 'Frostpeak Lower Switchback Overlook', x: -13000, z: -7550, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'hwy_fp_pass_mid', label: 'Frostpeak Gorge North Abutment', x: -12200, z: -7000, region: 'northpoint', zoneId: 'northpoint_mountains', isBridge: true },
  { id: 'hwy_fp_gorge_bridge', label: 'Frostpeak Gorge South Abutment', x: -12200, z: -6600, region: 'northpoint', zoneId: 'northpoint_mountains', isBridge: true },
  { id: 'hwy_zenith_west_shore', label: 'Zenith Lake West Shoreline Terrace', x: -11700, z: -5450, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'hwy_fp_west_ridge', label: 'Frostpeak Western Alpine Bench', x: -14400, z: -10900, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'hwy_fp_alpine_saddle', label: 'Northpoint High Alpine Saddle', x: -17400, z: -13600, region: 'northpoint', zoneId: 'northpoint_mountains' },
  // === 2,050+ km² OUTER EXPANSION NETWORK (BRIDGES, MOUNTAIN PASSES, SANCTUARIES, RANCHES & AIRFIELD) ===
  { id: 'hwy_azure_cove', label: 'Azure Lagoon Cove Highway', x: -17500, z: -18500, region: 'eastern_frontier', zoneId: 'eastern_frontier' },
  { id: 'hwy_ef_hub', label: 'Northeast Coastal Corridor', x: -11500, z: -13500, region: 'eastern_frontier', zoneId: 'eastern_frontier' },
  { id: 'hwy_np_mountain_hub', label: 'Silverhorn High Alpine Pass', x: -20500, z: -16500, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'hwy_silverhorn', label: 'Silverhorn Alpine Massif Summit', x: -29500, z: -21000, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'hwy_silverhorn_tunnel', label: 'Silverhorn Glacier Rock Tunnel', x: -25200, z: -19000, region: 'northpoint', zoneId: 'northpoint_mountains', isTunnel: true },
  { id: 'hwy_redwood', label: 'Redwood Wildlife Sanctuary', x: -28500, z: -13500, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'hwy_clearwater_bridge', label: 'Clearwater Glacial River Bridge', x: -33800, z: -16100, region: 'northpoint', zoneId: 'northpoint_forests', isBridge: true },
  { id: 'hwy_clearwater_fjord', label: 'Clearwater Fjord Port', x: -36500, z: -15500, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'hwy_west_horizon', label: 'West Horizon Airfield', x: -44500, z: -3800, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'hwy_sr_hub', label: 'Sunridge Western Mesa Junction', x: -32000, z: 2400, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'hwy_canyon_mesa', label: 'Canyon Ridge Town', x: -39500, z: 6500, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'hwy_redwood_bridge', label: 'Redwood Continental River Bridge', x: -28800, z: 3600, region: 'lakewood', zoneId: 'lakewood_region', isBridge: true },
  { id: 'hwy_golden_plains', label: 'Golden Plains Ranches', x: -23500, z: 13500, region: 'lakewood', zoneId: 'lakewood_region' },
  { id: 'hwy_lw_hub', label: 'Lakewood Continental Valley Hub', x: -22500, z: 14500, region: 'lakewood', zoneId: 'lakewood_region' },
  { id: 'hwy_mistwood_bridge_w', label: 'Mistwood River Bridge West Span', x: -30650, z: 16170, region: 'lakewood', zoneId: 'lakewood_region', isBridge: true },
  { id: 'hwy_mistwood_bridge', label: 'Mistwood Delta Causeway Bridge', x: -29700, z: 15800, region: 'lakewood', zoneId: 'lakewood_region', isBridge: true },
  { id: 'hwy_mistwood', label: 'Mistwood Delta Reserve', x: -31500, z: 16500, region: 'lakewood', zoneId: 'lakewood_region' },

  // === PHASE 12: METROVALE CITY METROPOLITAN GRID (-2400, -5400) ===
  { id: 'mv_city_roundabout_north', label: 'Sovereign Central Roundabout North', x: -2400, z: -5416, region: 'metrovale', zoneId: 'metrovale_business' },
  { id: 'mv_city_roundabout_south', label: 'Sovereign Central Roundabout South', x: -2400, z: -5384, region: 'metrovale', zoneId: 'metrovale_business' },
  { id: 'mv_city_roundabout_west', label: 'Sovereign Central Roundabout West', x: -2416, z: -5400, region: 'metrovale', zoneId: 'metrovale_business' },
  { id: 'mv_city_roundabout_east', label: 'Sovereign Central Roundabout East', x: -2384, z: -5400, region: 'metrovale', zoneId: 'metrovale_business' },
  { id: 'mv_city_fin_west', label: 'Sovereign Financial Blvd & Innovation Pkwy', x: -2510, z: -5400, region: 'metrovale', zoneId: 'metrovale_business' },
  { id: 'mv_city_corp_east', label: 'Sovereign Financial Blvd & Transit Ave', x: -2290, z: -5400, region: 'metrovale', zoneId: 'metrovale_business' },
  { id: 'mv_city_park_north', label: 'Centennial Park Avenue & Central Meridian', x: -2400, z: -5500, region: 'metrovale', zoneId: 'metrovale_business' },
  { id: 'mv_city_std_res_nw', label: 'Centennial Park Ave & West Residential', x: -2510, z: -5500, region: 'metrovale', zoneId: 'metrovale_business' },
  { id: 'mv_city_lux_res_ne', label: 'Centennial Park Ave & Luxury Terraces', x: -2290, z: -5500, region: 'metrovale', zoneId: 'metrovale_business' },
  { id: 'mv_city_flyover_span', label: 'Metrovale Orbital Elevated Flyover', x: -2400, z: -5480, region: 'metrovale', zoneId: 'metrovale_business', isBridge: true },
  { id: 'mv_city_civic_south', label: 'Civic & Judiciary Way Junction', x: -2400, z: -5300, region: 'metrovale', zoneId: 'metrovale_business' },
  { id: 'mv_city_underpass_portal', label: 'Metrovale Civic Underpass Tunnel', x: -2400, z: -5320, region: 'metrovale', zoneId: 'metrovale_business', isTunnel: true },
  { id: 'mv_city_ind_sw', label: 'Civic Way & Industrial Logistics Corridor', x: -2510, z: -5300, region: 'metrovale', zoneId: 'metrovale_industrial' },
  { id: 'mv_city_marina_se', label: 'Civic Way & Waterfront Marina Ave', x: -2290, z: -5300, region: 'metrovale', zoneId: 'metrovale_business' },
  { id: 'mv_city_bank_entry', label: 'Metrovale Sovereign Reserve Bank Forecourt', x: -2440, z: -5412, region: 'metrovale', zoneId: 'metrovale_business' },
  { id: 'mv_city_aethelgard_entry', label: 'Aethelgard Northern Corporate Drop-Off', x: -2360, z: -5412, region: 'metrovale', zoneId: 'metrovale_business' },
  { id: 'mv_city_galleria_entry', label: 'Metrovale Grand Galleria Entrance', x: -2440, z: -5388, region: 'metrovale', zoneId: 'metrovale_business' },
  { id: 'mv_city_hotel_entry', label: 'Sovereign Executive Hotel Valet', x: -2286, z: -5360, region: 'metrovale', zoneId: 'metrovale_business' },
  { id: 'mv_city_transit_entry', label: 'Metrovale Intermodal Transit Plaza', x: -2286, z: -5440, region: 'metrovale', zoneId: 'metrovale_business' },
  { id: 'mv_city_tech_entry', label: 'Quantum Innovation Tech Campus Curb', x: -2514, z: -5400, region: 'metrovale', zoneId: 'metrovale_business' },
  { id: 'mv_city_poly_entry', label: 'Metrovale Polytechnic Campus Drive', x: -2514, z: -5446, region: 'metrovale', zoneId: 'metrovale_business' },
  { id: 'mv_city_court_entry', label: 'Metrovale High Court Steps', x: -2440, z: -5286, region: 'metrovale', zoneId: 'metrovale_business' },
  { id: 'mv_city_police_entry', label: 'MPD Central Precinct Forecourt', x: -2398, z: -5286, region: 'metrovale', zoneId: 'metrovale_business' },
  { id: 'mv_city_medical_entry', label: 'Metrovale Trauma Hospital Ambulance Bay', x: -2354, z: -5286, region: 'metrovale', zoneId: 'metrovale_business' },
  { id: 'mv_city_bistro_entry', label: 'Metrovale Marina Bistro & Garage Approach', x: -2256, z: -5286, region: 'metrovale', zoneId: 'metrovale_business' },

  // === PHASE 13: SUNRIDGE HILLS SUBURBAN & RESIDENTIAL ROAD NETWORK (-13600, 5400) ===
  { id: 'sr_amphitheatre_entry', label: 'Sunridge Hillside Amphitheatre Forecourt', x: -78, z: 59, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'sr_city_roundabout_north', label: 'Sunridge Community Roundabout North', x: -13600, z: 5384, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'sr_city_roundabout_south', label: 'Sunridge Community Roundabout South', x: -13600, z: 5416, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'sr_city_roundabout_west', label: 'Sunridge Community Roundabout West', x: -13616, z: 5400, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'sr_city_roundabout_east', label: 'Sunridge Community Roundabout East', x: -13584, z: 5400, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'sr_city_maple_west', label: 'Main Sunridge Blvd & Maple Family Ave', x: -13665, z: 5400, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'sr_city_oakwood_east', label: 'Main Sunridge Blvd & Oakwood Ave', x: -13510, z: 5400, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'sr_city_creek_bridge', label: 'Willow Creek Stone Arch Bridge', x: -13490, z: 5400, region: 'sunridge', zoneId: 'sunridge_residential', isBridge: true },
  { id: 'sr_city_ridge_north', label: 'Crestview Ridge Road & Central Parkway', x: -13600, z: 5280, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'sr_city_crestview_nw', label: 'Crestview Ridge Road & Maple Ave', x: -13665, z: 5280, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'sr_city_affordable_ne', label: 'Crestview Ridge Road & Oakwood Ave', x: -13510, z: 5280, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'sr_city_park_south', label: 'South Park Lane & Central Parkway', x: -13600, z: 5515, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'sr_city_gated_sw', label: 'South Park Lane & Gated Estate Drive', x: -13665, z: 5515, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'sr_city_countryside_se', label: 'South Park Lane & Willow Creek Lane', x: -13510, z: 5515, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'sr_city_crestview_entry', label: 'Crestview Panorama Glass Villa Driveway', x: -13739, z: 5255, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'sr_city_solaris_entry', label: 'Solaris Courtyard Villa Forecourt', x: -13588, z: 5248, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'sr_city_maple_house_entry', label: 'Maple Terrace Family Residence Driveway', x: -13744, z: 5340, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'sr_city_academy_entry', label: 'Sunridge Valley High School & College Drop-Off', x: -13712, z: 5386, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'sr_city_apartments_entry', label: 'Oakwood Terrace Apartments Curb', x: -13430, z: 5354, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'sr_city_mansion_entry', label: 'Oakridge Gated Manor Security Gate', x: -13738, z: 5466, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'sr_city_duplex_entry', label: 'Cedar Grove Duplex Driveway', x: -13445, z: 5212, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'sr_city_clinic_entry', label: 'Sunridge Community Hospital & Pharmacy Bay', x: -13485, z: 5266, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'sr_city_safety_entry', label: 'Sunridge Police, Fire & Council Forecourt', x: -13435, z: 5266, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'sr_city_creek_home_entry', label: 'Willow Creek Veranda House Lane', x: -13478, z: 5466, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'sr_city_farmhouse_entry', label: 'Sunridge Meadow Farmhouse Country Lane', x: -13630, z: 5535, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'sr_city_market_entry', label: 'Sunridge Village Supermarket Curb', x: -13634, z: 5386, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'sr_city_bistro_entry', label: 'Sunridge Hillside Bistro & Boutique Row', x: -13542, z: 5386, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'sr_city_fuel_entry', label: 'Sunridge Auto Repair & Fuel Forecourt', x: -13538, z: 5266, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'sr_city_community_entry', label: 'Sunridge Community Centre & Library Steps', x: -13632, z: 5420, region: 'sunridge', zoneId: 'sunridge_residential' },

  // === PHASE 14: IRONRIDGE INDUSTRIAL ZONE HEAVY FREIGHT ROAD NETWORK (-1100, -3300) ===
  { id: 'ir_jct_central_spine', label: 'Ironridge Central Intermodal Junction', x: -1100, z: -3300, region: 'metrovale', zoneId: 'metrovale_industrial' },
  { id: 'ir_jct_west_logistics', label: 'West Engineering & Central Logistics Blvd', x: -1210, z: -3300, region: 'metrovale', zoneId: 'metrovale_industrial' },
  { id: 'ir_jct_east_warehouse', label: 'East Warehouse & Central Logistics Blvd', x: -985, z: -3300, region: 'metrovale', zoneId: 'metrovale_industrial' },
  { id: 'ir_jct_north_foundry_w', label: 'North Foundry Corridor & West Haul Road', x: -1210, z: -3415, region: 'metrovale', zoneId: 'metrovale_industrial' },
  { id: 'ir_jct_north_steel_c', label: 'North Steelworks Corridor & Central Spine', x: -1100, z: -3415, region: 'metrovale', zoneId: 'metrovale_industrial' },
  { id: 'ir_jct_north_auto_e', label: 'North Auto Assembly Corridor & East Haul Road', x: -985, z: -3415, region: 'metrovale', zoneId: 'metrovale_industrial' },
  { id: 'ir_jct_south_rd_w', label: 'South R&D Avenue & West Haul Road', x: -1210, z: -3195, region: 'metrovale', zoneId: 'metrovale_industrial' },
  { id: 'ir_jct_south_admin_c', label: 'South Utilities Avenue & Central Admin Spine', x: -1100, z: -3195, region: 'metrovale', zoneId: 'metrovale_industrial' },
  { id: 'ir_jct_south_maint_e', label: 'South Maintenance Avenue & East Haul Road', x: -985, z: -3195, region: 'metrovale', zoneId: 'metrovale_industrial' },
  { id: 'ir_rail_crossing_north', label: 'Ironridge North Railway Level Crossing', x: -1084, z: -3415, region: 'metrovale', zoneId: 'metrovale_industrial' },
  { id: 'ir_rail_crossing_center', label: 'Ironridge Central Railway Level Crossing', x: -1084, z: -3300, region: 'metrovale', zoneId: 'metrovale_industrial' },
  { id: 'ir_rail_crossing_south', label: 'Ironridge South Railway Level Crossing', x: -1084, z: -3195, region: 'metrovale', zoneId: 'metrovale_industrial' },
  { id: 'ir_entry_titan_foundry', label: 'Titan Heavy Manufacturing Truck Gate', x: -1270, z: -3415, region: 'metrovale', zoneId: 'metrovale_industrial' },
  { id: 'ir_entry_light_mfg', label: 'Precision Light Manufacturing Loading Bay', x: -1156, z: -3415, region: 'metrovale', zoneId: 'metrovale_industrial' },
  { id: 'ir_entry_vulcan_steel', label: 'Vulcan Blast Furnace & Steelworks Gate', x: -1042, z: -3415, region: 'metrovale', zoneId: 'metrovale_industrial' },
  { id: 'ir_entry_apex_auto', label: 'Apex-Ironridge Automotive Assembly Bay', x: -930, z: -3415, region: 'metrovale', zoneId: 'metrovale_industrial' },
  { id: 'ir_entry_vanguard_eng', label: 'Vanguard Heavy Engineering Workshop Yard', x: -1269, z: -3300, region: 'metrovale', zoneId: 'metrovale_industrial' },
  { id: 'ir_entry_meridian_dist', label: 'Meridian Logistics Cross-Dock Bay', x: -1156, z: -3300, region: 'metrovale', zoneId: 'metrovale_industrial' },
  { id: 'ir_entry_rail_terminal', label: 'Ironridge Grand Freight Railway Platform', x: -1043, z: -3300, region: 'metrovale', zoneId: 'metrovale_industrial' },
  { id: 'ir_entry_atlas_warehouse', label: 'Atlas Central Industrial Warehouse Dock', x: -931, z: -3300, region: 'metrovale', zoneId: 'metrovale_industrial' },
  { id: 'ir_entry_research_lab', label: 'Northern Industrial Research Lab Drive', x: -1269, z: -3195, region: 'metrovale', zoneId: 'metrovale_industrial' },
  { id: 'ir_entry_admin_hq', label: 'Ironridge Industrial Admin & Operations HQ', x: -1157, z: -3195, region: 'metrovale', zoneId: 'metrovale_industrial' },
  { id: 'ir_entry_worker_canteen', label: 'Ironridge Worker Canteen & Medical Clinic', x: -1158, z: -3172, region: 'metrovale', zoneId: 'metrovale_industrial' },
  { id: 'ir_entry_weigh_station', label: 'Ironridge Central Security & Truck Weigh Station', x: -1132, z: -3091, region: 'metrovale', zoneId: 'metrovale_industrial' },
  { id: 'ir_entry_power_substation', label: 'Ironridge High-Voltage Grid Substation Gate', x: -1043, z: -3195, region: 'metrovale', zoneId: 'metrovale_industrial' },
  { id: 'ir_entry_water_treatment', label: 'Ironridge Industrial Water Treatment & Recycling', x: -1043, z: -3172, region: 'metrovale', zoneId: 'metrovale_industrial' },
  { id: 'ir_entry_maint_garage', label: 'Ironridge Heavy Fleet Maintenance Garage Bay', x: -931, z: -3195, region: 'metrovale', zoneId: 'metrovale_industrial' },
  { id: 'ir_entry_gantry_yard', label: 'Intermodal Gantry Crane Staging Lane', x: -1084, z: -3355, region: 'metrovale', zoneId: 'metrovale_industrial' },

  // === PHASE 15: PARADISE BEACH COASTAL RESORT & MARINA ROAD NETWORK (-1550, -7500) ===
  { id: 'pb_jct_central_blvd', label: 'Paradise Boulevard & Central Pier Ave', x: -1550, z: -7500, region: 'vice_bay', zoneId: 'eastern_frontier' },
  { id: 'pb_jct_west_villas', label: 'Lagoon Villas Way & Central Pier Ave', x: -1660, z: -7500, region: 'vice_bay', zoneId: 'eastern_frontier' },
  { id: 'pb_jct_east_boardwalk', label: 'Oceanfront Boardwalk & Central Pier', x: -1440, z: -7500, region: 'vice_bay', zoneId: 'eastern_frontier' },
  { id: 'pb_jct_north_sunset_w', label: 'Sunset Headland Drive & Lagoon Way', x: -1660, z: -7620, region: 'vice_bay', zoneId: 'eastern_frontier' },
  { id: 'pb_jct_north_resort_c', label: 'Sunset Headland Drive & Paradise Blvd', x: -1550, z: -7620, region: 'vice_bay', zoneId: 'eastern_frontier' },
  { id: 'pb_jct_north_hotel_e', label: 'Sunset Headland Drive & Ocean Boardwalk', x: -1440, z: -7620, region: 'vice_bay', zoneId: 'eastern_frontier' },
  { id: 'pb_jct_south_conserv_w', label: 'Coral Cove Blvd & Conservation Way', x: -1660, z: -7390, region: 'vice_bay', zoneId: 'eastern_frontier' },
  { id: 'pb_jct_south_camp_c', label: 'Coral Cove Blvd & Paradise Blvd', x: -1550, z: -7390, region: 'vice_bay', zoneId: 'eastern_frontier' },
  { id: 'pb_jct_south_marina_e', label: 'Coral Cove Blvd & Marina Boardwalk', x: -1440, z: -7390, region: 'vice_bay', zoneId: 'eastern_frontier' },
  { id: 'pb_jct_dunes_sw', label: 'South Dunes Road & Conservation Way', x: -1660, z: -7305, region: 'vice_bay', zoneId: 'eastern_frontier' },
  { id: 'pb_jct_dunes_sc', label: 'South Dunes Road & Paradise Blvd', x: -1550, z: -7305, region: 'vice_bay', zoneId: 'eastern_frontier' },
  { id: 'pb_jct_dunes_se', label: 'South Dunes Road & Marina Pier South', x: -1440, z: -7305, region: 'vice_bay', zoneId: 'eastern_frontier' },
  { id: 'pb_entry_sunset_pavilion', label: 'Horizon Point Sunset Pavilion Turnout', x: -1731, z: -7620, region: 'vice_bay', zoneId: 'eastern_frontier' },
  { id: 'pb_entry_aurelia_resort', label: 'Aurelia Grand Resort Porte-Cochere', x: -1605, z: -7620, region: 'vice_bay', zoneId: 'eastern_frontier' },
  { id: 'pb_entry_coral_hotel', label: 'Coral Crest Boutique Hotel Forecourt', x: -1515, z: -7620, region: 'vice_bay', zoneId: 'eastern_frontier' },
  { id: 'pb_entry_palm_resort', label: 'Palm Horizon Family Resort Drive', x: -1472, z: -7620, region: 'vice_bay', zoneId: 'eastern_frontier' },
  { id: 'pb_entry_lifeguard_hq', label: 'Main Beach Lifeguard HQ Boardwalk', x: -1440, z: -7674, region: 'vice_bay', zoneId: 'eastern_frontier' },
  { id: 'pb_entry_seabreeze_villa', label: 'SeaBreeze Private Villa Lane', x: -1732, z: -7500, region: 'vice_bay', zoneId: 'eastern_frontier' },
  { id: 'pb_entry_suncoast_galleria', label: 'Suncoast Beach Galleria Promenade', x: -1605, z: -7500, region: 'vice_bay', zoneId: 'eastern_frontier' },
  { id: 'pb_entry_blue_marlin', label: 'Blue Marlin Seafood Terrace Curb', x: -1498, z: -7500, region: 'vice_bay', zoneId: 'eastern_frontier' },
  { id: 'pb_entry_reef_rider', label: 'Reef Rider Water Sports Boardwalk', x: -1440, z: -7552, region: 'vice_bay', zoneId: 'eastern_frontier' },
  { id: 'pb_entry_resort_market', label: 'Paradise Supermarket & Travel Plaza', x: -1605, z: -7492, region: 'vice_bay', zoneId: 'eastern_frontier' },
  { id: 'pb_entry_solis_cafe', label: 'Solis Beach Cafe & Bakery Terrace', x: -1498, z: -7492, region: 'vice_bay', zoneId: 'eastern_frontier' },
  { id: 'pb_entry_marina_yacht_club', label: 'Paradise Bay Yacht Club Marina Quay', x: -1440, z: -7451, region: 'vice_bay', zoneId: 'eastern_frontier' },
  { id: 'pb_entry_marine_conservation', label: 'Marine Ecology & Conservation Trailhead', x: -1728, z: -7390, region: 'vice_bay', zoneId: 'eastern_frontier' },
  { id: 'pb_entry_starlight_camp', label: 'Starlight Dunes Campground Entrance', x: -1609, z: -7390, region: 'vice_bay', zoneId: 'eastern_frontier' },
  { id: 'pb_entry_mirage_club', label: 'Mirage Beach Club & Event Drop-Off', x: -1498, z: -7390, region: 'vice_bay', zoneId: 'eastern_frontier' },
  { id: 'pb_entry_marina_fuel', label: 'Marina Boat Service & Fuel Pier Access', x: -1440, z: -7356, region: 'vice_bay', zoneId: 'eastern_frontier' },

  // === PHASE 16: EVERGREEN FOREST ROAD & TRAIL NETWORK (-6400, -7200) ===
  { id: 'ef_jct_central_meadow', label: 'Evergreen Forestry Spine & Central Meadow Rd', x: -6400, z: -7200, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ef_jct_west_ranger', label: 'Ranger Protection Rd & Central Meadow Rd', x: -6510, z: -7200, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ef_jct_east_lake', label: 'Woodland Lake Rd & Central Meadow Rd', x: -6290, z: -7200, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ef_jct_north_lookout_w', label: 'Northern Timberline Rd & Ranger Rd', x: -6510, z: -7320, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ef_jct_north_grove_c', label: 'Northern Timberline Rd & Forestry Spine', x: -6400, z: -7320, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ef_jct_north_pine_e', label: 'Northern Timberline Rd & Woodland Lake Rd', x: -6290, z: -7320, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ef_jct_south_research_w', label: 'Campground & Research Rd & Ranger Rd', x: -6510, z: -7090, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ef_jct_south_camp_c', label: 'Campground & Research Rd & Forestry Spine', x: -6400, z: -7090, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ef_jct_south_wetland_e', label: 'Campground & Research Rd & Wetland Rd', x: -6290, z: -7090, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ef_jct_outer_sw', label: 'Southern Sanctuary Loop & Ranger Rd', x: -6510, z: -7005, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ef_jct_outer_sc', label: 'Southern Sanctuary Loop & Forestry Spine', x: -6400, z: -7005, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ef_jct_outer_se', label: 'Southern Sanctuary Loop & Wetland Rd', x: -6290, z: -7005, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ef_entry_fire_monitoring', label: 'Fire Monitoring Station & Lookout Turnout', x: -6588, z: -7320, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ef_entry_ancient_grove', label: 'Ancient Grove Eco-Sanctuary Trailhead', x: -6459, z: -7320, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ef_entry_pine_lodge', label: 'Pine Ridge Timber Forest Lodge Drive', x: -6372, z: -7320, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ef_entry_maintenance_depot', label: 'Evergreen Forestry Maintenance Depot Gate', x: -6317, z: -7320, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ef_entry_botanical_conservatory', label: 'Mixed Woodland Botanical Conservatory Turnout', x: -6245, z: -7320, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ef_entry_ranger_hq', label: 'Evergreen Forest Ranger HQ Courtyard', x: -6577, z: -7200, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ef_entry_admin_office', label: 'Forest Administration & Permit Office', x: -6576, z: -7192, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ef_entry_visitor_center', label: 'Evergreen Forest Visitor Center Forecourt', x: -6458, z: -7200, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ef_entry_trail_info', label: 'Meadow Trail Info & Cycling Hub', x: -6457, z: -7192, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ef_entry_emergency_shelter', label: 'River Valley Emergency Shelter Turnout', x: -6372, z: -7200, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ef_entry_lakeside_boathouse', label: 'Woodland Lake Boathouse & Fishing Pier', x: -6317, z: -7200, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ef_entry_research_lab', label: 'Forest Ecology Research Laboratory Entry', x: -6578, z: -7090, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ef_entry_education_center', label: 'Environmental Education & Tree Nursery', x: -6577, z: -7005, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ef_entry_campground_lodge', label: 'Timberline Campground Lodge Check-In', x: -6459, z: -7090, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ef_entry_wildlife_cabin', label: 'Wildlife Conservation Observation Cabin', x: -6372, z: -7090, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ef_entry_wetland_boardwalk', label: 'Wetland Marsh Birdwatching Boardwalk', x: -6245, z: -7090, region: 'northpoint', zoneId: 'northpoint_forests' },

  // === PHASE 17: FROSTPEAK MOUNTAINS ALPINE PASS, VILLAGE & SUMMIT NETWORK (-11400, -8900) ===
  { id: 'fp_jct_central_village', label: 'Frostpeak Alpine Spine & Mountain Village Rd', x: -11400, z: -8900, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'fp_jct_west_rescue', label: 'Rocky Cliff Rescue Rd & Mountain Village Rd', x: -11510, z: -8900, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'fp_jct_east_lake', label: 'Glacial Lake Scenic Rd & Mountain Village Rd', x: -11290, z: -8900, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'fp_jct_north_summit_w', label: 'Frostpeak Summit Ridgeway & Rescue Rd', x: -11510, z: -9020, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'fp_jct_north_resort_c', label: 'Frostpeak Summit Ridgeway & Alpine Spine', x: -11400, z: -9020, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'fp_jct_north_glacier_e', label: 'Frostpeak Summit Ridgeway & Glacier Rd', x: -11290, z: -9020, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'fp_jct_south_pass_w', label: 'Mountain Pass Tunnel Hwy & Rescue Rd', x: -11510, z: -8790, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'fp_jct_south_cablecar_c', label: 'Mountain Pass Tunnel Hwy & Alpine Spine', x: -11400, z: -8790, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'fp_jct_south_meadow_e', label: 'Mountain Pass Tunnel Hwy & Highland Meadow Rd', x: -11290, z: -8790, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'fp_jct_outer_sw', label: 'Southern Heritage Pass & Rescue Rd', x: -11510, z: -8705, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'fp_jct_outer_sc', label: 'Southern Heritage Pass & Alpine Spine', x: -11400, z: -8705, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'fp_jct_outer_se', label: 'Southern Heritage Pass & Highland Meadow Rd', x: -11290, z: -8705, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'fp_entry_summit_observatory', label: 'Frostpeak Summit Observatory Forecourt', x: -11588, z: -9020, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'fp_entry_upper_cablecar', label: 'Upper Summit Cable-Car Chalet Plaza', x: -11459, z: -9020, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'fp_entry_alpine_resort', label: 'Snowfield Alpine Grand Resort & Spa Drive', x: -11372, z: -9020, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'fp_entry_glaciology_institute', label: 'Frostpeak Glaciology Research Institute Gate', x: -11317, z: -9020, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'fp_entry_ice_core_station', label: 'Frostpeak Ice Core Monitoring Station', x: -11245, z: -9020, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'fp_entry_ranger_rescue_hq', label: 'Alpine Mountain Rescue & Ranger HQ', x: -11577, z: -8900, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'fp_entry_mountain_clinic', label: 'Frostpeak High-Altitude Medical Clinic', x: -11576, z: -8892, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'fp_entry_village_hall', label: 'Frostpeak Mountain Village Hall & Inn', x: -11458, z: -8900, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'fp_entry_alpine_tavern', label: 'Hearthstone Alpine Stone Tavern & Bakery', x: -11457, z: -8892, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'fp_entry_refuge_shelter', label: 'Mountain Valley Emergency Alpine Refuge', x: -11372, z: -8900, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'fp_entry_glacial_boathouse', label: 'Glacial Alpine Lake Boathouse & Ice Pier', x: -11317, z: -8900, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'fp_entry_pass_depot', label: 'Mountain Pass Snowplow & Tunnel Depot', x: -11578, z: -8790, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'fp_entry_heritage_center', label: 'Frostpeak Visitor & Alpine Heritage Center', x: -11577, z: -8705, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'fp_entry_lower_cablecar', label: 'Lower Frostpeak Cable-Car & Ski Base Station', x: -11459, z: -8790, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'fp_entry_mountain_outfitters', label: 'Pine Ridge Mountain Outfitters & Climbing Guild', x: -11372, z: -8790, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'fp_entry_highland_meadow', label: 'Highland Meadow Goat Overlook & Pasture Trail', x: -11245, z: -8790, region: 'northpoint', zoneId: 'northpoint_mountains' },

  // === PHASE 18: ZENITH LAKE LAKESIDE MARINA, DAM & VILLAGE ROAD NETWORK (-10400, -5350) ===
  { id: 'zl_jct_north_dam_w', label: 'Lakeside North Drive & Hydro Dam Ave', x: -10510, z: -5430, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'zl_jct_north_marina_c', label: 'Lakeside North Drive & Central Marina Spine', x: -10400, z: -5430, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'zl_jct_north_sanctuary_e', label: 'Lakeside North Drive & Rowing Bay Ave', x: -10290, z: -5430, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'zl_jct_mid_campus_w', label: 'Watershed Campus Rd & Hydro Dam Ave', x: -10510, z: -5355, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'zl_jct_central_village', label: 'Zenith Lakeside Village Central Square', x: -10400, z: -5355, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'zl_jct_mid_rowing_e', label: 'Regatta Rowing Bay & Grand Hotel Ave', x: -10290, z: -5355, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'zl_jct_south_rail_w', label: 'South Causeway Blvd & Hydro Dam Ave', x: -10510, z: -5280, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'zl_jct_south_market_c', label: 'South Causeway Blvd & Central Marina Spine', x: -10400, z: -5280, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'zl_jct_south_villas_e', label: 'South Causeway Blvd & Rowing Bay Ave', x: -10290, z: -5280, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'zl_jct_outer_sw', label: 'South Rail Depot Gate & Dam Ave', x: -10510, z: -5194, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'zl_jct_outer_sc', label: 'Artisan Market & Amphitheater Spine', x: -10400, z: -5194, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'zl_jct_outer_se', label: 'Pine Bluffs Campground & Villas Ave', x: -10290, z: -5194, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'zl_entry_hydro_dam', label: 'Zenith Hydroelectric Powerhouse Forecourt', x: -10574, z: -5487, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'zl_entry_grand_marina', label: 'Zenith Grand Marina & Boat Charter Club', x: -10466, z: -5488, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'zl_entry_ferry_terminal', label: 'Zenith Lake Scenic Ferry Terminal Plaza', x: -10430, z: -5489, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'zl_entry_eco_pavilion', label: 'Mirror Lake Eco-Pavilion Promenade', x: -10346, z: -5487, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'zl_entry_hydrology_lab', label: 'Zenith Freshwater Hydrology & Limnology Lab', x: -10234, z: -5488, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'zl_entry_water_institute', label: 'Highland Water Quality & Watershed Center', x: -10574, z: -5366, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'zl_entry_lakeside_clinic', label: 'Zenith Lake Waterfront Medical & Rescue Clinic', x: -10574, z: -5317, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'zl_entry_civic_hall', label: 'Zenith Lake Civic Post & Town Hall', x: -10455, z: -5363, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'zl_entry_bistro_bakery', label: 'Harborview Lakefront Bistro & Roastery', x: -10455, z: -5313, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'zl_entry_grand_hotel', label: 'Zenith Lake Grand Waterfront Resort & Spa', x: -10346, z: -5343, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'zl_entry_rowing_club', label: 'Zenith Lakeside Rowing & Kayak Boathouse', x: -10238, z: -5345, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'zl_entry_rail_station', label: 'Zenith South Express Rail & Transit Depot', x: -10574, z: -5193, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'zl_entry_artisan_market', label: 'Zenith Lake Artisan Market & Outfitter Hall', x: -10455, z: -5193, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'zl_entry_mirror_villa', label: 'Mirror Lake Architectural Glass Pavilion Villa', x: -10346, z: -5194, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'zl_entry_campground_lodge', label: 'Pine Bluffs Lakeside Campground & Ranger Lodge', x: -10234, z: -5194, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'zl_promenade_east', label: 'North Shoreline Cycling & Ferry Boardwalk', x: -10346, z: -5533, region: 'northpoint', zoneId: 'northpoint_mountains', walkingOnly: true },

  // === PHASE 19: RIVERVIEW TOWN BRIDGES, HISTORIC CENTRE & CAMPUS NETWORK (-17200, -7050) ===
  { id: 'rv_jct_north_res_w', label: 'North Bank Avenue & West Arch Bridge Approach', x: -17310, z: -7205, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'rv_jct_north_tourism_c', label: 'North Bank Avenue & Central Riverview Bridge', x: -17200, z: -7205, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'rv_jct_north_park_e', label: 'North Bank Avenue & East College Bridge Approach', x: -17090, z: -7205, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'rv_bridge_west_span', label: 'West Riverside Stone Arch Bridge', x: -17310, z: -7136, region: 'northpoint', zoneId: 'northpoint_forests', isBridge: true },
  { id: 'rv_bridge_center_span', label: 'Riverview Central Grand Steel Arch Bridge', x: -17200, z: -7136, region: 'northpoint', zoneId: 'northpoint_forests', isBridge: true },
  { id: 'rv_bridge_east_span', label: 'East College & Botanical Truss Bridge', x: -17090, z: -7136, region: 'northpoint', zoneId: 'northpoint_forests', isBridge: true },
  { id: 'rv_jct_mid_town_w', label: 'High Street & West Bridge Avenue', x: -17310, z: -7055, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'rv_jct_central_square', label: 'Riverview Bridgeside Central Plaza', x: -17200, z: -7055, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'rv_jct_mid_college_e', label: 'High Street & East College Avenue', x: -17090, z: -7055, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'rv_jct_south_civic_w', label: 'Civic & Hospital Blvd & West Bridge Ave', x: -17310, z: -6980, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'rv_jct_south_hosp_c', label: 'Civic & Hospital Blvd & Central Bridge Ave', x: -17200, z: -6980, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'rv_jct_south_ind_e', label: 'Civic & Hospital Blvd & East College Ave', x: -17090, z: -6980, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'rv_entry_apartments_n', label: 'Cedar Bank Residential Apartments', x: -17370, z: -7234, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'rv_entry_grand_hotel', label: 'Riverview Riverside Hotel & Guesthouse', x: -17255, z: -7233, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'rv_entry_tourism_center', label: 'Riverview Tourism & Boat Tour Pavilion', x: -17255, z: -7186, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'rv_entry_park_pavilion', label: 'Riverbend Botanical Park Pavilion', x: -17145, z: -7235, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'rv_entry_town_hall', label: 'Riverview Town Hall & Clock Spire', x: -17370, z: -7077, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'rv_entry_general_store', label: 'Old Town General Store & Bookshop', x: -17370, z: -7029, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'rv_entry_bridgeside_arcade', label: 'Bridgeside Commercial Arcade & Market', x: -17255, z: -7078, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'rv_entry_riverside_bistro', label: 'Willow Bend Riverside Restaurant & Terrace', x: -17145, z: -7078, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'rv_entry_roastery_cafe', label: 'Old Mill Coffee Roastery & Bakery', x: -17145, z: -7029, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'rv_entry_college', label: 'Riverview Liberal Arts College & Library', x: -17030, z: -7077, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'rv_entry_public_school', label: 'Riverview Primary & High School', x: -17030, z: -7029, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'rv_entry_police_fire', label: 'Riverview Public Safety & Civic Depot', x: -17370, z: -6937, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'rv_entry_general_hospital', label: 'Riverview Regional General Hospital & Clinic', x: -17255, z: -6938, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'rv_entry_logistics_warehouse', label: 'Riverview Timber & Storage Warehouse', x: -17030, z: -6940, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'rv_entry_craft_workshop', label: 'Riverview Boatworks & Auto Workshop', x: -17030, z: -6881, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'rv_footbridge_willow', label: 'Willow Sandbar Pedestrian Footbridge', x: -17145, z: -7136, region: 'northpoint', zoneId: 'northpoint_forests', isBridge: true, walkingOnly: true },

  // === PHASE 20: URBANVERSE INTERNATIONAL AIRPORT LANDSIDE & SERVICE NETWORK (-17400, -2400) ===
  { id: 'ap_jct_west_departures', label: 'Departures Loop West & ATC Access Ave', x: -17620, z: -2332, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ap_jct_central_terminals', label: 'Departures Loop Central & Terminal Spine', x: -17400, z: -2332, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ap_jct_east_cargo', label: 'Departures Loop East & Cargo/Fuel Ave', x: -17180, z: -2332, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ap_jct_west_south_access', label: 'South Airport Expressway & Parking Ave', x: -17620, z: -2220, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ap_jct_central_south_access', label: 'South Airport Expressway & Transit Spine', x: -17400, z: -2220, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ap_jct_east_south_access', label: 'South Airport Expressway & Hangars Ave', x: -17180, z: -2220, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ap_curb_intl_terminal', label: 'International Terminal Departures Curb', x: -17510, z: -2332, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ap_curb_domestic_terminal', label: 'Domestic Terminal & Horizon FBO Curb', x: -17290, z: -2332, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ap_curb_transit_plaza', label: 'Airport Express Rail, Bus & Taxi Plaza', x: -17510, z: -2220, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ap_curb_hotel_admin', label: 'Skyway Crew Hotel & Aviation HQ Curb', x: -17290, z: -2220, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ap_perimeter_west', label: 'West Airport Security & ATC Perimeter Rd', x: -17730, z: -2332, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ap_perimeter_east', label: 'East Cargo & Jet-A Fuel Service Rd', x: -17060, z: -2332, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ap_entry_intl_terminal', label: 'International Passenger Terminal Entrance', x: -17510, z: -2393, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ap_entry_duty_free', label: 'International Duty-Free & Bistro Gallery', x: -17510, z: -2353, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ap_entry_domestic_terminal', label: 'Domestic Passenger Terminal Entrance', x: -17290, z: -2395, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ap_entry_vip_fbo', label: 'Horizon Executive Aviation & Private Jet FBO', x: -17290, z: -2354, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ap_entry_atc_tower', label: 'Air Traffic Control (ATC) Tower & Operations', x: -17700, z: -2421, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ap_entry_arff_fire', label: 'Airport Fire & Emergency Rescue (ARFF)', x: -17764, z: -2422, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ap_entry_cargo_terminal', label: 'UrbanVerse Air Cargo & Freight Terminal', x: -17092, z: -2461, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ap_entry_hangar_maint', label: 'Wide-Body Aircraft Maintenance Hangar 1', x: -17014, z: -2458, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ap_entry_fuel_gse', label: 'Aviation Fuel & Ground Support Depot', x: -17092, z: -2385, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ap_entry_baggage_center', label: 'Automated Baggage Sorting Center', x: -17014, z: -2385, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ap_entry_parking_garage', label: 'Multi-Level Airport Parking & Car Rental', x: -17716, z: -2294, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ap_entry_medical_customs', label: 'Airport Medical Clinic & Quarantine Center', x: -17786, z: -2288, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ap_entry_transit_center', label: 'Airport Express Rail & Bus Transit Hall', x: -17510, z: -2292, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ap_entry_crew_hotel', label: 'Skyway Airport Executive Hotel & Lounge', x: -17324, z: -2292, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ap_entry_admin_hq', label: 'UrbanVerse Aviation Authority HQ', x: -17240, z: -2290, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'ap_airside_observation', label: 'Terminal Airside Runway 09L/27R Viewing Deck', x: -17400, z: -2450, region: 'northpoint', zoneId: 'northpoint_forests', walkingOnly: true },

  // === PHASE 21: WESTRIDGE CLIFFS COASTAL PROMENADE, LIGHTHOUSE & SCENIC ROAD NETWORK (-21400, -800) ===
  { id: 'wc_n01', label: 'Lighthouse North Drive & Cliff Rim Promenade', x: -21510, z: -880, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'wc_n02', label: 'Lighthouse North Drive & Central Headland Spine', x: -21400, z: -880, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'wc_n03', label: 'Lighthouse North Drive & Meadow Trailhead Ave', x: -21290, z: -880, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'wc_n04', label: 'Westridge Central Plaza & Cliff Rim Promenade', x: -21510, z: -805, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'wc_n05', label: 'Westridge Cliffside Village Central Square', x: -21400, z: -805, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'wc_n06', label: 'Westridge Central Plaza & Trailhead Ave', x: -21290, z: -805, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'wc_n07', label: 'South Escarpment Way & Cliff Rim Promenade', x: -21510, z: -730, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'wc_n08', label: 'South Escarpment Way & Central Headland Spine', x: -21400, z: -730, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'wc_n09', label: 'South Escarpment Way & Villas Terrace Ave', x: -21290, z: -730, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'wc_n10', label: 'North Headland Turnout & Lighthouse Gate', x: -21510, z: -960, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'wc_n11', label: 'South Coast Watch Gate & Highway Junction', x: -21400, z: -640, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'wc_n12', label: 'East Highway Approach & Trailhead Gate', x: -21200, z: -805, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'wc_n13', label: 'Westridge Point Historic Lighthouse Entrance', x: -21562, z: -938, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'wc_n14', label: 'Keeper’s Heritage Cottage & Maritime Museum', x: -21562, z: -918, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'wc_n15', label: 'Westridge Coastal Visitor & Geology Center', x: -21455, z: -918, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'wc_n16', label: 'Pacific Horizon Cliffside Hotel & Spa', x: -21345, z: -918, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'wc_n17', label: 'Cliffside Botanical & Bird Sanctuary Pavilion', x: -21230, z: -918, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'wc_n18', label: 'Pacific Skywalk Glass Observation Rotunda', x: -21562, z: -790, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'wc_n19', label: 'Cliffhanger Oceanfront Seafood Bistro', x: -21455, z: -820, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'wc_n20', label: 'Sea-Spray Espresso & Cliff Bakery', x: -21455, z: -770, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'wc_n21', label: 'Pacific Headland Souvenir & Maritime Gallery', x: -21345, z: -820, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'wc_n22', label: 'Westridge Cliffside Guesthouse & Cottages', x: -21345, z: -770, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'wc_n23', label: 'Westridge Trailhead & Climbing Outfitter', x: -21230, z: -770, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'wc_n24', label: 'Coast Guard Cliff-Rescue & Weather Station', x: -21562, z: -694, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'wc_n25', label: 'Westridge Coastal Medical & Rescue Clinic', x: -21455, z: -694, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'wc_n26', label: 'Solstice Cliff-Edge Architectural Glass Villa', x: -21345, z: -694, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'wc_n27', label: 'Cypress Bluff Campground & Ranger Cabin', x: -21230, z: -694, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'wc_n28', label: 'Smuggler’s Sea Cave & Tidal Cove Stairhead', x: -21584, z: -700, region: 'sunridge', zoneId: 'sunridge_residential', walkingOnly: true },

  // === PHASE 22: OCEANVIEW BAY PROMENADE, MARINA & BAYFRONT ROAD NETWORK (-19200, 5200) ===
  { id: 'ob_n01', label: 'North Marina Blvd & Bayfront Promenade', x: -19310, z: 5120, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'ob_n02', label: 'North Marina Blvd & Central Bayfront Spine', x: -19200, z: 5120, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'ob_n03', label: 'North Marina Blvd & Hillside Terrace Ave', x: -19090, z: 5120, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'ob_n04', label: 'Oceanview Central Square & Bayfront Promenade', x: -19310, z: 5195, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'ob_n05', label: 'Oceanview Bay Central Waterfront Plaza', x: -19200, z: 5195, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'ob_n06', label: 'Oceanview Central Square & Hillside Terrace Ave', x: -19090, z: 5195, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'ob_n07', label: 'South Bay Blvd & Bayfront Promenade', x: -19310, z: 5270, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'ob_n08', label: 'South Bay Blvd & Central Bayfront Spine', x: -19200, z: 5270, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'ob_n09', label: 'South Bay Blvd & Hillside Terrace Ave', x: -19090, z: 5270, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'ob_n10', label: 'North Yacht Basin Quay & Slipway Gate', x: -19310, z: 5040, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'ob_n11', label: 'South Coast Guard & Marine Science Gate', x: -19200, z: 5360, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'ob_n12', label: 'East Escarpment Highway Connector', x: -19000, z: 5195, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'ob_n13', label: 'Oceanview Grand Yacht Club & Marina HQ', x: -19370, z: 5082, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'ob_n14', label: 'Oceanview Marine Chandlery & Boat Charter', x: -19255, z: 5082, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'ob_n15', label: 'Azure Bay Grand Waterfront Resort & Spa', x: -19145, z: 5066, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'ob_n16', label: 'Oceanview Terrace Luxury Apartments', x: -19030, z: 5066, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'ob_n17', label: 'Oceanview Boardwalk Pavilion & Water Taxi Pier', x: -19370, z: 5195, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'ob_n18', label: 'Pelican Pier Oyster House & Seafood Grill', x: -19255, z: 5180, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'ob_n19', label: 'Coral Breeze Waterfront Café & Gelateria', x: -19255, z: 5202, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'ob_n20', label: 'Oceanview Bayfront Galleria & Boutique', x: -19145, z: 5180, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'ob_n21', label: 'Oceanview Civic Post & Visitor Information Hall', x: -19145, z: 5230, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'ob_n22', label: 'Palm Crest Bayview Courtyard Villa', x: -19030, z: 5180, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'ob_n23', label: 'Oceanview Coastal Park & Botanical Conservatory', x: -19030, z: 5230, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'ob_n24', label: 'Oceanview Coast Guard & Harbour Patrol Station', x: -19370, z: 5306, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'ob_n25', label: 'Oceanview Bay Medical & Marine Rescue Clinic', x: -19255, z: 5306, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'ob_n26', label: 'Pacific Marine Biology & Coral Research Institute', x: -19145, z: 5366, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'ob_n27', label: 'Cove Horizon Glass Architectural Villa', x: -19030, z: 5366, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'ob_n28', label: 'Teak Bayfront Boardwalk & Marina Pier 1', x: -19388, z: 5044, region: 'sunridge', zoneId: 'sunridge_residential', walkingOnly: true },

  // === PHASE 23: SILVER SANDS BEACH RESORT BOULEVARD, BOARDWALK & PIER NETWORK (-10200, 9600) ===
  { id: 'ss_n01', label: 'Resort North Blvd & West Dunes Avenue', x: -10310, z: 9520, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'ss_n02', label: 'Resort North Blvd & Central Pier Spine', x: -10200, z: 9520, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'ss_n03', label: 'Resort North Blvd & East Coves Avenue', x: -10090, z: 9520, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'ss_n04', label: 'Boardwalk Central Ave & West Dunes Avenue', x: -10310, z: 9595, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'ss_n05', label: 'Silver Sands Central Boardwalk & Dining Plaza', x: -10200, z: 9595, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'ss_n06', label: 'Boardwalk Central Ave & East Coves Avenue', x: -10090, z: 9595, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'ss_n07', label: 'Beachfront Promenade Dr & West Dunes Avenue', x: -10310, z: 9670, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'ss_n08', label: 'Beachfront Promenade Dr & Ocean Pier Plaza', x: -10200, z: 9670, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'ss_n09', label: 'Beachfront Promenade Dr & East Coves Avenue', x: -10090, z: 9670, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'ss_n10', label: 'North Highway Gateway & Grand Resort Drive', x: -10200, z: 9430, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'ss_n11', label: 'West Dune Eco-Park & Parking Turnout', x: -10390, z: 9595, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'ss_n12', label: 'East Coves & Greenfield Highway Connector', x: -10010, z: 9520, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'ss_n13', label: 'Silver Sands Eco-Dune Visitor & Conservation Center', x: -10370, z: 9482, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'ss_n14', label: 'Silver Sands Grand Oceanfront Resort & Spa', x: -10255, z: 9482, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'ss_n15', label: 'Azure Palm Boutique Beach Hotel', x: -10145, z: 9482, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'ss_n16', label: 'Solis Oceanview Beachfront Villa', x: -10030, z: 9482, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'ss_n17', label: 'Silver Sands Beach Transit & Visitor Information Hub', x: -10370, z: 9595, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'ss_n18', label: 'Tidal Wave Beachfront Seafood Grill', x: -10255, z: 9580, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'ss_n19', label: 'Sunburst Boardwalk Juice Bar & Gelateria', x: -10255, z: 9630, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'ss_n20', label: 'Silver Sands Surf & Swimwear Boutique', x: -10145, z: 9580, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'ss_n21', label: 'Solis Oceanfront Beach Club & Cabana Lounge', x: -10145, z: 9630, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'ss_n22', label: 'Coral Cove Seaside Cottages & Guesthouse', x: -10030, z: 9580, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'ss_n23', label: 'Palm Breeze Coastal Park & Fitness Pavilion', x: -10030, z: 9630, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'ss_n24', label: 'Silver Sands Lifeguard HQ & First-Aid Clinic', x: -10370, z: 9706, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'ss_n25', label: 'Silver Sands Ocean Pier Gateway & Arcade Hall', x: -10255, z: 9706, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'ss_n26', label: 'Silver Sands Pier Water-Sports & Kayak Pavilion', x: -10145, z: 9706, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'ss_n27', label: 'East Cove Marine Sanctuary & Tide-Pool Lab', x: -10030, z: 9706, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'ss_n28', label: 'Silver Sands Ocean Pier Overwater Rotunda Tip', x: -10200, z: 9818, region: 'sunridge', zoneId: 'sunridge_entertainment', walkingOnly: true },

  // === PHASE 27: EASTERN FRONTIER 12-DISTRICT RURAL, COMMERCIAL & LOOKOUT ROAD NETWORK (420, 3600) ===
  { id: 'efr_jct_north_west', label: 'North Meadow Lane & Timber Woodland Ave', x: 295, z: 3520, region: 'eastern_frontier', zoneId: 'vice_bay_coast' },
  { id: 'efr_jct_north_center', label: 'North Meadow Lane & Cape Highway North', x: 420, z: 3520, region: 'eastern_frontier', zoneId: 'vice_bay_coast' },
  { id: 'efr_jct_north_east', label: 'North Meadow Lane & Ridge Sawmill Ave', x: 545, z: 3520, region: 'eastern_frontier', zoneId: 'vice_bay_coast' },
  { id: 'efr_jct_mid_west', label: 'Frontier Main Street & Timber Woodland Ave', x: 295, z: 3600, region: 'eastern_frontier', zoneId: 'vice_bay_coast' },
  { id: 'efr_jct_mid_east', label: 'Frontier Main Street & Ridge Sawmill Ave', x: 545, z: 3600, region: 'eastern_frontier', zoneId: 'vice_bay_coast' },
  { id: 'efr_jct_south_west', label: 'Homestead South Loop & Mirror Pond Ave', x: 295, z: 3680, region: 'eastern_frontier', zoneId: 'vice_bay_coast' },
  { id: 'efr_jct_south_center', label: 'Homestead South Loop & Cape Highway', x: 420, z: 3680, region: 'eastern_frontier', zoneId: 'vice_bay_coast' },
  { id: 'efr_jct_south_east', label: 'Service Station Way & Lookout Spur', x: 545, z: 3680, region: 'eastern_frontier', zoneId: 'vice_bay_coast' },
  { id: 'efr_bridge_clearwater', label: 'Clearwater Stream Timber Bridge Crossing', x: 420, z: 3453, region: 'eastern_frontier', zoneId: 'vice_bay_coast', isBridge: true },
  { id: 'efr_jct_north_mill', label: 'Clearwater Mill & Farmstead North Turn', x: 420, z: 3416, region: 'eastern_frontier', zoneId: 'vice_bay_coast' },
  { id: 'efr_jct_pond_west', label: 'Mirror Pond Boathouse Turnoff', x: 295, z: 3706, region: 'eastern_frontier', zoneId: 'vice_bay_coast' },
  { id: 'efr_jct_south_garage', label: 'Frontier Cape Service Station Forecourt', x: 420, z: 3721, region: 'eastern_frontier', zoneId: 'vice_bay_coast' },
  { id: 'efr_jct_lookout_base', label: 'Wilderness Camp & Lookout Trailhead', x: 545, z: 3742, region: 'eastern_frontier', zoneId: 'vice_bay_coast' },
  // 15 Enterable Landmark Doorway Access Nodes
  { id: 'efr_entry_farmhouse', label: 'Heritage Frontier Timber Farmhouse Porch', x: 329, z: 3468, region: 'eastern_frontier', zoneId: 'vice_bay_coast' },
  { id: 'efr_entry_watermill', label: 'Clearwater Stream Timber Watermill Door', x: 438, z: 3416, region: 'eastern_frontier', zoneId: 'vice_bay_coast' },
  { id: 'efr_entry_quarry', label: 'Granite Ridge Quarry & Survey Cabin', x: 564, z: 3453, region: 'eastern_frontier', zoneId: 'vice_bay_coast' },
  { id: 'efr_entry_ranger_cabin', label: 'Frontier Woodland Ranger & Trail Cabin', x: 274, z: 3577, region: 'eastern_frontier', zoneId: 'vice_bay_coast' },
  { id: 'efr_entry_general_store', label: 'Frontier General Store & Post Mercantile', x: 329, z: 3584, region: 'eastern_frontier', zoneId: 'vice_bay_coast' },
  { id: 'efr_entry_diner', label: 'Copper Kettle Frontier Diner & Bakery', x: 380, z: 3584, region: 'eastern_frontier', zoneId: 'vice_bay_coast' },
  { id: 'efr_entry_hardware', label: 'Frontier Hardware & Trail Outfitter Co.', x: 350, z: 3616, region: 'eastern_frontier', zoneId: 'vice_bay_coast' },
  { id: 'efr_entry_civic_hall', label: 'Eastern Frontier Civic Hall & Visitors Porch', x: 458, z: 3584, region: 'eastern_frontier', zoneId: 'vice_bay_coast' },
  { id: 'efr_entry_clinic', label: 'Frontier Rural Clinic & Field Pharmacy', x: 510, z: 3584, region: 'eastern_frontier', zoneId: 'vice_bay_coast' },
  { id: 'efr_entry_inn', label: 'Crossroads Timber Inn & Traveler Lodge', x: 469, z: 3618, region: 'eastern_frontier', zoneId: 'vice_bay_coast' },
  { id: 'efr_entry_sawmill', label: 'Eastern Frontier Timber Sawmill & Yard Office', x: 564, z: 3564, region: 'eastern_frontier', zoneId: 'vice_bay_coast' },
  { id: 'efr_entry_boathouse', label: 'Mirror Pond Boathouse & Fishing Shack', x: 274, z: 3706, region: 'eastern_frontier', zoneId: 'vice_bay_coast' },
  { id: 'efr_entry_schoolhouse', label: 'Frontier Village Schoolhouse & Reading Room', x: 376, z: 3700, region: 'eastern_frontier', zoneId: 'vice_bay_coast' },
  { id: 'efr_entry_service_garage', label: 'Frontier Cape Fuel & Auto Repair Station', x: 438, z: 3721, region: 'eastern_frontier', zoneId: 'vice_bay_coast' },
  { id: 'efr_entry_lookout_tower', label: 'Eastern Cape Fire & Horizon Lookout Tower', x: 582, z: 3742, region: 'eastern_frontier', zoneId: 'vice_bay_coast' },

  // === PHASE 28: DREAMLAND ENTERTAINMENT LOCAL STREETS & ATTRACTION ACCESS (-6600, 4600) ===
  { id: 'dl_jct_north_west', label: 'Dreamland Parking & Galleria Blvd', x: -6718, z: 4512, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'dl_jct_north_center', label: 'Mall & Cinema North Promenade', x: -6600, z: 4512, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'dl_jct_north_east', label: 'Festival Arena & Water Park Drive', x: -6482, z: 4512, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'dl_jct_mid_west', label: 'Palace Hotel Resort Drive & Central Spine', x: -6718, z: 4600, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'dl_jct_mid_east', label: 'Theme Park Coaster & Water Park Spine', x: -6482, z: 4600, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'dl_jct_south_west', label: 'Carnival Food Hall & Midway South', x: -6718, z: 4684, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'dl_jct_south_center', label: 'Family Pavilion & Pixelverse Arcade Plaza', x: -6600, z: 4684, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'dl_jct_south_east', label: 'Dreamland Park Operations & Bowling Drive', x: -6482, z: 4684, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'dl_entry_rail_station', label: 'Dreamland Western Rail Station Arrival Plaza', x: -6772, z: 4480, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'dl_entry_palace_hotel', label: 'Grand Dreamland Palace Hotel Portico', x: -6736, z: 4555, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'dl_entry_emporium_mall', label: 'Dreamland Grand Souvenir Emporium Entrance', x: -6661, z: 4496, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'dl_entry_lumina_imax', label: 'Lumina IMAX & Starlight Theatre Marquee', x: -6547, z: 4496, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'dl_entry_festival_arena', label: 'Dreamland Starlight Festival Arena Gate', x: -6468, z: 4465, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'dl_entry_water_park', label: 'Aquaria Tropical Water Park Turnstiles', x: -6468, z: 4643, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'dl_entry_food_hall', label: 'Carnival Food Hall & Neon Diner Walk', x: -6736, z: 4722, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'dl_entry_arcade', label: 'Pixelverse Indoor Entertainment & Bowling', x: -6548, z: 4700, region: 'sunridge', zoneId: 'sunridge_entertainment' },
  { id: 'dl_entry_ops_command', label: 'Dreamland Operations & Guest Safety Gate', x: -6468, z: 4721, region: 'sunridge', zoneId: 'sunridge_entertainment' },

  // === PHASE 28: GREENFIELD FARMS AGRICULTURAL ROADS & FARMSTEAD LANES (-3600, 6600) ===
  { id: 'gf_jct_north_west', label: 'Wheat Fields & Heritage Homestead Rd', x: -3725, z: 6508, region: 'lakewood', zoneId: 'lakewood_region' },
  { id: 'gf_jct_north_center', label: 'Silo Crossroads & Northern Farm Rd', x: -3600, z: 6508, region: 'lakewood', zoneId: 'lakewood_region' },
  { id: 'gf_jct_north_east', label: 'Corn Fields & Orchard Lane Junction', x: -3475, z: 6508, region: 'lakewood', zoneId: 'lakewood_region' },
  { id: 'gf_jct_mid_west', label: 'Rice Paddies & Market Crossroads West', x: -3725, z: 6600, region: 'lakewood', zoneId: 'lakewood_region' },
  { id: 'gf_jct_mid_east', label: 'Greenhouse Conservatory & Dairy Lane', x: -3475, z: 6600, region: 'lakewood', zoneId: 'lakewood_region' },
  { id: 'gf_jct_south_west', label: 'Equestrian Stables & Worker Village Rd', x: -3725, z: 6692, region: 'lakewood', zoneId: 'lakewood_region' },
  { id: 'gf_jct_south_center', label: 'South Irrigation & Cold Storage Rd', x: -3600, z: 6692, region: 'lakewood', zoneId: 'lakewood_region' },
  { id: 'gf_jct_south_east', label: 'Agronomy Research & Pastures Track', x: -3475, z: 6692, region: 'lakewood', zoneId: 'lakewood_region' },
  { id: 'gf_entry_farmhouse', label: 'Heritage Timber Farmhouse & Red Barn', x: -3665, z: 6496, region: 'lakewood', zoneId: 'lakewood_region' },
  { id: 'gf_entry_orchard_packhouse', label: 'Mango & Citrus Orchard Packhouse', x: -3436, z: 6498, region: 'lakewood', zoneId: 'lakewood_region' },
  { id: 'gf_entry_country_market', label: 'Greenfield Country Market & Co-op Square', x: -3688, z: 6578, region: 'lakewood', zoneId: 'lakewood_region' },
  { id: 'gf_entry_greenhouse', label: 'Botanical Glass Conservatory Greenhouse', x: -3586, z: 6557, region: 'lakewood', zoneId: 'lakewood_region' },
  { id: 'gf_entry_dairy_barn', label: 'Twin Red Dairy Barn & Cattle Pastures', x: -3460, z: 6557, region: 'lakewood', zoneId: 'lakewood_region' },
  { id: 'gf_entry_stables', label: 'Equestrian Stables & Grassland Paddock', x: -3778, z: 6724, region: 'lakewood', zoneId: 'lakewood_region' },
  { id: 'gf_entry_cold_storage', label: 'Cold Storage & Modern Farmhouse Track', x: -3586, z: 6724, region: 'lakewood', zoneId: 'lakewood_region' },
  { id: 'gf_entry_agronomy', label: 'Agronomy Research Station & Flower Plots', x: -3507, z: 6702, region: 'lakewood', zoneId: 'lakewood_region' },

  // === PHASE 28: PORT ROYALE HARBOR LOGISTICS & CONTAINER QUAY STREETS (-100, 7400) ===
  { id: 'pr_jct_north_west', label: 'Port Security Gatehouse & Freight Rail Jct', x: -225, z: 7345, region: 'lakewood', zoneId: 'lakewood_region' },
  { id: 'pr_jct_north_center', label: 'Cold-Chain Warehouses & North Port Spine', x: -100, z: 7345, region: 'lakewood', zoneId: 'lakewood_region' },
  { id: 'pr_jct_north_east', label: 'Marine Fuel Bunkering & Customs North', x: 25, z: 7345, region: 'lakewood', zoneId: 'lakewood_region' },
  { id: 'pr_jct_mid_west', label: 'Container Storage Yard & Gatehouse Blvd', x: -225, z: 7440, region: 'lakewood', zoneId: 'lakewood_region' },
  { id: 'pr_jct_mid_center', label: 'Port Royale Authority HQ & Customs Plaza', x: -100, z: 7440, region: 'lakewood', zoneId: 'lakewood_region' },
  { id: 'pr_jct_mid_east', label: 'Drydock Marine Engineering Blvd', x: 25, z: 7440, region: 'lakewood', zoneId: 'lakewood_region' },
  { id: 'pr_jct_quay_west', label: 'Deep-Water Container Terminal Quay West', x: -225, z: 7526, region: 'lakewood', zoneId: 'lakewood_region' },
  { id: 'pr_jct_quay_center', label: 'General Cargo & Ship Docking Quay', x: -100, z: 7526, region: 'lakewood', zoneId: 'lakewood_region' },
  { id: 'pr_jct_quay_east', label: 'Port Royale Passenger Ferry Terminal Quay', x: 25, z: 7526, region: 'lakewood', zoneId: 'lakewood_region' },
  { id: 'pr_entry_gatehouse', label: 'Port Security & Weighbridge Gatehouse', x: -242, z: 7324, region: 'lakewood', zoneId: 'lakewood_region' },
  { id: 'pr_entry_rail_depot', label: 'Intermodal Freight Rail Transfer Depot', x: -176, z: 7272, region: 'lakewood', zoneId: 'lakewood_region' },
  { id: 'pr_entry_warehouses', label: 'Cold-Chain & Bonded Cargo Warehouses', x: -51, z: 7248, region: 'lakewood', zoneId: 'lakewood_region' },
  { id: 'pr_entry_bunkering', label: 'Tugboat Dispatch & Marine Bunkering Dock', x: 44, z: 7304, region: 'lakewood', zoneId: 'lakewood_region' },
  { id: 'pr_entry_container_ops', label: 'Container Yard Ops & RTG Gantry Control', x: -272, z: 7486, region: 'lakewood', zoneId: 'lakewood_region' },
  { id: 'pr_entry_authority_hq', label: 'Port Authority HQ & Radar Control Tower', x: -144, z: 7440, region: 'lakewood', zoneId: 'lakewood_region' },

  // === PHASE 28: OUTER EXPANSION SETTLEMENT ACCESS SPURS & LANDMARK LANES ===
  { id: 'az_lagoon_pavilion', label: 'Azure Lagoon Cove Visitor Pavilion & Jetty', x: -17458, z: -18552, region: 'eastern_frontier', zoneId: 'eastern_frontier' },
  { id: 'az_dunes_turnout', label: 'Azure Lagoon Seabird Estuary Scenic Track', x: -17270, z: -18380, region: 'eastern_frontier', zoneId: 'eastern_frontier' },
  { id: 'sh_observatory_plaza', label: 'Silverhorn Alpine Summit Research Dome', x: -29456, z: -21054, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'sh_ridge_overlook', label: 'Silverhorn Glacial Basin Scenic Turnout', x: -29380, z: -20910, region: 'northpoint', zoneId: 'northpoint_mountains' },
  { id: 'rw_sanctuary_lodge', label: 'Redwood Wildlife Sanctuary Visitor Lodge', x: -28458, z: -13558, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'rw_canopy_trailhead', label: 'Redwood Ancient Canopy Dirt Trailhead', x: -28270, z: -13390, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'cf_harbor_quay', label: 'Clearwater Fjord Port Container Quay & Gantry', x: -36452, z: -15556, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'cf_timber_wharf', label: 'Clearwater Timber Export Freight Yard', x: -36260, z: -15420, region: 'northpoint', zoneId: 'northpoint_forests' },
  { id: 'wh_atc_apron', label: 'West Horizon Airfield ATC Tower & Terminal', x: -44575, z: -3848, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'wh_cargo_ramp', label: 'West Horizon Logistics Hangar Perimeter Rd', x: -44250, z: -3720, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'cm_civic_plaza', label: 'Canyon Ridge Town Civic Hall & Water Tower', x: -39454, z: 6446, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'cm_sandstone_track', label: 'Canyon Mesa Sandstone Ridge Gravel Spur', x: -39260, z: 6620, region: 'sunridge', zoneId: 'sunridge_residential' },
  { id: 'gp_ranch_yard', label: 'Golden Plains Barn, Twin Silos & Paddock', x: -23462, z: 13428, region: 'lakewood', zoneId: 'lakewood_region' },
  { id: 'gp_pasture_lane', label: 'Golden Plains North Equestrian Pasture Lane', x: -23250, z: 13580, region: 'lakewood', zoneId: 'lakewood_region' },
  { id: 'mw_boardwalk_hub', label: 'Mistwood Delta Sanctuary Pavilion & Boardwalk', x: -31458, z: 16448, region: 'lakewood', zoneId: 'lakewood_region' },
  { id: 'mw_marsh_track', label: 'Mistwood Waterfowl Reserve Dirt Observation Spur', x: -31260, z: 16610, region: 'lakewood', zoneId: 'lakewood_region' },
];

export const ROAD_GRAPH_EDGES: RoadGraphEdge[] = [
  // Phase 28 Dreamland Entertainment Street Network
  { from: 'hwy_dreamland', to: 'dl_jct_north_center', roadName: 'Dreamland Grand Midway Boulevard', roadType: 'commercial', halfWidth: 9 },
  { from: 'hwy_dreamland', to: 'dl_jct_mid_west', roadName: 'Palace Hotel & Midway Concourse', roadType: 'commercial', halfWidth: 9 },
  { from: 'hwy_dreamland', to: 'dl_jct_mid_east', roadName: 'Theme Park Coaster Concourse', roadType: 'commercial', halfWidth: 9 },
  { from: 'hwy_dreamland', to: 'dl_jct_south_center', roadName: 'Dreamland Central Midway Spine', roadType: 'commercial', halfWidth: 9 },
  { from: 'dl_jct_north_west', to: 'dl_jct_north_center', roadName: 'Galleria & Retail Avenue', roadType: 'commercial', halfWidth: 8 },
  { from: 'dl_jct_north_center', to: 'dl_jct_north_east', roadName: 'Cinema & Arena Boulevard', roadType: 'commercial', halfWidth: 8 },
  { from: 'dl_jct_north_west', to: 'dl_jct_mid_west', roadName: 'West Resort & Parking Drive', roadType: 'main', halfWidth: 8 },
  { from: 'dl_jct_mid_west', to: 'dl_jct_south_west', roadName: 'West Resort & Food Court Drive', roadType: 'commercial', halfWidth: 8 },
  { from: 'dl_jct_north_east', to: 'dl_jct_mid_east', roadName: 'East Arena & Water Park Drive', roadType: 'main', halfWidth: 8 },
  { from: 'dl_jct_mid_east', to: 'dl_jct_south_east', roadName: 'East Park Operations Drive', roadType: 'main', halfWidth: 8 },
  { from: 'dl_jct_south_west', to: 'dl_jct_south_center', roadName: 'Family Entertainment Street', roadType: 'commercial', halfWidth: 8 },
  { from: 'dl_jct_south_center', to: 'dl_jct_south_east', roadName: 'Indoor Arcade & Command Street', roadType: 'commercial', halfWidth: 8 },
  { from: 'dl_jct_north_west', to: 'dl_entry_rail_station', roadName: 'Dreamland Rail Terminal Approach', roadType: 'main' },
  { from: 'dl_jct_mid_west', to: 'dl_entry_palace_hotel', roadName: 'Palace Hotel Valet Portico', roadType: 'commercial' },
  { from: 'dl_jct_north_center', to: 'dl_entry_emporium_mall', roadName: 'Souvenir Emporium Colonnade', roadType: 'commercial' },
  { from: 'dl_jct_north_center', to: 'dl_entry_lumina_imax', roadName: 'Lumina IMAX & Theatre Walk', roadType: 'commercial' },
  { from: 'dl_jct_north_east', to: 'dl_entry_festival_arena', roadName: 'Festival Arena West Gate', roadType: 'commercial' },
  { from: 'dl_jct_mid_east', to: 'dl_entry_water_park', roadName: 'Aquaria Water Park Entry Plaza', roadType: 'commercial' },
  { from: 'dl_jct_south_west', to: 'dl_entry_food_hall', roadName: 'Carnival Food Hall Promenade', roadType: 'pedestrian', walkingOnly: true },
  { from: 'dl_jct_south_center', to: 'dl_entry_arcade', roadName: 'Pixelverse Arcade Entrance', roadType: 'commercial' },
  { from: 'dl_jct_south_east', to: 'dl_entry_ops_command', roadName: 'Park Maintenance Service Gate', roadType: 'industrial' },

  // Phase 28 Greenfield Farms Road & Track Network
  { from: 'hwy_greenfield', to: 'gf_jct_north_center', roadName: 'Greenfield Country Crossroads North', roadType: 'farm', halfWidth: 8 },
  { from: 'hwy_greenfield', to: 'gf_jct_mid_west', roadName: 'Country Market & Rice Canal Rd', roadType: 'farm', halfWidth: 8 },
  { from: 'hwy_greenfield', to: 'gf_jct_mid_east', roadName: 'Greenhouse & Dairy Pasture Rd', roadType: 'farm', halfWidth: 8 },
  { from: 'hwy_greenfield', to: 'gf_jct_south_center', roadName: 'Greenfield South Agronomy Rd', roadType: 'farm', halfWidth: 8 },
  { from: 'gf_jct_north_west', to: 'gf_jct_north_center', roadName: 'Wheat Terrace & Barn Road', roadType: 'farm', halfWidth: 7 },
  { from: 'gf_jct_north_center', to: 'gf_jct_north_east', roadName: 'Sweetcorn & Orchard Road', roadType: 'farm', halfWidth: 7 },
  { from: 'gf_jct_north_west', to: 'gf_jct_mid_west', roadName: 'West Farm Co-op Avenue', roadType: 'farm', halfWidth: 7 },
  { from: 'gf_jct_mid_west', to: 'gf_jct_south_west', roadName: 'Stables & Worker Village Road', roadType: 'farm', halfWidth: 7 },
  { from: 'gf_jct_north_east', to: 'gf_jct_mid_east', roadName: 'East Orchard & Dairy Road', roadType: 'farm', halfWidth: 7 },
  { from: 'gf_jct_mid_east', to: 'gf_jct_south_east', roadName: 'Livestock & Agronomy Track', roadType: 'dirt_gravel', halfWidth: 6 },
  { from: 'gf_jct_south_west', to: 'gf_jct_south_center', roadName: 'South Meadow Farmhouse Road', roadType: 'farm', halfWidth: 7 },
  { from: 'gf_jct_south_center', to: 'gf_jct_south_east', roadName: 'Agronomy Research Gravel Track', roadType: 'dirt_gravel', halfWidth: 6 },
  { from: 'gf_jct_north_center', to: 'gf_entry_farmhouse', roadName: 'Heritage Farmhouse & Red Barn Lane', roadType: 'farm' },
  { from: 'gf_jct_north_east', to: 'gf_entry_orchard_packhouse', roadName: 'Mango & Citrus Packhouse Track', roadType: 'dirt_gravel' },
  { from: 'gf_jct_mid_west', to: 'gf_entry_country_market', roadName: 'Farmers Market & Co-op Courtyard', roadType: 'commercial' },
  { from: 'gf_jct_north_center', to: 'gf_entry_greenhouse', roadName: 'Glass Conservatory Lane', roadType: 'farm' },
  { from: 'gf_jct_mid_east', to: 'gf_entry_dairy_barn', roadName: 'Dairy Barn & Milking Hall Lane', roadType: 'farm' },
  { from: 'gf_jct_south_west', to: 'gf_entry_stables', roadName: 'Equestrian Paddock Track', roadType: 'dirt_gravel' },
  { from: 'gf_jct_south_center', to: 'gf_entry_cold_storage', roadName: 'Cold Storage Freight Lane', roadType: 'farm' },
  { from: 'gf_jct_south_east', to: 'gf_entry_agronomy', roadName: 'Agronomy Research Plot Lane', roadType: 'dirt_gravel' },

  // Phase 28 Port Royale Harbor Logistics & Maritime Quay Network
  { from: 'hwy_port_royale', to: 'pr_jct_north_center', roadName: 'Port Royale Logistics Spine North', roadType: 'port', halfWidth: 10 },
  { from: 'hwy_port_royale', to: 'pr_jct_mid_west', roadName: 'Port Container Storage Avenue', roadType: 'port', halfWidth: 10 },
  { from: 'hwy_port_royale', to: 'pr_jct_mid_center', roadName: 'Port Authority & Customs Access', roadType: 'port', halfWidth: 10 },
  { from: 'hwy_port_royale', to: 'pr_jct_mid_east', roadName: 'Drydock & Maritime Repair Way', roadType: 'industrial', halfWidth: 10 },
  { from: 'pr_jct_north_west', to: 'pr_jct_north_center', roadName: 'North Gatehouse & Freight Rail Rd', roadType: 'industrial', halfWidth: 10 },
  { from: 'pr_jct_north_center', to: 'pr_jct_north_east', roadName: 'Bonded Cargo & Fuel Bunker Rd', roadType: 'port', halfWidth: 9 },
  { from: 'pr_jct_north_west', to: 'pr_jct_mid_west', roadName: 'Heavy Weighbridge Container Ave', roadType: 'port', halfWidth: 10 },
  { from: 'pr_jct_mid_west', to: 'pr_jct_quay_west', roadName: 'STS Gantry Container Terminal Approach', roadType: 'port', halfWidth: 10 },
  { from: 'pr_jct_mid_center', to: 'pr_jct_quay_center', roadName: 'Port Central Maritime Spine', roadType: 'port', halfWidth: 10 },
  { from: 'pr_jct_north_east', to: 'pr_jct_mid_east', roadName: 'Marine Fuel & Hull Repair Rd', roadType: 'industrial', halfWidth: 9 },
  { from: 'pr_jct_mid_east', to: 'pr_jct_quay_east', roadName: 'Passenger Ferry & Tug Pier Rd', roadType: 'port', halfWidth: 9 },
  { from: 'pr_jct_quay_west', to: 'pr_jct_quay_center', roadName: 'Deep-Water Container Quay Apron', roadType: 'port', halfWidth: 10 },
  { from: 'pr_jct_quay_center', to: 'pr_jct_quay_east', roadName: 'Harbor Ferry & General Cargo Quay', roadType: 'port', halfWidth: 10 },
  { from: 'pr_jct_north_west', to: 'pr_entry_gatehouse', roadName: 'Port Security Checkpoint Lane', roadType: 'industrial' },
  { from: 'pr_jct_north_center', to: 'pr_entry_rail_depot', roadName: 'Freight Rail Transfer Yard', roadType: 'industrial' },
  { from: 'pr_jct_north_center', to: 'pr_entry_warehouses', roadName: 'Cold-Chain Loading Apron', roadType: 'industrial' },
  { from: 'pr_jct_north_east', to: 'pr_entry_bunkering', roadName: 'Marine Fuel Bunkering Spur', roadType: 'port' },
  { from: 'pr_jct_mid_west', to: 'pr_entry_container_ops', roadName: 'RTG Container Yard Control', roadType: 'port' },
  { from: 'pr_jct_mid_center', to: 'pr_entry_authority_hq', roadName: 'Harbour Master Control Forecourt', roadType: 'port' },

  // Phase 28 Outer Expansion Settlement Access Spurs & Service Lanes
  { from: 'hwy_azure_cove', to: 'az_lagoon_pavilion', roadName: 'Azure Lagoon Cove Pavilion Drive', roadType: 'coastal', halfWidth: 8 },
  { from: 'hwy_azure_cove', to: 'az_dunes_turnout', roadName: 'Azure Cove Estuary Dirt Track', roadType: 'dirt_gravel', halfWidth: 6 },
  { from: 'hwy_silverhorn', to: 'sh_observatory_plaza', roadName: 'Silverhorn Summit Observatory Spur', roadType: 'mountain', halfWidth: 8 },
  { from: 'hwy_silverhorn', to: 'sh_ridge_overlook', roadName: 'Silverhorn Glacial Overlook Road', roadType: 'mountain', halfWidth: 8 },
  { from: 'hwy_redwood', to: 'rw_sanctuary_lodge', roadName: 'Redwood Sanctuary Lodge Drive', roadType: 'forest', halfWidth: 8 },
  { from: 'hwy_redwood', to: 'rw_canopy_trailhead', roadName: 'Redwood Ancient Grove Dirt Track', roadType: 'dirt_gravel', halfWidth: 6 },
  { from: 'hwy_clearwater_fjord', to: 'cf_harbor_quay', roadName: 'Clearwater Fjord Container Quay Rd', roadType: 'port', halfWidth: 10 },
  { from: 'hwy_clearwater_fjord', to: 'cf_timber_wharf', roadName: 'Clearwater Timber Freight Spur', roadType: 'industrial', halfWidth: 9 },
  { from: 'hwy_west_horizon', to: 'wh_atc_apron', roadName: 'West Horizon Airfield ATC Loop', roadType: 'airport', halfWidth: 10 },
  { from: 'hwy_west_horizon', to: 'wh_cargo_ramp', roadName: 'West Horizon Runway Cargo Perimeter Rd', roadType: 'airport', halfWidth: 10 },
  { from: 'hwy_canyon_mesa', to: 'cm_civic_plaza', roadName: 'Canyon Ridge Town Civic Street', roadType: 'main', halfWidth: 9 },
  { from: 'hwy_canyon_mesa', to: 'cm_sandstone_track', roadName: 'Canyon Mesa Sandstone Gravel Trail', roadType: 'dirt_gravel', halfWidth: 6 },
  { from: 'hwy_golden_plains', to: 'gp_ranch_yard', roadName: 'Golden Plains Barn & Silo Lane', roadType: 'farm', halfWidth: 8 },
  { from: 'hwy_golden_plains', to: 'gp_pasture_lane', roadName: 'Golden Plains Horse Paddock Rd', roadType: 'farm', halfWidth: 7 },
  { from: 'hwy_mistwood', to: 'mw_boardwalk_hub', roadName: 'Mistwood Sanctuary Boardwalk Access', roadType: 'rural', halfWidth: 8 },
  { from: 'hwy_mistwood', to: 'mw_marsh_track', roadName: 'Mistwood Delta Waterfowl Dirt Track', roadType: 'dirt_gravel', halfWidth: 6 },
  // Phase 27 Eastern Frontier Street Grid, Clearwater Stream Bridge & Landmark Drives
  { from: 'efr_jct_north_west', to: 'efr_jct_north_center', roadName: 'North Meadow Rural Lane', roadType: 'rural', halfWidth: 7 },
  { from: 'efr_jct_north_center', to: 'efr_jct_north_east', roadName: 'Clearwater Mill Drive', roadType: 'rural', halfWidth: 7 },
  { from: 'efr_jct_mid_west', to: 'hwy_eastern_frontier', roadName: 'Frontier Commercial Main Street', roadType: 'main', halfWidth: 7 },
  { from: 'hwy_eastern_frontier', to: 'efr_jct_mid_east', roadName: 'Frontier Civic & Sawmill Boulevard', roadType: 'commercial', halfWidth: 7 },
  { from: 'efr_jct_south_west', to: 'efr_jct_south_center', roadName: 'Homestead Cottage Loop', roadType: 'residential', halfWidth: 7 },
  { from: 'efr_jct_south_center', to: 'efr_jct_south_east', roadName: 'Cape Service & Camp Drive', roadType: 'main', halfWidth: 7 },
  { from: 'efr_jct_north_west', to: 'efr_jct_mid_west', roadName: 'Woodland Preserve Avenue', roadType: 'forest', halfWidth: 7 },
  { from: 'efr_jct_mid_west', to: 'efr_jct_south_west', roadName: 'Woodland & Pond Avenue', roadType: 'forest', halfWidth: 7 },
  { from: 'efr_jct_south_west', to: 'efr_jct_pond_west', roadName: 'Mirror Pond Access Lane', roadType: 'rural', halfWidth: 7 },
  { from: 'efr_jct_north_mill', to: 'efr_bridge_clearwater', roadName: 'Eastern Cape Highway North', roadType: 'main', halfWidth: 7 },
  { from: 'efr_bridge_clearwater', to: 'efr_jct_north_center', roadName: 'Clearwater Stream Timber Bridge', roadType: 'bridge', isBridge: true, halfWidth: 7 },
  { from: 'efr_jct_north_center', to: 'hwy_eastern_frontier', roadName: 'Eastern Cape Spine North', roadType: 'main', halfWidth: 7 },
  { from: 'hwy_eastern_frontier', to: 'efr_jct_south_center', roadName: 'Eastern Cape Spine Central', roadType: 'main', halfWidth: 7 },
  { from: 'efr_jct_south_center', to: 'efr_jct_south_garage', roadName: 'Eastern Cape Spine South', roadType: 'main', halfWidth: 7 },
  { from: 'efr_jct_north_east', to: 'efr_jct_mid_east', roadName: 'Sawmill & Ridge Road', roadType: 'industrial', halfWidth: 7 },
  { from: 'efr_jct_mid_east', to: 'efr_jct_south_east', roadName: 'Sawmill & Lookout Avenue', roadType: 'rural', halfWidth: 7 },
  { from: 'efr_jct_south_east', to: 'efr_jct_lookout_base', roadName: 'Scenic Lookout Gravel Track', roadType: 'dirt_gravel', halfWidth: 6 },
  { from: 'efr_jct_north_center', to: 'efr_entry_farmhouse', roadName: 'Heritage Farmstead Porch Lane', roadType: 'farm' },
  { from: 'efr_jct_north_mill', to: 'efr_entry_watermill', roadName: 'Clearwater Watermill Lane', roadType: 'rural' },
  { from: 'efr_jct_north_east', to: 'efr_entry_quarry', roadName: 'Granite Ridge Quarry Track', roadType: 'dirt_gravel' },
  { from: 'efr_jct_mid_west', to: 'efr_entry_ranger_cabin', roadName: 'Woodland Ranger Trail Lane', roadType: 'forest' },
  { from: 'efr_jct_mid_west', to: 'efr_entry_general_store', roadName: 'Frontier General Store Curb', roadType: 'commercial' },
  { from: 'hwy_eastern_frontier', to: 'efr_entry_diner', roadName: 'Copper Kettle Boardwalk Approach', roadType: 'commercial' },
  { from: 'efr_entry_general_store', to: 'efr_entry_diner', roadName: 'Frontier Main Street Boardwalk', roadType: 'pedestrian', walkingOnly: true },
  { from: 'hwy_eastern_frontier', to: 'efr_entry_hardware', roadName: 'Hardware & Outfitter Curb', roadType: 'commercial' },
  { from: 'efr_jct_mid_west', to: 'efr_entry_hardware', roadName: 'Hardware & Outfitter Curb', roadType: 'commercial' },
  { from: 'hwy_eastern_frontier', to: 'efr_entry_civic_hall', roadName: 'Civic Square Porch Approach', roadType: 'main' },
  { from: 'efr_entry_civic_hall', to: 'efr_entry_clinic', roadName: 'Rural Clinic Access Drive', roadType: 'main' },
  { from: 'efr_jct_mid_east', to: 'efr_entry_clinic', roadName: 'Rural Clinic East Approach', roadType: 'main' },
  { from: 'hwy_eastern_frontier', to: 'efr_entry_inn', roadName: 'Crossroads Inn Courtyard', roadType: 'commercial' },
  { from: 'efr_jct_mid_east', to: 'efr_entry_sawmill', roadName: 'Timber Sawmill Yard Gate', roadType: 'industrial' },
  { from: 'efr_jct_pond_west', to: 'efr_entry_boathouse', roadName: 'Mirror Pond Boathouse Spur', roadType: 'rural' },
  { from: 'efr_jct_south_center', to: 'efr_entry_schoolhouse', roadName: 'Village Schoolhouse Lane', roadType: 'residential' },
  { from: 'efr_jct_south_west', to: 'efr_entry_schoolhouse', roadName: 'Village Green West Lane', roadType: 'residential' },
  { from: 'efr_jct_south_garage', to: 'efr_entry_service_garage', roadName: 'Frontier Fuel Plaza Lane', roadType: 'main' },
  { from: 'efr_jct_lookout_base', to: 'efr_entry_lookout_tower', roadName: 'Horizon Lookout Ridge Track', roadType: 'dirt_gravel' },
  // Phase 23 Silver Sands Beach Resort Boulevard, Boardwalk & Pier Network
  { from: 'hwy_silver_sands', to: 'ss_n05', roadName: 'Silver Sands Central Pier Spine', roadType: 'main', halfWidth: 10 },
  { from: 'ss_n10', to: 'ss_n02', roadName: 'Silver Sands Central Pier Spine', roadType: 'main', halfWidth: 10 },
  { from: 'ss_n01', to: 'ss_n02', roadName: 'Resort North Boulevard', roadType: 'main', halfWidth: 9 },
  { from: 'ss_n02', to: 'ss_n03', roadName: 'Resort North Boulevard', roadType: 'main', halfWidth: 9 },
  { from: 'ss_n11', to: 'ss_n04', roadName: 'Boardwalk Central Avenue', roadType: 'main', halfWidth: 9 },
  { from: 'ss_n04', to: 'ss_n05', roadName: 'Boardwalk Central Avenue', roadType: 'main', halfWidth: 9 },
  { from: 'ss_n05', to: 'ss_n06', roadName: 'Boardwalk Central Avenue', roadType: 'main', halfWidth: 9 },
  { from: 'ss_n06', to: 'ss_n12', roadName: 'Boardwalk Central Avenue', roadType: 'main', halfWidth: 9 },
  { from: 'ss_n07', to: 'ss_n08', roadName: 'Beachfront Promenade Drive', roadType: 'main', halfWidth: 9 },
  { from: 'ss_n08', to: 'ss_n09', roadName: 'Beachfront Promenade Drive', roadType: 'main', halfWidth: 9 },
  { from: 'ss_n01', to: 'ss_n04', roadName: 'West Dunes & Lifeguard Avenue', roadType: 'main', halfWidth: 9 },
  { from: 'ss_n04', to: 'ss_n07', roadName: 'West Dunes & Lifeguard Avenue', roadType: 'main', halfWidth: 9 },
  { from: 'ss_n02', to: 'ss_n05', roadName: 'Silver Sands Central Pier Spine', roadType: 'main', halfWidth: 10 },
  { from: 'ss_n05', to: 'ss_n08', roadName: 'Silver Sands Central Pier Spine', roadType: 'main', halfWidth: 10 },
  { from: 'ss_n03', to: 'ss_n06', roadName: 'East Coves & Villas Avenue', roadType: 'main', halfWidth: 9 },
  { from: 'ss_n06', to: 'ss_n09', roadName: 'East Coves & Villas Avenue', roadType: 'main', halfWidth: 9 },
  { from: 'ss_n01', to: 'ss_n13', roadName: 'Eco-Dune Conservation Lane', roadType: 'residential' },
  { from: 'ss_n01', to: 'ss_n14', roadName: 'Grand Oceanfront Resort Portico', roadType: 'main' },
  { from: 'ss_n02', to: 'ss_n14', roadName: 'Grand Oceanfront Resort Portico', roadType: 'main' },
  { from: 'ss_n02', to: 'ss_n15', roadName: 'Azure Palm Hotel Approach', roadType: 'main' },
  { from: 'ss_n03', to: 'ss_n15', roadName: 'Azure Palm Hotel Approach', roadType: 'main' },
  { from: 'ss_n03', to: 'ss_n16', roadName: 'Solis Beachfront Villa Drive', roadType: 'residential' },
  { from: 'ss_n04', to: 'ss_n17', roadName: 'Beach Transit & Visitor Plaza', roadType: 'main' },
  { from: 'ss_n11', to: 'ss_n17', roadName: 'West Parking Turnout Loop', roadType: 'main' },
  { from: 'ss_n05', to: 'ss_n18', roadName: 'Tidal Wave Grill Forecourt', roadType: 'main' },
  { from: 'ss_n05', to: 'ss_n19', roadName: 'Sunburst Juice Bar Walk', roadType: 'main' },
  { from: 'ss_n05', to: 'ss_n20', roadName: 'Surf & Swimwear Boutique Plaza', roadType: 'main' },
  { from: 'ss_n05', to: 'ss_n21', roadName: 'Solis Beach Club Drop-Off', roadType: 'main' },
  { from: 'ss_n06', to: 'ss_n22', roadName: 'Coral Cove Cottages Lane', roadType: 'residential' },
  { from: 'ss_n06', to: 'ss_n23', roadName: 'Palm Breeze Park Walk', roadType: 'residential' },
  { from: 'ss_n07', to: 'ss_n24', roadName: 'Lifeguard HQ & Rescue Ramp', roadType: 'main' },
  { from: 'ss_n08', to: 'ss_n25', roadName: 'Ocean Pier Gateway Forecourt', roadType: 'main' },
  { from: 'ss_n08', to: 'ss_n26', roadName: 'Water-Sports Rental Plaza', roadType: 'main' },
  { from: 'ss_n09', to: 'ss_n27', roadName: 'East Cove Tide-Pool Lab Trail', roadType: 'residential' },
  { from: 'ss_n25', to: 'ss_n28', roadName: 'Silver Sands Ocean Pier Deck', roadType: 'residential', walkingOnly: true },
  { from: 'ss_n26', to: 'ss_n28', roadName: 'Silver Sands Ocean Pier Deck', roadType: 'residential', walkingOnly: true },

  // Phase 22 Oceanview Bay Waterfront Promenade, Marina & Bayfront Road Network
  { from: 'hwy_oceanview', to: 'ob_n05', roadName: 'Oceanview Central Bayfront Spine', roadType: 'main', halfWidth: 10 },
  { from: 'ob_n01', to: 'ob_n02', roadName: 'North Marina & Resort Boulevard', roadType: 'main', halfWidth: 9 },
  { from: 'ob_n02', to: 'ob_n03', roadName: 'North Marina & Resort Boulevard', roadType: 'main', halfWidth: 9 },
  { from: 'ob_n04', to: 'ob_n05', roadName: 'Oceanview Central Galleria Avenue', roadType: 'main', halfWidth: 9 },
  { from: 'ob_n05', to: 'ob_n06', roadName: 'Oceanview Central Galleria Avenue', roadType: 'main', halfWidth: 9 },
  { from: 'ob_n06', to: 'ob_n12', roadName: 'Oceanview Central Galleria Avenue', roadType: 'main', halfWidth: 9 },
  { from: 'ob_n07', to: 'ob_n08', roadName: 'South Bay & Marine Science Boulevard', roadType: 'main', halfWidth: 9 },
  { from: 'ob_n08', to: 'ob_n09', roadName: 'South Bay & Marine Science Boulevard', roadType: 'main', halfWidth: 9 },
  { from: 'ob_n10', to: 'ob_n01', roadName: 'Oceanview Bayfront Promenade Drive', roadType: 'main', halfWidth: 9 },
  { from: 'ob_n01', to: 'ob_n04', roadName: 'Oceanview Bayfront Promenade Drive', roadType: 'main', halfWidth: 9 },
  { from: 'ob_n04', to: 'ob_n07', roadName: 'Oceanview Bayfront Promenade Drive', roadType: 'main', halfWidth: 9 },
  { from: 'ob_n02', to: 'ob_n05', roadName: 'Oceanview Central Bayfront Spine', roadType: 'main', halfWidth: 10 },
  { from: 'ob_n05', to: 'ob_n08', roadName: 'Oceanview Central Bayfront Spine', roadType: 'main', halfWidth: 10 },
  { from: 'ob_n08', to: 'ob_n11', roadName: 'Oceanview Central Bayfront Spine', roadType: 'main', halfWidth: 10 },
  { from: 'ob_n03', to: 'ob_n06', roadName: 'Hillside Villas & Park Terrace Ave', roadType: 'main', halfWidth: 9 },
  { from: 'ob_n06', to: 'ob_n09', roadName: 'Hillside Villas & Park Terrace Ave', roadType: 'main', halfWidth: 9 },
  { from: 'ob_n10', to: 'ob_n13', roadName: 'Grand Yacht Club Quay', roadType: 'main' },
  { from: 'ob_n01', to: 'ob_n13', roadName: 'Grand Yacht Club Quay', roadType: 'main' },
  { from: 'ob_n01', to: 'ob_n14', roadName: 'Marine Chandlery & Slipway Lane', roadType: 'main' },
  { from: 'ob_n02', to: 'ob_n14', roadName: 'Marine Chandlery & Slipway Lane', roadType: 'main' },
  { from: 'ob_n02', to: 'ob_n15', roadName: 'Azure Bay Resort Portico', roadType: 'main' },
  { from: 'ob_n03', to: 'ob_n15', roadName: 'Azure Bay Resort Portico', roadType: 'main' },
  { from: 'ob_n03', to: 'ob_n16', roadName: 'Oceanview Terrace Apartments Drive', roadType: 'residential' },
  { from: 'ob_n04', to: 'ob_n17', roadName: 'Boardwalk Pavilion & Water Taxi Plaza', roadType: 'main' },
  { from: 'ob_n05', to: 'ob_n18', roadName: 'Pelican Pier Oyster Grill Curb', roadType: 'main' },
  { from: 'ob_n05', to: 'ob_n19', roadName: 'Coral Breeze Café Walk', roadType: 'main' },
  { from: 'ob_n05', to: 'ob_n20', roadName: 'Bayfront Galleria Forecourt', roadType: 'main' },
  { from: 'ob_n05', to: 'ob_n21', roadName: 'Oceanview Civic Post Square', roadType: 'main' },
  { from: 'ob_n06', to: 'ob_n22', roadName: 'Palm Crest Villa Terrace', roadType: 'residential' },
  { from: 'ob_n06', to: 'ob_n23', roadName: 'Coastal Botanical Park Drive', roadType: 'residential' },
  { from: 'ob_n07', to: 'ob_n24', roadName: 'Coast Guard Harbour Patrol Gate', roadType: 'main' },
  { from: 'ob_n08', to: 'ob_n25', roadName: 'Oceanview Bay Medical Clinic Drive', roadType: 'main' },
  { from: 'ob_n08', to: 'ob_n26', roadName: 'Marine Biology Institute Lane', roadType: 'main' },
  { from: 'ob_n09', to: 'ob_n27', roadName: 'Cove Horizon Glass Villa Drive', roadType: 'residential' },
  { from: 'ob_n13', to: 'ob_n28', roadName: 'Teak Bayfront Boardwalk & Marina Pier', roadType: 'residential', walkingOnly: true },
  { from: 'ob_n17', to: 'ob_n28', roadName: 'Teak Bayfront Boardwalk & Marina Pier', roadType: 'residential', walkingOnly: true },

  // Phase 21 Westridge Cliffs Coastal Rim Promenade, Lighthouse & Scenic Road Network
  { from: 'hwy_westridge', to: 'wc_n05', roadName: 'Westridge Central Headland Spine', roadType: 'mountain', halfWidth: 10 },
  { from: 'wc_n01', to: 'wc_n02', roadName: 'Lighthouse North Scenic Drive', roadType: 'mountain', halfWidth: 9 },
  { from: 'wc_n02', to: 'wc_n03', roadName: 'Lighthouse North Scenic Drive', roadType: 'mountain', halfWidth: 9 },
  { from: 'wc_n04', to: 'wc_n05', roadName: 'Westridge Cliffside Village Avenue', roadType: 'mountain', halfWidth: 9 },
  { from: 'wc_n05', to: 'wc_n06', roadName: 'Westridge Cliffside Village Avenue', roadType: 'mountain', halfWidth: 9 },
  { from: 'wc_n06', to: 'wc_n12', roadName: 'Westridge Cliffside Village Avenue', roadType: 'mountain', halfWidth: 9 },
  { from: 'wc_n07', to: 'wc_n08', roadName: 'South Escarpment & Rescue Way', roadType: 'mountain', halfWidth: 9 },
  { from: 'wc_n08', to: 'wc_n09', roadName: 'South Escarpment & Rescue Way', roadType: 'mountain', halfWidth: 9 },
  { from: 'wc_n10', to: 'wc_n01', roadName: 'Westridge Cliff Rim Promenade', roadType: 'mountain', halfWidth: 9 },
  { from: 'wc_n01', to: 'wc_n04', roadName: 'Westridge Cliff Rim Promenade', roadType: 'mountain', halfWidth: 9 },
  { from: 'wc_n04', to: 'wc_n07', roadName: 'Westridge Cliff Rim Promenade', roadType: 'mountain', halfWidth: 9 },
  { from: 'wc_n02', to: 'wc_n05', roadName: 'Westridge Central Headland Spine', roadType: 'mountain', halfWidth: 10 },
  { from: 'wc_n05', to: 'wc_n08', roadName: 'Westridge Central Headland Spine', roadType: 'mountain', halfWidth: 10 },
  { from: 'wc_n08', to: 'wc_n11', roadName: 'Westridge Central Headland Spine', roadType: 'mountain', halfWidth: 10 },
  { from: 'wc_n03', to: 'wc_n06', roadName: 'Meadow Trailhead & Villas Avenue', roadType: 'mountain', halfWidth: 9 },
  { from: 'wc_n06', to: 'wc_n09', roadName: 'Meadow Trailhead & Villas Avenue', roadType: 'mountain', halfWidth: 9 },
  { from: 'wc_n10', to: 'wc_n13', roadName: 'Westridge Point Lighthouse Forecourt', roadType: 'mountain' },
  { from: 'wc_n01', to: 'wc_n13', roadName: 'Westridge Point Lighthouse Forecourt', roadType: 'mountain' },
  { from: 'wc_n01', to: 'wc_n14', roadName: 'Keeper’s Heritage Cottage Lane', roadType: 'mountain' },
  { from: 'wc_n02', to: 'wc_n15', roadName: 'Coastal Visitor & Geology Center Drive', roadType: 'mountain' },
  { from: 'wc_n02', to: 'wc_n16', roadName: 'Pacific Horizon Hotel Portico', roadType: 'mountain' },
  { from: 'wc_n03', to: 'wc_n16', roadName: 'Pacific Horizon Hotel Portico', roadType: 'mountain' },
  { from: 'wc_n03', to: 'wc_n17', roadName: 'Cliffside Bird Sanctuary Trailhead', roadType: 'mountain' },
  { from: 'wc_n04', to: 'wc_n18', roadName: 'Pacific Skywalk Observation Turnout', roadType: 'mountain' },
  { from: 'wc_n05', to: 'wc_n19', roadName: 'Cliffhanger Bistro Terrace Drive', roadType: 'mountain' },
  { from: 'wc_n05', to: 'wc_n20', roadName: 'Sea-Spray Espresso & Bakery Walk', roadType: 'mountain' },
  { from: 'wc_n05', to: 'wc_n21', roadName: 'Headland Souvenir Gallery Lane', roadType: 'mountain' },
  { from: 'wc_n05', to: 'wc_n22', roadName: 'Cliffside Guesthouse Courtyard', roadType: 'mountain' },
  { from: 'wc_n06', to: 'wc_n23', roadName: 'Westridge Trailhead Outfitter Plaza', roadType: 'mountain' },
  { from: 'wc_n07', to: 'wc_n24', roadName: 'Coast Guard Cliff-Rescue Ramp', roadType: 'mountain' },
  { from: 'wc_n08', to: 'wc_n25', roadName: 'Westridge Coastal Clinic Drive', roadType: 'mountain' },
  { from: 'wc_n08', to: 'wc_n26', roadName: 'Solstice Cliff-Edge Villa Lane', roadType: 'mountain' },
  { from: 'wc_n09', to: 'wc_n26', roadName: 'Solstice Cliff-Edge Villa Lane', roadType: 'mountain' },
  { from: 'wc_n09', to: 'wc_n27', roadName: 'Cypress Bluff Campground Spur', roadType: 'mountain' },
  { from: 'wc_n18', to: 'wc_n28', roadName: 'Cliff Rim Trail to Sea Cave Stairway', roadType: 'residential', walkingOnly: true },
  { from: 'wc_n24', to: 'wc_n28', roadName: 'Cliff Rim Trail to Sea Cave Stairway', roadType: 'residential', walkingOnly: true },

  // Phase 20 UrbanVerse International Airport Landside Boulevards, Terminal Loops & Airside Access
  { from: 'hwy_airport', to: 'ap_jct_central_terminals', roadName: 'Airport Terminal Central Spine', roadType: 'airport', halfWidth: 12 },
  { from: 'ap_jct_west_departures', to: 'ap_curb_intl_terminal', roadName: 'Airport Departures & Arrivals Boulevard', roadType: 'airport', halfWidth: 10 },
  { from: 'ap_curb_intl_terminal', to: 'ap_jct_central_terminals', roadName: 'Airport Departures & Arrivals Boulevard', roadType: 'airport', halfWidth: 10 },
  { from: 'ap_jct_central_terminals', to: 'ap_curb_domestic_terminal', roadName: 'Airport Departures & Arrivals Boulevard', roadType: 'airport', halfWidth: 10 },
  { from: 'ap_curb_domestic_terminal', to: 'ap_jct_east_cargo', roadName: 'Airport Departures & Arrivals Boulevard', roadType: 'airport', halfWidth: 10 },
  { from: 'ap_perimeter_west', to: 'ap_jct_west_departures', roadName: 'West ATC & ARFF Perimeter Road', roadType: 'airport', halfWidth: 9 },
  { from: 'ap_jct_east_cargo', to: 'ap_perimeter_east', roadName: 'East Air Cargo & Fuel Service Road', roadType: 'airport', halfWidth: 9 },
  { from: 'ap_jct_west_south_access', to: 'ap_curb_transit_plaza', roadName: 'South Airport Express Access Road', roadType: 'highway', halfWidth: 10 },
  { from: 'ap_curb_transit_plaza', to: 'ap_jct_central_south_access', roadName: 'South Airport Express Access Road', roadType: 'highway', halfWidth: 10 },
  { from: 'ap_jct_central_south_access', to: 'ap_curb_hotel_admin', roadName: 'South Airport Express Access Road', roadType: 'highway', halfWidth: 10 },
  { from: 'ap_curb_hotel_admin', to: 'ap_jct_east_south_access', roadName: 'South Airport Express Access Road', roadType: 'highway', halfWidth: 10 },
  { from: 'ap_jct_west_departures', to: 'ap_jct_west_south_access', roadName: 'West Parking & ATC Connector', roadType: 'main', halfWidth: 10 },
  { from: 'ap_jct_central_terminals', to: 'ap_jct_central_south_access', roadName: 'Airport Terminal Central Spine', roadType: 'main', halfWidth: 10 },
  { from: 'ap_jct_east_cargo', to: 'ap_jct_east_south_access', roadName: 'East Cargo & Hangars Connector', roadType: 'main', halfWidth: 10 },
  { from: 'ap_curb_intl_terminal', to: 'ap_entry_duty_free', roadName: 'International Departures Forecourt', roadType: 'main' },
  { from: 'ap_entry_duty_free', to: 'ap_entry_intl_terminal', roadName: 'International Terminal Concourse Walk', roadType: 'main' },
  { from: 'ap_curb_domestic_terminal', to: 'ap_entry_vip_fbo', roadName: 'Domestic & Executive FBO Drop-Off', roadType: 'main' },
  { from: 'ap_entry_vip_fbo', to: 'ap_entry_domestic_terminal', roadName: 'Domestic Terminal Concourse Walk', roadType: 'main' },
  { from: 'ap_perimeter_west', to: 'ap_entry_atc_tower', roadName: 'ATC Control Tower Service Drive', roadType: 'main' },
  { from: 'ap_perimeter_west', to: 'ap_entry_arff_fire', roadName: 'ARFF Crash Fire Rescue Ramp', roadType: 'main' },
  { from: 'ap_perimeter_west', to: 'ap_entry_medical_customs', roadName: 'Airport Clinic & Customs Lane', roadType: 'main' },
  { from: 'ap_jct_west_south_access', to: 'ap_entry_parking_garage', roadName: 'Multi-Level Parking & Car Rental Entry', roadType: 'main' },
  { from: 'ap_jct_west_departures', to: 'ap_entry_parking_garage', roadName: 'Parking Garage Departures Bridge', roadType: 'main' },
  { from: 'ap_curb_transit_plaza', to: 'ap_entry_transit_center', roadName: 'Airport Express Rail & Bus Curb', roadType: 'main' },
  { from: 'ap_curb_intl_terminal', to: 'ap_entry_transit_center', roadName: 'Departures–Transit Skywalk Drive', roadType: 'main' },
  { from: 'ap_curb_hotel_admin', to: 'ap_entry_crew_hotel', roadName: 'Skyway Crew Hotel Portico', roadType: 'main' },
  { from: 'ap_curb_hotel_admin', to: 'ap_entry_admin_hq', roadName: 'Aviation Authority HQ Drive', roadType: 'main' },
  { from: 'ap_perimeter_east', to: 'ap_entry_fuel_gse', roadName: 'Jet-A Fuel & GSE Depot Gate', roadType: 'main' },
  { from: 'ap_perimeter_east', to: 'ap_entry_baggage_center', roadName: 'Baggage Sorting Operations Lane', roadType: 'main' },
  { from: 'ap_entry_fuel_gse', to: 'ap_entry_cargo_terminal', roadName: 'Air Cargo Apron Service Road', roadType: 'main' },
  { from: 'ap_entry_baggage_center', to: 'ap_entry_hangar_maint', roadName: 'Maintenance Hangar Apron Road', roadType: 'main' },
  { from: 'ap_entry_cargo_terminal', to: 'ap_entry_hangar_maint', roadName: 'Cargo–Hangar Apron Connector', roadType: 'main' },
  { from: 'ap_entry_intl_terminal', to: 'ap_airside_observation', roadName: 'Airside Observation Skywalk', roadType: 'residential', walkingOnly: true },
  { from: 'ap_entry_domestic_terminal', to: 'ap_airside_observation', roadName: 'Airside Observation Skywalk', roadType: 'residential', walkingOnly: true },
  { from: 'ap_entry_parking_garage', to: 'ap_entry_medical_customs', roadName: 'West Landside Service Drive', roadType: 'main' },
  { from: 'ap_entry_crew_hotel', to: 'ap_entry_admin_hq', roadName: 'Landside Aviation Park Drive', roadType: 'main' },

  // Phase 19 Riverview Town Bridges, Historic Centre & Campus Street Network
  { from: 'hwy_riverview', to: 'rv_jct_central_square', roadName: 'Riverview Central Bridge Spine', roadType: 'main', halfWidth: 10 },
  { from: 'rv_jct_north_res_w', to: 'rv_jct_north_tourism_c', roadName: 'North Bank Riverside Avenue', roadType: 'main', halfWidth: 9 },
  { from: 'rv_jct_north_tourism_c', to: 'rv_jct_north_park_e', roadName: 'North Bank Park & Cottage Avenue', roadType: 'main', halfWidth: 9 },
  { from: 'rv_jct_north_res_w', to: 'rv_bridge_west_span', roadName: 'West Riverside Stone Arch Bridge', roadType: 'bridge', isBridge: true, halfWidth: 9 },
  { from: 'rv_bridge_west_span', to: 'rv_jct_mid_town_w', roadName: 'West Riverside Stone Arch Bridge', roadType: 'bridge', isBridge: true, halfWidth: 9 },
  { from: 'rv_jct_north_tourism_c', to: 'rv_bridge_center_span', roadName: 'Riverview Central Grand Arch Bridge', roadType: 'bridge', isBridge: true, halfWidth: 10 },
  { from: 'rv_bridge_center_span', to: 'rv_jct_central_square', roadName: 'Riverview Central Grand Arch Bridge', roadType: 'bridge', isBridge: true, halfWidth: 10 },
  { from: 'rv_jct_north_park_e', to: 'rv_bridge_east_span', roadName: 'East College & Botanical Truss Bridge', roadType: 'bridge', isBridge: true, halfWidth: 9 },
  { from: 'rv_bridge_east_span', to: 'rv_jct_mid_college_e', roadName: 'East College & Botanical Truss Bridge', roadType: 'bridge', isBridge: true, halfWidth: 9 },
  { from: 'rv_jct_mid_town_w', to: 'rv_jct_central_square', roadName: 'Riverview Historic High Street', roadType: 'main', halfWidth: 9 },
  { from: 'rv_jct_central_square', to: 'rv_jct_mid_college_e', roadName: 'Riverview Dining & College High Street', roadType: 'main', halfWidth: 9 },
  { from: 'rv_jct_mid_town_w', to: 'rv_jct_south_civic_w', roadName: 'West Bridge Civic Avenue', roadType: 'main', halfWidth: 9 },
  { from: 'rv_jct_central_square', to: 'rv_jct_south_hosp_c', roadName: 'Riverview Central Bridge Spine', roadType: 'main', halfWidth: 10 },
  { from: 'rv_jct_mid_college_e', to: 'rv_jct_south_ind_e', roadName: 'East College & Boatworks Avenue', roadType: 'main', halfWidth: 9 },
  { from: 'rv_jct_south_civic_w', to: 'rv_jct_south_hosp_c', roadName: 'South Civic & Hospital Boulevard', roadType: 'main', halfWidth: 9 },
  { from: 'rv_jct_south_hosp_c', to: 'rv_jct_south_ind_e', roadName: 'South Apartments & Workshops Boulevard', roadType: 'main', halfWidth: 9 },
  { from: 'rv_jct_north_res_w', to: 'rv_entry_apartments_n', roadName: 'Cedar Bank Residential Lane', roadType: 'residential' },
  { from: 'rv_jct_north_tourism_c', to: 'rv_entry_grand_hotel', roadName: 'Riverside Hotel Drive', roadType: 'residential' },
  { from: 'rv_jct_north_tourism_c', to: 'rv_entry_tourism_center', roadName: 'Boat Tour Pier Promenade', roadType: 'residential' },
  { from: 'rv_jct_north_park_e', to: 'rv_entry_park_pavilion', roadName: 'Riverbend Park Drive', roadType: 'residential' },
  { from: 'rv_jct_mid_town_w', to: 'rv_entry_town_hall', roadName: 'Town Hall Clock Spire Square', roadType: 'main' },
  { from: 'rv_jct_mid_town_w', to: 'rv_entry_general_store', roadName: 'Old Town Bookshop Lane', roadType: 'residential' },
  { from: 'rv_jct_central_square', to: 'rv_entry_bridgeside_arcade', roadName: 'Bridgeside Shopping Arcade', roadType: 'main' },
  { from: 'rv_jct_central_square', to: 'rv_entry_riverside_bistro', roadName: 'Willow Bend Terrace Walk', roadType: 'residential' },
  { from: 'rv_jct_mid_college_e', to: 'rv_entry_riverside_bistro', roadName: 'Willow Bend Terrace Walk', roadType: 'residential' },
  { from: 'rv_jct_mid_college_e', to: 'rv_entry_roastery_cafe', roadName: 'Old Mill Coffee Lane', roadType: 'residential' },
  { from: 'rv_jct_mid_college_e', to: 'rv_entry_college', roadName: 'Riverview College Quadrangle', roadType: 'main' },
  { from: 'rv_jct_mid_college_e', to: 'rv_entry_public_school', roadName: 'Riverview School Drop-Off Lane', roadType: 'residential' },
  { from: 'rv_jct_south_civic_w', to: 'rv_entry_police_fire', roadName: 'Public Safety Station Forecourt', roadType: 'main' },
  { from: 'rv_jct_south_hosp_c', to: 'rv_entry_general_hospital', roadName: 'Riverview Hospital Ambulance Drive', roadType: 'main' },
  { from: 'rv_jct_south_ind_e', to: 'rv_entry_logistics_warehouse', roadName: 'Timber & Storage Yard Drive', roadType: 'main' },
  { from: 'rv_entry_logistics_warehouse', to: 'rv_entry_craft_workshop', roadName: 'Boatworks & Auto Workshop Lane', roadType: 'main' },
  { from: 'rv_entry_park_pavilion', to: 'rv_footbridge_willow', roadName: 'Willow Sandbar Footbridge Trail', roadType: 'bridge', isBridge: true, walkingOnly: true },
  { from: 'rv_footbridge_willow', to: 'rv_entry_riverside_bistro', roadName: 'Willow Sandbar Footbridge Trail', roadType: 'bridge', isBridge: true, walkingOnly: true },
  { from: 'rv_entry_town_hall', to: 'rv_entry_general_store', roadName: 'Old Town Square Walk', roadType: 'residential' },
  { from: 'rv_entry_college', to: 'rv_entry_public_school', roadName: 'Academic Campus Green Drive', roadType: 'residential' },

  // Phase 18 Zenith Lake Lakeside Marina, Hydro Dam & Village Road Network
  { from: 'hwy_zenith_lake', to: 'zl_jct_central_village', roadName: 'Zenith Central Marina Spine', roadType: 'main', halfWidth: 10 },
  { from: 'zl_jct_north_dam_w', to: 'zl_jct_north_marina_c', roadName: 'Zenith Lakeside North Drive', roadType: 'main', halfWidth: 9 },
  { from: 'zl_jct_north_marina_c', to: 'zl_jct_north_sanctuary_e', roadName: 'Mirror Lake Eco-Pavilion Drive', roadType: 'main', halfWidth: 9 },
  { from: 'zl_jct_mid_campus_w', to: 'zl_jct_central_village', roadName: 'Lakeside Village Central Avenue', roadType: 'main', halfWidth: 9 },
  { from: 'zl_jct_central_village', to: 'zl_jct_mid_rowing_e', roadName: 'Grand Hotel & Rowing Bay Avenue', roadType: 'main', halfWidth: 9 },
  { from: 'zl_jct_south_rail_w', to: 'zl_jct_south_market_c', roadName: 'South Causeway & Market Boulevard', roadType: 'main', halfWidth: 9 },
  { from: 'zl_jct_south_market_c', to: 'zl_jct_south_villas_e', roadName: 'Mirror Villas & Pine Bluffs Boulevard', roadType: 'main', halfWidth: 9 },
  { from: 'zl_jct_outer_sw', to: 'zl_jct_outer_sc', roadName: 'South Rail & Amphitheater Road', roadType: 'main', halfWidth: 9 },
  { from: 'zl_jct_outer_sc', to: 'zl_jct_outer_se', roadName: 'Pine Bluffs Campground Road', roadType: 'main', halfWidth: 9 },
  { from: 'zl_jct_north_dam_w', to: 'zl_jct_mid_campus_w', roadName: 'Hydro Dam & Watershed Avenue', roadType: 'main', halfWidth: 9 },
  { from: 'zl_jct_mid_campus_w', to: 'zl_jct_south_rail_w', roadName: 'Hydro Dam & Watershed Avenue', roadType: 'main', halfWidth: 9 },
  { from: 'zl_jct_south_rail_w', to: 'zl_jct_outer_sw', roadName: 'Hydro Dam & Watershed Avenue', roadType: 'main', halfWidth: 9 },
  { from: 'zl_jct_north_marina_c', to: 'zl_jct_central_village', roadName: 'Zenith Central Marina Spine', roadType: 'main', halfWidth: 10 },
  { from: 'zl_jct_central_village', to: 'zl_jct_south_market_c', roadName: 'Zenith Central Marina Spine', roadType: 'main', halfWidth: 10 },
  { from: 'zl_jct_south_market_c', to: 'zl_jct_outer_sc', roadName: 'Zenith Central Marina Spine', roadType: 'main', halfWidth: 10 },
  { from: 'zl_jct_north_sanctuary_e', to: 'zl_jct_mid_rowing_e', roadName: 'Sanctuary & Rowing Bay Avenue', roadType: 'main', halfWidth: 9 },
  { from: 'zl_jct_mid_rowing_e', to: 'zl_jct_south_villas_e', roadName: 'Sanctuary & Rowing Bay Avenue', roadType: 'main', halfWidth: 9 },
  { from: 'zl_jct_south_villas_e', to: 'zl_jct_outer_se', roadName: 'Sanctuary & Rowing Bay Avenue', roadType: 'main', halfWidth: 9 },
  { from: 'zl_jct_north_dam_w', to: 'zl_entry_hydro_dam', roadName: 'Hydroelectric Powerhouse Access', roadType: 'main' },
  { from: 'zl_jct_north_dam_w', to: 'zl_entry_grand_marina', roadName: 'Grand Marina Slipway Drive', roadType: 'main' },
  { from: 'zl_jct_north_marina_c', to: 'zl_entry_grand_marina', roadName: 'Grand Marina Slipway Drive', roadType: 'main' },
  { from: 'zl_jct_north_marina_c', to: 'zl_entry_ferry_terminal', roadName: 'Scenic Ferry Terminal Plaza', roadType: 'main' },
  { from: 'zl_jct_north_marina_c', to: 'zl_entry_eco_pavilion', roadName: 'Mirror Lake Eco-Pavilion Approach', roadType: 'main' },
  { from: 'zl_jct_north_sanctuary_e', to: 'zl_entry_eco_pavilion', roadName: 'Mirror Lake Eco-Pavilion Approach', roadType: 'main' },
  { from: 'zl_jct_north_sanctuary_e', to: 'zl_entry_hydrology_lab', roadName: 'Freshwater Limnology Lab Lane', roadType: 'residential' },
  { from: 'zl_jct_mid_campus_w', to: 'zl_entry_water_institute', roadName: 'Watershed Research Drive', roadType: 'residential' },
  { from: 'zl_jct_mid_campus_w', to: 'zl_entry_lakeside_clinic', roadName: 'Lakeside Rescue Clinic Drive', roadType: 'main' },
  { from: 'zl_jct_central_village', to: 'zl_entry_civic_hall', roadName: 'Zenith Town Square', roadType: 'main' },
  { from: 'zl_jct_central_village', to: 'zl_entry_bistro_bakery', roadName: 'Harborview Bistro Walk', roadType: 'residential' },
  { from: 'zl_jct_central_village', to: 'zl_entry_grand_hotel', roadName: 'Grand Waterfront Resort Portico', roadType: 'main' },
  { from: 'zl_jct_mid_rowing_e', to: 'zl_entry_rowing_club', roadName: 'Regatta Boathouse Quay', roadType: 'residential' },
  { from: 'zl_jct_outer_sw', to: 'zl_entry_rail_station', roadName: 'Zenith South Express Rail Plaza', roadType: 'main' },
  { from: 'zl_jct_outer_sc', to: 'zl_entry_artisan_market', roadName: 'Artisan Market Courtyard', roadType: 'main' },
  { from: 'zl_jct_outer_sc', to: 'zl_entry_mirror_villa', roadName: 'Mirror Lake Villas Terrace', roadType: 'residential' },
  { from: 'zl_jct_outer_se', to: 'zl_entry_campground_lodge', roadName: 'Pine Bluffs Campground Spur', roadType: 'residential' },
  { from: 'zl_entry_ferry_terminal', to: 'zl_promenade_east', roadName: 'Northern Shoreline Boardwalk', roadType: 'residential', walkingOnly: true },

  // Phase 17 Frostpeak Mountains Alpine Pass, Stone Bridges & Summit Road Network
  { from: 'hwy_frostpeak', to: 'fp_jct_central_village', roadName: 'Frostpeak Alpine Central Spine', roadType: 'mountain', halfWidth: 10 },
  { from: 'fp_jct_central_village', to: 'fp_jct_west_rescue', roadName: 'Mountain Village & Cliff Rescue Road', roadType: 'mountain', halfWidth: 9 },
  { from: 'fp_jct_central_village', to: 'fp_jct_east_lake', roadName: 'Snowmelt River Stone Arch Bridge Road', roadType: 'mountain', halfWidth: 9, isBridge: true },
  { from: 'fp_jct_north_summit_w', to: 'fp_jct_north_resort_c', roadName: 'Frostpeak Summit Ridgeway', roadType: 'mountain', halfWidth: 9 },
  { from: 'fp_jct_north_resort_c', to: 'fp_jct_north_glacier_e', roadName: 'Glacier Ridge Arch Bridge Road', roadType: 'mountain', halfWidth: 9, isBridge: true },
  { from: 'fp_jct_south_pass_w', to: 'fp_jct_south_cablecar_c', roadName: 'Frostpeak Mountain Pass Highway', roadType: 'mountain', halfWidth: 9 },
  { from: 'fp_jct_south_cablecar_c', to: 'fp_jct_south_meadow_e', roadName: 'Pine Forest & Meadow Stone Bridge Road', roadType: 'mountain', halfWidth: 9, isBridge: true },
  { from: 'fp_jct_outer_sw', to: 'fp_jct_outer_sc', roadName: 'Southern Alpine Heritage Pass', roadType: 'mountain', halfWidth: 8 },
  { from: 'fp_jct_outer_sc', to: 'fp_jct_outer_se', roadName: 'Southern Snowmelt Arch Bridge Loop', roadType: 'mountain', halfWidth: 8, isBridge: true },
  { from: 'fp_jct_north_summit_w', to: 'fp_jct_west_rescue', roadName: 'Rocky Cliff Rescue Road', roadType: 'mountain', halfWidth: 9 },
  { from: 'fp_jct_west_rescue', to: 'fp_jct_south_pass_w', roadName: 'Rocky Cliff Rescue Road', roadType: 'mountain', halfWidth: 9 },
  { from: 'fp_jct_south_pass_w', to: 'fp_jct_outer_sw', roadName: 'Rocky Cliff Rescue Road', roadType: 'mountain', halfWidth: 9 },
  { from: 'fp_jct_north_resort_c', to: 'fp_jct_central_village', roadName: 'Frostpeak Alpine Central Spine', roadType: 'mountain', halfWidth: 10 },
  { from: 'fp_jct_central_village', to: 'fp_jct_south_cablecar_c', roadName: 'Frostpeak Alpine Central Spine', roadType: 'mountain', halfWidth: 10 },
  { from: 'fp_jct_south_cablecar_c', to: 'fp_jct_outer_sc', roadName: 'Frostpeak Alpine Central Spine', roadType: 'mountain', halfWidth: 10 },
  { from: 'fp_jct_north_glacier_e', to: 'fp_jct_east_lake', roadName: 'Glacial Lake & Ice Scenic Road', roadType: 'mountain', halfWidth: 9 },
  { from: 'fp_jct_east_lake', to: 'fp_jct_south_meadow_e', roadName: 'Glacial Lake & Meadow Scenic Road', roadType: 'mountain', halfWidth: 9 },
  { from: 'fp_jct_south_meadow_e', to: 'fp_jct_outer_se', roadName: 'Highland Meadow Scenic Road', roadType: 'mountain', halfWidth: 9 },
  { from: 'fp_jct_north_summit_w', to: 'fp_entry_summit_observatory', roadName: 'Summit Observatory Approach', roadType: 'mountain' },
  { from: 'fp_jct_north_summit_w', to: 'fp_entry_upper_cablecar', roadName: 'Upper Cable-Car Terrace Drive', roadType: 'mountain' },
  { from: 'fp_jct_north_resort_c', to: 'fp_entry_upper_cablecar', roadName: 'Upper Cable-Car Terrace Drive', roadType: 'mountain' },
  { from: 'fp_jct_north_resort_c', to: 'fp_entry_alpine_resort', roadName: 'Alpine Grand Resort Drive', roadType: 'mountain' },
  { from: 'fp_jct_north_glacier_e', to: 'fp_entry_glaciology_institute', roadName: 'Glaciology Institute Lane', roadType: 'mountain' },
  { from: 'fp_jct_north_glacier_e', to: 'fp_entry_ice_core_station', roadName: 'Ice Core Monitoring Track', roadType: 'mountain' },
  { from: 'fp_jct_west_rescue', to: 'fp_entry_ranger_rescue_hq', roadName: 'Alpine Rescue HQ Courtyard', roadType: 'mountain' },
  { from: 'fp_jct_west_rescue', to: 'fp_entry_mountain_clinic', roadName: 'Mountain Clinic Access', roadType: 'mountain' },
  { from: 'fp_jct_west_rescue', to: 'fp_entry_village_hall', roadName: 'Mountain Village Square', roadType: 'mountain' },
  { from: 'fp_jct_central_village', to: 'fp_entry_village_hall', roadName: 'Mountain Village Square', roadType: 'mountain' },
  { from: 'fp_jct_central_village', to: 'fp_entry_alpine_tavern', roadName: 'Hearthstone Tavern Lane', roadType: 'mountain' },
  { from: 'fp_jct_central_village', to: 'fp_entry_refuge_shelter', roadName: 'Mountain Valley Refuge Spur', roadType: 'mountain' },
  { from: 'fp_jct_east_lake', to: 'fp_entry_glacial_boathouse', roadName: 'Glacial Lake Boathouse Lane', roadType: 'mountain' },
  { from: 'fp_jct_south_pass_w', to: 'fp_entry_pass_depot', roadName: 'Snowplow Maintenance Depot Gate', roadType: 'mountain' },
  { from: 'fp_jct_outer_sw', to: 'fp_entry_heritage_center', roadName: 'Alpine Heritage Center Forecourt', roadType: 'mountain' },
  { from: 'fp_jct_south_cablecar_c', to: 'fp_entry_lower_cablecar', roadName: 'Lower Cable-Car & Ski Plaza', roadType: 'mountain' },
  { from: 'fp_jct_south_cablecar_c', to: 'fp_entry_mountain_outfitters', roadName: 'Pine Ridge Outfitters Spur', roadType: 'mountain' },
  { from: 'fp_jct_south_meadow_e', to: 'fp_entry_highland_meadow', roadName: 'Highland Meadow Overlook Trail', roadType: 'mountain' },

  // Phase 16 Evergreen Forest Forestry Roads, Timber Bridges & Trail Network
  { from: 'hwy_evergreen', to: 'ef_jct_central_meadow', roadName: 'Evergreen Forestry Central Spine', roadType: 'rural', halfWidth: 10 },
  { from: 'ef_jct_central_meadow', to: 'ef_jct_west_ranger', roadName: 'Central Wildflower Meadow Road', roadType: 'rural', halfWidth: 9 },
  { from: 'ef_jct_central_meadow', to: 'ef_jct_east_lake', roadName: 'Central Wildflower Meadow Bridge Road', roadType: 'rural', halfWidth: 9, isBridge: true },
  { from: 'ef_jct_north_lookout_w', to: 'ef_jct_north_grove_c', roadName: 'Northern Timberline Forestry Road', roadType: 'rural', halfWidth: 9 },
  { from: 'ef_jct_north_grove_c', to: 'ef_jct_north_pine_e', roadName: 'Northern Timberline Bridge Road', roadType: 'rural', halfWidth: 9, isBridge: true },
  { from: 'ef_jct_south_research_w', to: 'ef_jct_south_camp_c', roadName: 'Campground & Research Avenue', roadType: 'rural', halfWidth: 9 },
  { from: 'ef_jct_south_camp_c', to: 'ef_jct_south_wetland_e', roadName: 'River Valley & Wetland Bridge Road', roadType: 'rural', halfWidth: 9, isBridge: true },
  { from: 'ef_jct_outer_sw', to: 'ef_jct_outer_sc', roadName: 'Southern Sanctuary Forest Loop', roadType: 'rural', halfWidth: 8 },
  { from: 'ef_jct_outer_sc', to: 'ef_jct_outer_se', roadName: 'Southern Sanctuary Bridge Loop', roadType: 'rural', halfWidth: 8, isBridge: true },
  { from: 'ef_jct_north_lookout_w', to: 'ef_jct_west_ranger', roadName: 'Ranger Protection Forestry Road', roadType: 'rural', halfWidth: 9 },
  { from: 'ef_jct_west_ranger', to: 'ef_jct_south_research_w', roadName: 'Ranger Protection Forestry Road', roadType: 'rural', halfWidth: 9 },
  { from: 'ef_jct_south_research_w', to: 'ef_jct_outer_sw', roadName: 'Ranger Protection Forestry Road', roadType: 'rural', halfWidth: 9 },
  { from: 'ef_jct_north_grove_c', to: 'ef_jct_central_meadow', roadName: 'Evergreen Forestry Central Spine', roadType: 'rural', halfWidth: 10 },
  { from: 'ef_jct_central_meadow', to: 'ef_jct_south_camp_c', roadName: 'Evergreen Forestry Central Spine', roadType: 'rural', halfWidth: 10 },
  { from: 'ef_jct_south_camp_c', to: 'ef_jct_outer_sc', roadName: 'Evergreen Forestry Central Spine', roadType: 'rural', halfWidth: 10 },
  { from: 'ef_jct_north_pine_e', to: 'ef_jct_east_lake', roadName: 'Woodland Lake & Marsh Trailway', roadType: 'rural', halfWidth: 9 },
  { from: 'ef_jct_east_lake', to: 'ef_jct_south_wetland_e', roadName: 'Woodland Lake & Marsh Trailway', roadType: 'rural', halfWidth: 9 },
  { from: 'ef_jct_south_wetland_e', to: 'ef_jct_outer_se', roadName: 'Woodland Lake & Marsh Trailway', roadType: 'rural', halfWidth: 9 },
  { from: 'ef_jct_north_lookout_w', to: 'ef_entry_fire_monitoring', roadName: 'Fire Lookout Station Access', roadType: 'rural' },
  { from: 'ef_jct_north_lookout_w', to: 'ef_entry_ancient_grove', roadName: 'Ancient Grove Sanctuary Lane', roadType: 'rural' },
  { from: 'ef_jct_north_grove_c', to: 'ef_entry_ancient_grove', roadName: 'Ancient Grove Sanctuary Lane', roadType: 'rural' },
  { from: 'ef_jct_north_grove_c', to: 'ef_entry_pine_lodge', roadName: 'Pine Ridge Lodge Drive', roadType: 'rural' },
  { from: 'ef_jct_north_pine_e', to: 'ef_entry_maintenance_depot', roadName: 'Forestry Depot Service Lane', roadType: 'rural' },
  { from: 'ef_jct_north_pine_e', to: 'ef_entry_botanical_conservatory', roadName: 'Botanical Conservatory Drive', roadType: 'rural' },
  { from: 'ef_jct_west_ranger', to: 'ef_entry_ranger_hq', roadName: 'Ranger HQ Courtyard', roadType: 'rural' },
  { from: 'ef_jct_west_ranger', to: 'ef_entry_admin_office', roadName: 'Forest Admin Courtyard', roadType: 'rural' },
  { from: 'ef_jct_west_ranger', to: 'ef_entry_visitor_center', roadName: 'Visitor Center Meadow Drive', roadType: 'rural' },
  { from: 'ef_jct_central_meadow', to: 'ef_entry_visitor_center', roadName: 'Visitor Center Meadow Drive', roadType: 'rural' },
  { from: 'ef_jct_central_meadow', to: 'ef_entry_trail_info', roadName: 'Meadow Trailhead Loop', roadType: 'rural' },
  { from: 'ef_jct_central_meadow', to: 'ef_entry_emergency_shelter', roadName: 'River Valley Shelter Lane', roadType: 'rural' },
  { from: 'ef_jct_east_lake', to: 'ef_entry_lakeside_boathouse', roadName: 'Woodland Lake Boathouse Drive', roadType: 'rural' },
  { from: 'ef_jct_south_research_w', to: 'ef_entry_research_lab', roadName: 'Forest Ecology Lab Access', roadType: 'rural' },
  { from: 'ef_jct_outer_sw', to: 'ef_entry_education_center', roadName: 'Tree Nursery & Education Road', roadType: 'rural' },
  { from: 'ef_jct_south_camp_c', to: 'ef_entry_campground_lodge', roadName: 'Timberline Campground Entry', roadType: 'rural' },
  { from: 'ef_jct_south_camp_c', to: 'ef_entry_wildlife_cabin', roadName: 'Wildlife Observation Lane', roadType: 'rural' },
  { from: 'ef_jct_south_wetland_e', to: 'ef_entry_wetland_boardwalk', roadName: 'Wetland Marsh Boardwalk Trail', roadType: 'rural' },

  // Phase 15 Paradise Beach Coastal Resort, Boardwalk & Marina Road Network
  { from: 'hwy_paradise', to: 'pb_jct_central_blvd', roadName: 'Paradise Boulevard', roadType: 'main', halfWidth: 10 },
  { from: 'pb_jct_central_blvd', to: 'pb_jct_west_villas', roadName: 'Paradise Central Pier Avenue', roadType: 'main', halfWidth: 10 },
  { from: 'pb_jct_central_blvd', to: 'pb_jct_east_boardwalk', roadName: 'Paradise Central Pier Avenue', roadType: 'main', halfWidth: 10 },
  { from: 'pb_jct_north_sunset_w', to: 'pb_jct_north_resort_c', roadName: 'Sunset Headland & Resort North Drive', roadType: 'main', halfWidth: 9 },
  { from: 'pb_jct_north_resort_c', to: 'pb_jct_north_hotel_e', roadName: 'Sunset Headland & Resort North Drive', roadType: 'main', halfWidth: 9 },
  { from: 'pb_jct_south_conserv_w', to: 'pb_jct_south_camp_c', roadName: 'Coral Cove & Yacht Marina Boulevard', roadType: 'main', halfWidth: 9 },
  { from: 'pb_jct_south_camp_c', to: 'pb_jct_south_marina_e', roadName: 'Coral Cove & Yacht Marina Boulevard', roadType: 'main', halfWidth: 9 },
  { from: 'pb_jct_dunes_sw', to: 'pb_jct_dunes_sc', roadName: 'South Dunes & Coastal Camping Road', roadType: 'main', halfWidth: 9 },
  { from: 'pb_jct_dunes_sc', to: 'pb_jct_dunes_se', roadName: 'South Dunes & Coastal Camping Road', roadType: 'main', halfWidth: 9 },
  { from: 'pb_jct_north_sunset_w', to: 'pb_jct_west_villas', roadName: 'Lagoon Conservation & Villas Way', roadType: 'main', halfWidth: 9 },
  { from: 'pb_jct_west_villas', to: 'pb_jct_south_conserv_w', roadName: 'Lagoon Conservation & Villas Way', roadType: 'main', halfWidth: 9 },
  { from: 'pb_jct_south_conserv_w', to: 'pb_jct_dunes_sw', roadName: 'Lagoon Conservation & Villas Way', roadType: 'main', halfWidth: 9 },
  { from: 'pb_jct_north_resort_c', to: 'pb_jct_central_blvd', roadName: 'Paradise Boulevard', roadType: 'main', halfWidth: 10 },
  { from: 'pb_jct_central_blvd', to: 'pb_jct_south_camp_c', roadName: 'Paradise Boulevard', roadType: 'main', halfWidth: 10 },
  { from: 'pb_jct_south_camp_c', to: 'pb_jct_dunes_sc', roadName: 'Paradise Boulevard', roadType: 'main', halfWidth: 10 },
  { from: 'pb_jct_north_hotel_e', to: 'pb_jct_east_boardwalk', roadName: 'Oceanfront Boardwalk Promenade', roadType: 'main', halfWidth: 9 },
  { from: 'pb_jct_east_boardwalk', to: 'pb_jct_south_marina_e', roadName: 'Oceanfront Boardwalk Promenade', roadType: 'main', halfWidth: 9 },
  { from: 'pb_jct_south_marina_e', to: 'pb_jct_dunes_se', roadName: 'Oceanfront Boardwalk Promenade', roadType: 'main', halfWidth: 9 },
  { from: 'pb_jct_north_sunset_w', to: 'pb_entry_sunset_pavilion', roadName: 'Horizon Point Overlook Drive', roadType: 'residential' },
  { from: 'pb_jct_north_sunset_w', to: 'pb_entry_aurelia_resort', roadName: 'Aurelia Grand Resort Drive', roadType: 'main' },
  { from: 'pb_jct_north_resort_c', to: 'pb_entry_aurelia_resort', roadName: 'Aurelia Grand Resort Drive', roadType: 'main' },
  { from: 'pb_jct_north_resort_c', to: 'pb_entry_coral_hotel', roadName: 'Coral Crest Hotel Approach', roadType: 'main' },
  { from: 'pb_jct_north_hotel_e', to: 'pb_entry_palm_resort', roadName: 'Palm Horizon Resort Drive', roadType: 'main' },
  { from: 'pb_jct_north_hotel_e', to: 'pb_entry_lifeguard_hq', roadName: 'North Beach Boardwalk', roadType: 'main' },
  { from: 'pb_jct_west_villas', to: 'pb_entry_seabreeze_villa', roadName: 'SeaBreeze Villa Lane', roadType: 'residential' },
  { from: 'pb_jct_west_villas', to: 'pb_entry_suncoast_galleria', roadName: 'Suncoast Shopping Promenade', roadType: 'main' },
  { from: 'pb_jct_central_blvd', to: 'pb_entry_suncoast_galleria', roadName: 'Suncoast Shopping Promenade', roadType: 'main' },
  { from: 'pb_jct_central_blvd', to: 'pb_entry_resort_market', roadName: 'Resort Market Plaza', roadType: 'main' },
  { from: 'pb_jct_central_blvd', to: 'pb_entry_blue_marlin', roadName: 'Beachfront Dining Row', roadType: 'main' },
  { from: 'pb_jct_central_blvd', to: 'pb_entry_solis_cafe', roadName: 'Beachfront Dining Row', roadType: 'main' },
  { from: 'pb_jct_east_boardwalk', to: 'pb_entry_reef_rider', roadName: 'Water Sports Boardwalk', roadType: 'main' },
  { from: 'pb_jct_east_boardwalk', to: 'pb_entry_marina_yacht_club', roadName: 'Yacht Marina Quay', roadType: 'main' },
  { from: 'pb_jct_south_conserv_w', to: 'pb_entry_marine_conservation', roadName: 'Marine Sanctuary Drive', roadType: 'residential' },
  { from: 'pb_jct_south_camp_c', to: 'pb_entry_starlight_camp', roadName: 'Starlight Dunes Camp Lane', roadType: 'residential' },
  { from: 'pb_jct_south_camp_c', to: 'pb_entry_mirage_club', roadName: 'Mirage Beach Club Approach', roadType: 'main' },
  { from: 'pb_jct_south_marina_e', to: 'pb_entry_marina_fuel', roadName: 'Marina Service Pier Lane', roadType: 'main' },

  // Phase 14 Ironridge Industrial Zone Heavy Freight Road Network & Railway Crossings
  { from: 'hwy_ironridge', to: 'ir_jct_central_spine', roadName: 'Ironridge Central Intermodal Spine', roadType: 'main', halfWidth: 10 },
  { from: 'ir_jct_central_spine', to: 'ir_jct_west_logistics', roadName: 'Central Ironridge Logistics Boulevard', roadType: 'main', halfWidth: 10 },
  { from: 'ir_jct_central_spine', to: 'ir_rail_crossing_center', roadName: 'Central Ironridge Logistics Boulevard', roadType: 'main', halfWidth: 10 },
  { from: 'ir_rail_crossing_center', to: 'ir_jct_east_warehouse', roadName: 'Central Ironridge Logistics Boulevard', roadType: 'main', halfWidth: 10 },
  { from: 'ir_jct_north_foundry_w', to: 'ir_jct_north_steel_c', roadName: 'North Foundry & Steelworks Freight Corridor', roadType: 'main', halfWidth: 9 },
  { from: 'ir_jct_north_steel_c', to: 'ir_rail_crossing_north', roadName: 'North Foundry & Steelworks Freight Corridor', roadType: 'main', halfWidth: 9 },
  { from: 'ir_rail_crossing_north', to: 'ir_jct_north_auto_e', roadName: 'North Foundry & Steelworks Freight Corridor', roadType: 'main', halfWidth: 9 },
  { from: 'ir_jct_south_rd_w', to: 'ir_jct_south_admin_c', roadName: 'South Utilities & R&D Freight Avenue', roadType: 'main', halfWidth: 9 },
  { from: 'ir_jct_south_admin_c', to: 'ir_rail_crossing_south', roadName: 'South Utilities & R&D Freight Avenue', roadType: 'main', halfWidth: 9 },
  { from: 'ir_rail_crossing_south', to: 'ir_jct_south_maint_e', roadName: 'South Utilities & R&D Freight Avenue', roadType: 'main', halfWidth: 9 },
  { from: 'ir_jct_north_foundry_w', to: 'ir_jct_west_logistics', roadName: 'West Engineering & Heavy Manufacturing Haul Road', roadType: 'main', halfWidth: 9 },
  { from: 'ir_jct_west_logistics', to: 'ir_jct_south_rd_w', roadName: 'West Engineering & Heavy Manufacturing Haul Road', roadType: 'main', halfWidth: 9 },
  { from: 'ir_jct_north_steel_c', to: 'ir_jct_central_spine', roadName: 'Central I-95 Industrial Spine', roadType: 'main', halfWidth: 10 },
  { from: 'ir_jct_central_spine', to: 'ir_jct_south_admin_c', roadName: 'Central I-95 Industrial Spine', roadType: 'main', halfWidth: 10 },
  { from: 'ir_jct_north_auto_e', to: 'ir_jct_east_warehouse', roadName: 'East Warehouse & Maintenance Haul Road', roadType: 'main', halfWidth: 9 },
  { from: 'ir_jct_east_warehouse', to: 'ir_jct_south_maint_e', roadName: 'East Warehouse & Maintenance Haul Road', roadType: 'main', halfWidth: 9 },
  { from: 'ir_jct_north_foundry_w', to: 'ir_entry_titan_foundry', roadName: 'Titan Foundry Truck Access Road', roadType: 'main' },
  { from: 'ir_jct_north_foundry_w', to: 'ir_entry_light_mfg', roadName: 'Precision Light Works Access Road', roadType: 'main' },
  { from: 'ir_jct_north_steel_c', to: 'ir_entry_light_mfg', roadName: 'Precision Light Works Access Road', roadType: 'main' },
  { from: 'ir_rail_crossing_north', to: 'ir_entry_vulcan_steel', roadName: 'Vulcan Steelworks Blast Furnace Lane', roadType: 'main' },
  { from: 'ir_jct_north_auto_e', to: 'ir_entry_vulcan_steel', roadName: 'Vulcan Steelworks Blast Furnace Lane', roadType: 'main' },
  { from: 'ir_jct_north_auto_e', to: 'ir_entry_apex_auto', roadName: 'Apex Automotive Assembly Haul Drive', roadType: 'main' },
  { from: 'ir_jct_west_logistics', to: 'ir_entry_vanguard_eng', roadName: 'Vanguard Engineering Yard Lane', roadType: 'main' },
  { from: 'ir_jct_west_logistics', to: 'ir_entry_meridian_dist', roadName: 'Meridian Cross-Dock Freight Lane', roadType: 'main' },
  { from: 'ir_jct_central_spine', to: 'ir_entry_meridian_dist', roadName: 'Meridian Cross-Dock Freight Lane', roadType: 'main' },
  { from: 'ir_rail_crossing_center', to: 'ir_entry_rail_terminal', roadName: 'Intermodal Railway Terminal Approach', roadType: 'main' },
  { from: 'ir_rail_crossing_center', to: 'ir_entry_gantry_yard', roadName: 'Gantry Crane Service Lane', roadType: 'main' },
  { from: 'ir_jct_east_warehouse', to: 'ir_entry_rail_terminal', roadName: 'Intermodal Railway Terminal Approach', roadType: 'main' },
  { from: 'ir_jct_east_warehouse', to: 'ir_entry_atlas_warehouse', roadName: 'Atlas Warehouse Loading Dock Drive', roadType: 'main' },
  { from: 'ir_jct_south_rd_w', to: 'ir_entry_research_lab', roadName: 'Northern Research Park Access Drive', roadType: 'main' },
  { from: 'ir_jct_south_rd_w', to: 'ir_entry_admin_hq', roadName: 'Industrial Administration Way', roadType: 'main' },
  { from: 'ir_jct_south_admin_c', to: 'ir_entry_admin_hq', roadName: 'Industrial Administration Way', roadType: 'main' },
  { from: 'ir_jct_south_admin_c', to: 'ir_entry_worker_canteen', roadName: 'Worker Canteen & Safety Drive', roadType: 'main' },
  { from: 'ir_entry_worker_canteen', to: 'ir_entry_weigh_station', roadName: 'Weigh Station Inspection Approach', roadType: 'main' },
  { from: 'ir_rail_crossing_south', to: 'ir_entry_power_substation', roadName: 'Grid Substation Service Road', roadType: 'main' },
  { from: 'ir_entry_power_substation', to: 'ir_entry_water_treatment', roadName: 'Water Treatment & Recycling Lane', roadType: 'main' },
  { from: 'ir_jct_south_maint_e', to: 'ir_entry_maint_garage', roadName: 'Heavy Fleet Maintenance Bay Drive', roadType: 'main' },

  // Phase 13 Sunridge Hills Suburban Street Grid, Roundabout & Willow Creek Bridge
  { from: 'sr_amphitheatre', to: 'sr_amphitheatre_entry', roadName: 'Sunridge Amphitheatre Access Drive', roadType: 'residential' },
  { from: 'hwy_sunridge', to: 'sr_city_roundabout_north', roadName: 'Sunridge Community Roundabout', roadType: 'main' },
  { from: 'hwy_sunridge', to: 'sr_city_roundabout_south', roadName: 'Sunridge Community Roundabout', roadType: 'main' },
  { from: 'hwy_sunridge', to: 'sr_city_roundabout_west', roadName: 'Sunridge Community Roundabout', roadType: 'main' },
  { from: 'hwy_sunridge', to: 'sr_city_roundabout_east', roadName: 'Sunridge Community Roundabout', roadType: 'main' },
  { from: 'sr_city_roundabout_north', to: 'sr_city_roundabout_east', roadName: 'Sunridge Community Roundabout', roadType: 'main' },
  { from: 'sr_city_roundabout_east', to: 'sr_city_roundabout_south', roadName: 'Sunridge Community Roundabout', roadType: 'main' },
  { from: 'sr_city_roundabout_south', to: 'sr_city_roundabout_west', roadName: 'Sunridge Community Roundabout', roadType: 'main' },
  { from: 'sr_city_roundabout_west', to: 'sr_city_roundabout_north', roadName: 'Sunridge Community Roundabout', roadType: 'main' },
  { from: 'sr_city_roundabout_west', to: 'sr_city_market_entry', roadName: 'Sunridge Main Shopping Street', roadType: 'main' },
  { from: 'sr_city_market_entry', to: 'sr_city_maple_west', roadName: 'Sunridge Main Shopping Street West', roadType: 'main' },
  { from: 'sr_city_maple_west', to: 'sr_city_academy_entry', roadName: 'Sunridge Academy Boulevard', roadType: 'residential' },
  { from: 'sr_city_roundabout_east', to: 'sr_city_bistro_entry', roadName: 'Sunridge Main Shopping Street East', roadType: 'main' },
  { from: 'sr_city_bistro_entry', to: 'sr_city_oakwood_east', roadName: 'Sunridge Main Shopping Street East', roadType: 'main' },
  { from: 'sr_city_oakwood_east', to: 'sr_city_creek_bridge', roadName: 'Willow Creek Stone Arch Bridge', roadType: 'bridge', isBridge: true },
  { from: 'sr_city_creek_bridge', to: 'sr_city_apartments_entry', roadName: 'Oakwood Terrace Avenue', roadType: 'residential' },
  { from: 'sr_city_roundabout_north', to: 'sr_city_ridge_north', roadName: 'Central Sunridge Parkway North', roadType: 'main' },
  { from: 'sr_city_ridge_north', to: 'sr_city_solaris_entry', roadName: 'Solaris Villa Terrace Drive', roadType: 'residential' },
  { from: 'sr_city_ridge_north', to: 'sr_city_crestview_nw', roadName: 'Crestview Ridge Road West', roadType: 'residential' },
  { from: 'sr_city_crestview_nw', to: 'sr_city_crestview_entry', roadName: 'Crestview Hillside Overlook Lane', roadType: 'residential' },
  { from: 'sr_city_ridge_north', to: 'sr_city_fuel_entry', roadName: 'Crestview Ridge Road East', roadType: 'main' },
  { from: 'sr_city_fuel_entry', to: 'sr_city_affordable_ne', roadName: 'Crestview Ridge Road East', roadType: 'main' },
  { from: 'sr_city_affordable_ne', to: 'sr_city_clinic_entry', roadName: 'Cedar Grove Civic Way', roadType: 'residential' },
  { from: 'sr_city_clinic_entry', to: 'sr_city_safety_entry', roadName: 'Cedar Grove Civic Way East', roadType: 'residential' },
  { from: 'sr_city_clinic_entry', to: 'sr_city_duplex_entry', roadName: 'Cedar Grove Residential Lane', roadType: 'residential' },
  { from: 'sr_city_maple_west', to: 'sr_city_maple_house_entry', roadName: 'Maple Family Avenue North', roadType: 'residential' },
  { from: 'sr_city_maple_house_entry', to: 'sr_city_crestview_nw', roadName: 'Maple Family Avenue North', roadType: 'residential' },
  { from: 'sr_city_maple_west', to: 'sr_city_gated_sw', roadName: 'Maple Family Avenue South', roadType: 'residential' },
  { from: 'sr_city_gated_sw', to: 'sr_city_mansion_entry', roadName: 'Oakridge Gated Estate Drive', roadType: 'residential' },
  { from: 'sr_city_roundabout_south', to: 'sr_city_community_entry', roadName: 'Community Park Avenue', roadType: 'residential' },
  { from: 'sr_city_community_entry', to: 'sr_city_park_south', roadName: 'Community Park Avenue South', roadType: 'residential' },
  { from: 'sr_city_park_south', to: 'sr_city_gated_sw', roadName: 'South Park Lane West', roadType: 'residential' },
  { from: 'sr_city_park_south', to: 'sr_city_farmhouse_entry', roadName: 'Countryside Meadow Lane', roadType: 'rural' },
  { from: 'sr_city_park_south', to: 'sr_city_countryside_se', roadName: 'South Park Lane East', roadType: 'residential' },
  { from: 'sr_city_oakwood_east', to: 'sr_city_creek_home_entry', roadName: 'Willow Creek Riverside Drive', roadType: 'residential' },
  { from: 'sr_city_creek_home_entry', to: 'sr_city_countryside_se', roadName: 'Willow Creek Riverside Drive South', roadType: 'residential' },
  { from: 'sr_city_oakwood_east', to: 'sr_city_affordable_ne', roadName: 'Oakwood Avenue North', roadType: 'residential' },
  // Phase 12 Metrovale City Internal Avenue, Roundabout, Flyover & Underpass Grid
  { from: 'hwy_metrovale', to: 'mv_city_roundabout_north', roadName: 'Sovereign Central Roundabout', roadType: 'main' },
  { from: 'hwy_metrovale', to: 'mv_city_roundabout_south', roadName: 'Sovereign Central Roundabout', roadType: 'main' },
  { from: 'hwy_metrovale', to: 'mv_city_roundabout_west', roadName: 'Sovereign Central Roundabout', roadType: 'main' },
  { from: 'hwy_metrovale', to: 'mv_city_roundabout_east', roadName: 'Sovereign Central Roundabout', roadType: 'main' },
  { from: 'mv_city_roundabout_north', to: 'mv_city_roundabout_east', roadName: 'Sovereign Central Roundabout', roadType: 'main' },
  { from: 'mv_city_roundabout_east', to: 'mv_city_roundabout_south', roadName: 'Sovereign Central Roundabout', roadType: 'main' },
  { from: 'mv_city_roundabout_south', to: 'mv_city_roundabout_west', roadName: 'Sovereign Central Roundabout', roadType: 'main' },
  { from: 'mv_city_roundabout_west', to: 'mv_city_roundabout_north', roadName: 'Sovereign Central Roundabout', roadType: 'main' },
  { from: 'mv_city_roundabout_west', to: 'mv_city_bank_entry', roadName: 'Sovereign Financial Blvd West', roadType: 'main' },
  { from: 'mv_city_bank_entry', to: 'mv_city_galleria_entry', roadName: 'Sovereign Galleria Crosswalk', roadType: 'main' },
  { from: 'mv_city_bank_entry', to: 'mv_city_fin_west', roadName: 'Sovereign Financial Blvd West', roadType: 'main' },
  { from: 'mv_city_roundabout_east', to: 'mv_city_aethelgard_entry', roadName: 'Sovereign Financial Blvd East', roadType: 'main' },
  { from: 'mv_city_aethelgard_entry', to: 'mv_city_corp_east', roadName: 'Sovereign Financial Blvd East', roadType: 'main' },
  { from: 'mv_city_roundabout_north', to: 'mv_city_park_north', roadName: 'Metrovale Central Meridian North', roadType: 'main' },
  { from: 'mv_city_roundabout_south', to: 'mv_city_underpass_portal', roadName: 'Metrovale Central Meridian South', roadType: 'tunnel', isTunnel: true },
  { from: 'mv_city_underpass_portal', to: 'mv_city_civic_south', roadName: 'Metrovale Civic Underpass', roadType: 'tunnel', isTunnel: true },
  { from: 'mv_city_park_north', to: 'mv_city_std_res_nw', roadName: 'Centennial Park Avenue West', roadType: 'residential' },
  { from: 'mv_city_park_north', to: 'mv_city_lux_res_ne', roadName: 'Centennial Park Avenue East', roadType: 'residential' },
  { from: 'mv_city_std_res_nw', to: 'mv_city_flyover_span', roadName: 'Metrovale Orbital Flyover Ramp', roadType: 'bridge', isBridge: true },
  { from: 'mv_city_flyover_span', to: 'mv_city_lux_res_ne', roadName: 'Metrovale Orbital Flyover Span', roadType: 'bridge', isBridge: true },
  { from: 'mv_city_fin_west', to: 'mv_city_tech_entry', roadName: 'Innovation West Parkway', roadType: 'main' },
  { from: 'mv_city_tech_entry', to: 'mv_city_poly_entry', roadName: 'Innovation West Parkway North', roadType: 'main' },
  { from: 'mv_city_poly_entry', to: 'mv_city_std_res_nw', roadName: 'Innovation West Parkway North', roadType: 'main' },
  { from: 'mv_city_fin_west', to: 'mv_city_ind_sw', roadName: 'Innovation West Parkway South', roadType: 'main' },
  { from: 'mv_city_corp_east', to: 'mv_city_transit_entry', roadName: 'Grand Transit Avenue North', roadType: 'main' },
  { from: 'mv_city_transit_entry', to: 'mv_city_lux_res_ne', roadName: 'Grand Transit Avenue North', roadType: 'main' },
  { from: 'mv_city_corp_east', to: 'mv_city_hotel_entry', roadName: 'Grand Transit & Marina Avenue', roadType: 'main' },
  { from: 'mv_city_hotel_entry', to: 'mv_city_marina_se', roadName: 'Grand Transit & Marina Avenue', roadType: 'main' },
  { from: 'mv_city_civic_south', to: 'mv_city_police_entry', roadName: 'Civic & Judiciary Way', roadType: 'main' },
  { from: 'mv_city_police_entry', to: 'mv_city_court_entry', roadName: 'Civic & Judiciary Way West', roadType: 'main' },
  { from: 'mv_city_court_entry', to: 'mv_city_ind_sw', roadName: 'Civic & Judiciary Way West', roadType: 'main' },
  { from: 'mv_city_police_entry', to: 'mv_city_medical_entry', roadName: 'Civic & Judiciary Way East', roadType: 'main' },
  { from: 'mv_city_medical_entry', to: 'mv_city_marina_se', roadName: 'Civic & Judiciary Way East', roadType: 'main' },
  { from: 'mv_city_marina_se', to: 'mv_city_bistro_entry', roadName: 'Metrovale Marina Promenade Drive', roadType: 'residential' },
  // Local Vice Bay Grid (Main, Residential, Bridge, Tunnel)
  { from: 'mv_east_station', to: 'mv_north_hub', roadName: 'Metrovale Financial Blvd', roadType: 'main' },
  { from: 'mv_east_station', to: 'mv_industrial_yard', roadName: 'Industrial Freight Corridor', roadType: 'main' },
  { from: 'mv_west_junction', to: 'mv_north_hub', roadName: 'Metrovale Viaduct', roadType: 'highway' },
  { from: 'mv_north_hub', to: 'i95_bridge_span', roadName: 'I-95 Causeway Bridge', roadType: 'bridge', isBridge: true },
  { from: 'i95_bridge_span', to: 'vb_police_entry', roadName: 'I-95 Causeway South', roadType: 'bridge', isBridge: true },
  { from: 'vb_police_entry', to: 'vb_north_cross', roadName: 'Ocean Drive Civic North', roadType: 'main' },

  { from: 'mv_industrial_yard', to: 'ef_frontier_cross', roadName: 'Frontier Highway East', roadType: 'highway' },
  { from: 'ef_frontier_cross', to: 'ef_coastal_strip', roadName: 'Frontier Airstrip Road', roadType: 'main' },
  { from: 'ef_frontier_cross', to: 'vb_north_cross', roadName: 'East Cross Highway', roadType: 'main' },
  { from: 'ef_coastal_strip', to: 'vb_beach_gate', roadName: 'East Coast Scenic Route', roadType: 'main' },

  { from: 'mv_west_junction', to: 'np_mirror_lake', roadName: 'Northpoint Ridge Highway', roadType: 'mountain' },
  { from: 'np_mirror_lake', to: 'np_timberline_tunnel', roadName: 'Timberline Tunnel Pass', roadType: 'tunnel', isTunnel: true },
  { from: 'np_timberline_tunnel', to: 'np_emerald_ridge', roadName: 'Timberline Tunnel Exit', roadType: 'tunnel', isTunnel: true },
  { from: 'np_emerald_ridge', to: 'vb_north_cross', roadName: 'North Cross Boulevard', roadType: 'main' },
  { from: 'np_emerald_ridge', to: 'vb_hospital_entry', roadName: 'Medical Center Access Lane', roadType: 'residential' },
  { from: 'vb_hospital_entry', to: 'vb_police_entry', roadName: 'North Civic Service Road', roadType: 'residential' },
  { from: 'np_emerald_ridge', to: 'vb_west_central', roadName: 'Coastal Route 1 North', roadType: 'main' },

  { from: 'vb_north_cross', to: 'vb_central_hub', roadName: 'Ocean Drive North', roadType: 'main' },
  { from: 'vb_north_cross', to: 'vb_apex_entry', roadName: 'Apex Showroom Access Road', roadType: 'residential' },
  { from: 'vb_apex_entry', to: 'vb_central_hub', roadName: 'Ocean Drive Service Lane', roadType: 'residential' },
  { from: 'vb_north_cross', to: 'vb_veridian_entry', roadName: 'Veridian Lofts Access Lane', roadType: 'residential' },
  { from: 'vb_veridian_entry', to: 'vb_west_central', roadName: 'Veridian West Connector', roadType: 'residential' },
  { from: 'vb_west_central', to: 'vb_aethelgard_south', roadName: 'Central Plaza Boulevard', roadType: 'main' },
  { from: 'vb_aethelgard_south', to: 'vb_central_hub', roadName: 'Aethelgard Plaza Approach', roadType: 'residential' },
  { from: 'vb_west_central', to: 'vb_central_hub', roadName: 'Central Cross Boulevard', roadType: 'main' },
  { from: 'vb_central_hub', to: 'vb_spawn_promenade', roadName: 'Ocean Drive Promenade', roadType: 'main' },
  { from: 'vb_central_hub', to: 'vb_park_plaza', roadName: 'Bayview Botanical Park Walk', roadType: 'residential' },
  { from: 'vb_park_plaza', to: 'vb_beach_gate', roadName: 'Botanical Beachfront Path', roadType: 'residential' },
  { from: 'vb_spawn_promenade', to: 'vb_south_cross', roadName: 'Ocean Drive South', roadType: 'main' },
  { from: 'vb_west_central', to: 'vb_coral_entry', roadName: 'Coral Galleria Access Lane', roadType: 'residential' },
  { from: 'vb_coral_entry', to: 'vb_south_cross', roadName: 'Grand Hotel Connector', roadType: 'residential' },
  { from: 'vb_central_hub', to: 'vb_beach_gate', roadName: 'Marina Bay Boulevard', roadType: 'main' },
  { from: 'vb_beach_gate', to: 'vb_marina_pier', roadName: 'Marina Pier Boardwalk', roadType: 'residential', walkingOnly: true },
  { from: 'vb_south_cross', to: 'vb_bank_solstice', roadName: 'Harbour Financial Avenue', roadType: 'main' },
  { from: 'vb_bank_solstice', to: 'vb_harbour_south', roadName: 'Harbour Trade Avenue', roadType: 'main' },
  { from: 'vb_south_cross', to: 'vb_fire_entry', roadName: 'Fire Station Response Lane', roadType: 'residential' },
  { from: 'vb_fire_entry', to: 'sr_east_junction', roadName: 'South Civic West Connector', roadType: 'residential' },
  { from: 'vb_harbour_south', to: 'vb_parking_garage_entry', roadName: 'Underground Garage Access Ramp', roadType: 'residential' },

  // Phase 11 Vice Bay Expanded District Road Connections
  { from: 'vb_harbour_south', to: 'vb_civic_plaza_hub', roadName: 'Ocean Drive Civic Extension', roadType: 'main' },
  { from: 'vb_parking_garage_entry', to: 'vb_harbour_customs_entry', roadName: 'Harbour Service Lane', roadType: 'residential' },
  { from: 'vb_civic_plaza_hub', to: 'vb_city_hall_entry', roadName: 'Civic Center Plaza Walk', roadType: 'residential' },
  { from: 'vb_city_hall_entry', to: 'vb_tech_hub_entry', roadName: 'Civic–Tech Pedestrian Connector', roadType: 'residential' },
  { from: 'vb_tech_hub_entry', to: 'sr_amphitheatre', roadName: 'West Civic Connector', roadType: 'residential' },
  { from: 'vb_civic_plaza_hub', to: 'vb_harbour_customs_entry', roadName: 'Harbour Customs Driveway', roadType: 'residential' },
  { from: 'vb_civic_plaza_hub', to: 'vb_harbour_blvd_cross', roadName: 'Ocean Drive Harbour Mile', roadType: 'main' },
  { from: 'vb_harbour_blvd_cross', to: 'vb_harbour_quay_east', roadName: 'Harbour Freight Boulevard', roadType: 'main' },
  { from: 'vb_harbour_quay_east', to: 'vb_beach_gate', roadName: 'Waterfront Promenade & Bike Path', roadType: 'main' },
  { from: 'vb_harbour_blvd_cross', to: 'vb_west_south_harbour', roadName: 'Harbour West Boulevard', roadType: 'main' },
  { from: 'vb_harbour_blvd_cross', to: 'vb_entertainment_cross', roadName: 'Ocean Drive Entertainment Strip', roadType: 'main' },
  { from: 'vb_entertainment_cross', to: 'vb_starlight_entry', roadName: 'Starlight Plaza Drop-off', roadType: 'residential' },
  { from: 'vb_starlight_entry', to: 'vb_boutique_entry', roadName: 'Retail & Tailor Arcade Lane', roadType: 'residential' },
  { from: 'vb_boutique_entry', to: 'vb_west_south_harbour', roadName: 'Apparel Row Connector', roadType: 'residential' },
  { from: 'vb_entertainment_cross', to: 'vb_bistro_entry', roadName: 'Oceanfront Bistro Curb', roadType: 'residential' },
  { from: 'vb_entertainment_cross', to: 'vb_south_marina_way', roadName: 'Ocean Drive South Extension', roadType: 'main' },
  { from: 'vb_south_marina_way', to: 'vb_west_marina_way', roadName: 'South Marina Boulevard', roadType: 'main' },
  { from: 'vb_west_south_harbour', to: 'vb_west_marina_way', roadName: 'Coastal Route 1 South Extension', roadType: 'main' },
  { from: 'sr_amphitheatre', to: 'vb_west_south_harbour', roadName: 'Coastal Route 1 Civic Stretch', roadType: 'main' },
  { from: 'np_emerald_ridge', to: 'vb_tech_district_west', roadName: 'Aether Tech Campus Parkway', roadType: 'main' },
  { from: 'vb_tech_district_west', to: 'vb_apartment_district_sw', roadName: 'West Metro Loop Avenue', roadType: 'main' },
  { from: 'vb_apartment_district_sw', to: 'sr_amphitheatre', roadName: 'Veridian Park Connector', roadType: 'main' },

  { from: 'vb_west_central', to: 'sr_residential_ave', roadName: 'Sunridge Residential Parkway', roadType: 'residential' },
  { from: 'sr_residential_ave', to: 'sr_east_junction', roadName: 'Coastal Route 1 South', roadType: 'main' },
  { from: 'vb_south_cross', to: 'sr_east_junction', roadName: 'Sunridge Cross Boulevard', roadType: 'main' },
  { from: 'sr_east_junction', to: 'sr_amphitheatre', roadName: 'Sunridge Hillside Parkway', roadType: 'residential' },
  { from: 'sr_amphitheatre', to: 'lw_lakeside_bridge', roadName: 'Lakewood Causeway Road', roadType: 'bridge', isBridge: true },
  { from: 'lw_lakeside_bridge', to: 'vb_harbour_south', roadName: 'South Shore Bridge Highway', roadType: 'bridge', isBridge: true },

  // === 500 km² CONNECTED ISLAND EXPRESSWAYS, MAIN ROADS, RURAL ROADS, MOUNTAIN PASSES, BRIDGES & TUNNELS ===
  { from: 'mv_north_hub', to: 'hwy_ironridge', roadName: 'I-95 Northern Freight Expressway', roadType: 'highway', halfWidth: 16 },
  { from: 'hwy_ironridge', to: 'hwy_metrovale', roadName: 'Metrovale Orbital Highway', roadType: 'highway', halfWidth: 16 },
  { from: 'hwy_metrovale', to: 'hwy_paradise', roadName: 'Paradise Coastal Highway', roadType: 'main', halfWidth: 13 },
  { from: 'hwy_paradise', to: 'hwy_evergreen', roadName: 'Evergreen Timber Rural Road', roadType: 'rural', halfWidth: 11 },
  { from: 'hwy_metrovale', to: 'hwy_evergreen', roadName: 'Northern Forestry Arterial', roadType: 'main', halfWidth: 13 },
  { from: 'hwy_evergreen', to: 'hwy_frostpeak_tunnel', roadName: 'Frostpeak Alpine Mountain Road', roadType: 'mountain', halfWidth: 12 },
  { from: 'hwy_frostpeak_tunnel', to: 'hwy_frostpeak', roadName: 'Frostpeak Alpine Tunnel', roadType: 'tunnel', isTunnel: true, halfWidth: 11 },
  { from: 'hwy_evergreen', to: 'hwy_zenith_bridge', roadName: 'Zenith Highland Mountain Road', roadType: 'mountain', halfWidth: 12 },
  { from: 'hwy_zenith_bridge', to: 'hwy_zenith_lake', roadName: 'Zenith Valley River Bridge', roadType: 'bridge', isBridge: true, bridgeDeckY: 25, halfWidth: 13 },
  { from: 'hwy_frostpeak', to: 'hwy_fp_pass_hairpin_w', roadName: 'Frostpeak Summit Switchback Hairpin 1', roadType: 'mountain', halfWidth: 11 },
  { from: 'hwy_fp_pass_hairpin_w', to: 'hwy_fp_pass_upper', roadName: 'Frostpeak Upper Switchback Pass', roadType: 'mountain', halfWidth: 11 },
  { from: 'hwy_fp_pass_upper', to: 'hwy_fp_pass_lower_w', roadName: 'Frostpeak Mid Switchback Hairpin 2', roadType: 'mountain', halfWidth: 11 },
  { from: 'hwy_fp_pass_lower_w', to: 'hwy_fp_pass_mid', roadName: 'Frostpeak Gorge Approach Pass', roadType: 'mountain', halfWidth: 11 },
  { from: 'hwy_fp_pass_mid', to: 'hwy_fp_gorge_bridge', roadName: 'Frostpeak Alpine Gorge Arch Bridge', roadType: 'bridge', isBridge: true, bridgeDeckY: 108, halfWidth: 12 },
  { from: 'hwy_fp_gorge_bridge', to: 'hwy_zenith_west_shore', roadName: 'Zenith West Shoreline Mountain Pass', roadType: 'mountain', halfWidth: 11 },
  { from: 'hwy_zenith_west_shore', to: 'hwy_zenith_lake', roadName: 'Zenith North Marina Lakeside Blvd', roadType: 'main', halfWidth: 12 },
  { from: 'hwy_zenith_lake', to: 'hwy_riverview_bridge', roadName: 'Riverview Mountain Highway', roadType: 'mountain', halfWidth: 12 },
  { from: 'hwy_riverview_bridge', to: 'hwy_riverview', roadName: 'Riverview Steel Arch Bridge', roadType: 'bridge', isBridge: true, bridgeDeckY: 16, halfWidth: 14 },
  { from: 'hwy_riverview', to: 'hwy_airport', roadName: 'Northwest Aviation Expressway', roadType: 'highway', halfWidth: 16 },
  { from: 'hwy_airport', to: 'hwy_westridge', roadName: 'Westridge Coastal Cliff Road', roadType: 'mountain', halfWidth: 12 },
  { from: 'hwy_westridge', to: 'hwy_oceanview', roadName: 'Pacific Escarpment Highway', roadType: 'main', halfWidth: 12 },
  { from: 'hwy_oceanview', to: 'hwy_sunridge', roadName: 'Sunridge Residential Avenue', roadType: 'residential', halfWidth: 13 },
  { from: 'hwy_airport', to: 'hwy_sunridge', roadName: 'West Central Valley Parkway', roadType: 'highway', halfWidth: 14 },
  { from: 'hwy_sunridge', to: 'hwy_silver_sands', roadName: 'Silver Sands Beachfront Hwy', roadType: 'main', halfWidth: 13 },
  { from: 'hwy_sunridge', to: 'hwy_dreamland', roadName: 'Dreamland Boulevard', roadType: 'main', halfWidth: 15 },
  { from: 'hwy_silver_sands', to: 'hwy_dreamland', roadName: 'South Coast Connector', roadType: 'main', halfWidth: 13 },
  { from: 'hwy_silver_sands', to: 'hwy_greenfield', roadName: 'Greenfield Country Rural Road', roadType: 'rural', halfWidth: 11 },
  { from: 'hwy_dreamland', to: 'hwy_lakewood_bridge', roadName: 'Lakewood Express Approach', roadType: 'main', halfWidth: 14 },
  { from: 'hwy_lakewood_bridge', to: 'hwy_greenfield', roadName: 'Lakewood River Crossing Bridge', roadType: 'bridge', isBridge: true, bridgeDeckY: 11, halfWidth: 14 },
  { from: 'hwy_greenfield', to: 'hwy_port_bridge', roadName: 'Port Royale Freight Rural Road', roadType: 'rural', halfWidth: 13 },
  { from: 'hwy_port_bridge', to: 'hwy_port_bridge_e', roadName: 'Port Royale Estuary Bridge', roadType: 'bridge', isBridge: true, bridgeDeckY: 9, halfWidth: 15 },
  { from: 'hwy_port_bridge_e', to: 'hwy_port_royale', roadName: 'Port Royale Causeway Approach', roadType: 'port', halfWidth: 14 },
  { from: 'hwy_port_royale', to: 'hwy_eastern_frontier', roadName: 'Eastern Cape Coastal Route', roadType: 'coastal', halfWidth: 13 },
  { from: 'hwy_eastern_frontier', to: 'vb_harbour_south', roadName: 'Vice Bay South Cape Highway', roadType: 'highway', halfWidth: 15 },
  // Central Cross-Island Spine linking Vice Bay directly to Emerald Ridge, Metrovale, Zenith, Airport & Dreamland
  { from: 'vb_west_central', to: 'hwy_vb_west_gate', roadName: 'Ocean Drive West Extension', roadType: 'highway', halfWidth: 16 },
  { from: 'hwy_vb_west_gate', to: 'hwy_ironridge', roadName: 'Vice Bay–Ironridge Express', roadType: 'highway', halfWidth: 15 },
  { from: 'hwy_vb_west_gate', to: 'hwy_dreamland_lake_n', roadName: 'Southern Cross-Island Parkway North', roadType: 'highway', halfWidth: 15 },
  { from: 'hwy_dreamland_lake_n', to: 'hwy_dreamland_lake_s', roadName: 'Lakewood Parkway Suspension Bridge', roadType: 'bridge', isBridge: true, bridgeDeckY: 11, halfWidth: 15 },
  { from: 'hwy_dreamland_lake_s', to: 'hwy_dreamland', roadName: 'Southern Cross-Island Parkway South', roadType: 'highway', halfWidth: 15 },
  { from: 'hwy_vb_west_gate', to: 'hwy_turnpike_north', roadName: 'Central Highland Turnpike East', roadType: 'highway', halfWidth: 14 },
  { from: 'hwy_turnpike_north', to: 'hwy_zenith_bridge', roadName: 'Central Highland Turnpike West', roadType: 'highway', halfWidth: 14 },
  { from: 'hwy_vb_west_gate', to: 'hwy_airport_river_e', roadName: 'Trans-Island Airport Freeway East', roadType: 'highway', halfWidth: 16 },
  { from: 'hwy_airport_river_e', to: 'hwy_airport_river_w', roadName: 'Metrovale–Lakewood Valley Freeway Bridge', roadType: 'bridge', isBridge: true, bridgeDeckY: 12, halfWidth: 16 },
  { from: 'hwy_airport_river_w', to: 'hwy_airport', roadName: 'Trans-Island Airport Freeway West', roadType: 'highway', halfWidth: 16 },
  // === 2,050+ km² CONNECTED OUTER CONTINENTAL EXPRESSWAYS, BRIDGES, MOUNTAIN PASSES & TUNNELS ===
  { from: 'hwy_paradise', to: 'hwy_ef_hub', roadName: 'Northeast Horizon Coastal Highway', roadType: 'highway', halfWidth: 15 },
  { from: 'hwy_ef_hub', to: 'hwy_azure_cove', roadName: 'Azure Lagoon Cove Scenic Route', roadType: 'coastal', halfWidth: 13 },
  { from: 'hwy_frostpeak', to: 'hwy_fp_west_ridge', roadName: 'High Alpine Switchback Ridgeway Upper', roadType: 'mountain', halfWidth: 12 },
  { from: 'hwy_fp_west_ridge', to: 'hwy_fp_alpine_saddle', roadName: 'High Alpine Ridgeway Mid Pass', roadType: 'mountain', halfWidth: 12 },
  { from: 'hwy_fp_alpine_saddle', to: 'hwy_np_mountain_hub', roadName: 'High Alpine Ridgeway Lower', roadType: 'mountain', halfWidth: 12 },
  { from: 'hwy_azure_cove', to: 'hwy_np_mountain_hub', roadName: 'Northern Coast–Alpine Connector', roadType: 'coastal', halfWidth: 13 },
  { from: 'hwy_np_mountain_hub', to: 'hwy_silverhorn_tunnel', roadName: 'Silverhorn Alpine Approach', roadType: 'mountain', halfWidth: 12 },
  { from: 'hwy_silverhorn_tunnel', to: 'hwy_silverhorn', roadName: 'Silverhorn Glacier Tunnel', roadType: 'tunnel', isTunnel: true, halfWidth: 11 },
  { from: 'hwy_np_mountain_hub', to: 'hwy_redwood', roadName: 'Redwood Sanctuary Mountain Road', roadType: 'forest', halfWidth: 12 },
  { from: 'hwy_riverview', to: 'hwy_redwood', roadName: 'Northpoint Redwood Forestry Highway', roadType: 'highway', halfWidth: 15 },
  { from: 'hwy_redwood', to: 'hwy_clearwater_bridge', roadName: 'Clearwater Valley Highway', roadType: 'forest', halfWidth: 14 },
  { from: 'hwy_clearwater_bridge', to: 'hwy_clearwater_fjord', roadName: 'Clearwater Glacial River Bridge', roadType: 'bridge', isBridge: true, bridgeDeckY: 16, halfWidth: 14 },
  { from: 'hwy_clearwater_fjord', to: 'hwy_west_horizon', roadName: 'Western Coastal Express', roadType: 'highway', halfWidth: 15 },
  { from: 'hwy_airport', to: 'hwy_redwood_bridge', roadName: 'Central Continental Corridor', roadType: 'highway', halfWidth: 16 },
  { from: 'hwy_redwood_bridge', to: 'hwy_sr_hub', roadName: 'Redwood Continental River Bridge', roadType: 'bridge', isBridge: true, bridgeDeckY: 22, halfWidth: 15 },
  { from: 'hwy_sr_hub', to: 'hwy_west_horizon', roadName: 'West Horizon Airfield Freeway', roadType: 'highway', halfWidth: 16 },
  { from: 'hwy_west_horizon', to: 'hwy_canyon_mesa', roadName: 'Western Pacific Escarpment Hwy', roadType: 'coastal', halfWidth: 14 },
  { from: 'hwy_sr_hub', to: 'hwy_canyon_mesa', roadName: 'Canyon Mesa Parkway', roadType: 'main', halfWidth: 14 },
  { from: 'hwy_westridge', to: 'hwy_westridge_river_e', roadName: 'Westridge–Mesa Trans-Valley Hwy East', roadType: 'highway', halfWidth: 15 },
  { from: 'hwy_westridge_river_e', to: 'hwy_westridge_river_w', roadName: 'Redwood Continental North Viaduct Bridge', roadType: 'bridge', isBridge: true, bridgeDeckY: 20, halfWidth: 15 },
  { from: 'hwy_westridge_river_w', to: 'hwy_sr_hub', roadName: 'Westridge–Mesa Trans-Valley Hwy West', roadType: 'highway', halfWidth: 15 },
  { from: 'hwy_canyon_mesa', to: 'hwy_mistwood', roadName: 'Mistwood Delta Rural Road', roadType: 'rural', halfWidth: 12 },
  { from: 'hwy_mistwood', to: 'hwy_mistwood_bridge_w', roadName: 'Mistwood Reserve Approach', roadType: 'main', halfWidth: 13 },
  { from: 'hwy_mistwood_bridge_w', to: 'hwy_mistwood_bridge', roadName: 'Mistwood Delta Causeway Bridge', roadType: 'bridge', isBridge: true, bridgeDeckY: 10, halfWidth: 14 },
  { from: 'hwy_mistwood_bridge', to: 'hwy_golden_plains', roadName: 'Mistwood–Golden Plains Highway', roadType: 'main', halfWidth: 13 },
  { from: 'hwy_golden_plains', to: 'hwy_lw_hub', roadName: 'Golden Plains Pastoral Road', roadType: 'farm', halfWidth: 12 },
  { from: 'hwy_lw_hub', to: 'hwy_silver_sands', roadName: 'Southern Pastoral–Coast Express', roadType: 'highway', halfWidth: 15 },
  { from: 'hwy_golden_plains', to: 'hwy_sunridge', roadName: 'Sunridge–Golden Plains Valley Hwy', roadType: 'main', halfWidth: 13 },
];

// Derive physical terrain highway corridors for all outer island segments (> 220m) and register with terrain engine
export const ISLAND_HIGHWAY_SEGMENTS: HighwaySegmentSpec[] = (() => {
  const nodeMap = new Map(ROAD_GRAPH_NODES.map((n) => [n.id, n]));
  const rawSegments: Array<{ seg: HighwaySegmentSpec; from: string; to: string }> = [];
  const nodeToSegmentIds = new Map<string, string[]>();

  for (const edge of ROAD_GRAPH_EDGES) {
    if (edge.walkingOnly) continue;
    const a = nodeMap.get(edge.from);
    const b = nodeMap.get(edge.to);
    if (!a || !b) continue;
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    if (len < 220) continue; // Keep local downtown Vice Bay grid untouched
    const roadType = edge.roadType ?? (edge.isBridge ? 'bridge' : edge.isTunnel ? 'tunnel' : 'main');
    const halfWidth = Math.max(10, edge.halfWidth ?? 13);
    const id = `${edge.from}__${edge.to}`;
    const seg: HighwaySegmentSpec = {
      id,
      name: edge.roadName,
      roadType,
      ax: a.x,
      az: a.z,
      bx: b.x,
      bz: b.z,
      halfWidth,
      width: halfWidth * 2,
      speedLimitKmh: getSpeedLimitForRoadType(roadType),
      connectedRoadIds: [],
      isBridge: edge.isBridge,
      bridgeDeckY: edge.bridgeDeckY,
      isTunnel: edge.isTunnel,
    };
    rawSegments.push({ seg, from: edge.from, to: edge.to });
    if (!nodeToSegmentIds.has(edge.from)) nodeToSegmentIds.set(edge.from, []);
    if (!nodeToSegmentIds.has(edge.to)) nodeToSegmentIds.set(edge.to, []);
    nodeToSegmentIds.get(edge.from)!.push(id);
    nodeToSegmentIds.get(edge.to)!.push(id);
  }

  // Link every segment to all adjacent road segments sharing an endpoint node
  for (const entry of rawSegments) {
    const connected = new Set<string>();
    for (const adjId of nodeToSegmentIds.get(entry.from) ?? []) {
      if (adjId !== entry.seg.id) connected.add(adjId);
    }
    for (const adjId of nodeToSegmentIds.get(entry.to) ?? []) {
      if (adjId !== entry.seg.id) connected.add(adjId);
    }
    entry.seg.connectedRoadIds = Array.from(connected);
  }

  const segments = rawSegments.map((e) => e.seg);
  registerIslandHighwaySegments(segments);
  return segments;
})();

/**
 * Checks whether a 2D point is inside an unenterable solid building or deep ocean water.
 */
export function isInvalidNavigationPoint(x: number, z: number, mode: 'driving' | 'walking'): boolean {
  const onPier =
    x >= MARINA_PIER_BOUNDS.minX - 2 &&
    x <= MARINA_PIER_BOUNDS.maxX &&
    z >= MARINA_PIER_BOUNDS.minZ &&
    z <= MARINA_PIER_BOUNDS.maxZ;

  // Local Vice Bay harbor check
  if (Math.abs(z) <= 180 && x >= -160 && x <= 260) {
    if (x > 65.5 && !(onPier && mode === 'walking')) {
      return true;
    }
  } else {
    // 500 km² Island Coastline check (bridges over bays remain valid)
    const highway = sampleHighwayCorridorAt(x, z);
    if (!isPointOnIslandLand(x, z) && !highway.onBridge && getCoastlineSignedDistance(x, z) < -4) {
      return true;
    }
  }

  const allCollisionBuildings = [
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
  for (const b of allCollisionBuildings) {
    if (!b.enterable) {
      if (x > b.minX + 0.5 && x < b.maxX - 0.5 && z > b.minZ + 0.5 && z < b.maxZ - 0.5) {
        return true;
      }
    }
  }
  return false;
}

/**
 * GPSManager — Graph-based Dijkstra / A* route planner across the 4-region island road network,
 * plus Exploration Fog-of-War & Landmark Discovery tracking.
 */
export class GPSManager {
  public findNearestRoadNode(x: number, z: number, mode: 'driving' | 'walking'): RoadGraphNode {
    let best = ROAD_GRAPH_NODES[0];
    let bestDist = Infinity;

    for (const node of ROAD_GRAPH_NODES) {
      if (mode === 'driving' && node.walkingOnly) continue;
      const d = Math.hypot(node.x - x, node.z - z);
      if (d < bestDist) {
        bestDist = d;
        best = node;
      }
    }
    return best;
  }

  /**
   * Calculates a valid road-following route between startPos and destPos using Dijkstra's shortest path
   * on ROAD_GRAPH_NODES and ROAD_GRAPH_EDGES. Never creates routes through solid buildings or deep water.
   */
  public calculateRoute(
    startPos: Vector3Tuple,
    destPos: Vector3Tuple,
    mode: 'driving' | 'walking' = 'driving'
  ): GPSRouteResult {
    const startNode = this.findNearestRoadNode(startPos.x, startPos.z, mode);
    const endNode = this.findNearestRoadNode(destPos.x, destPos.z, mode);

    const distMap = new Map<string, number>();
    const prevMap = new Map<string, { prevId: string; edge: RoadGraphEdge }>();
    const unvisited = new Set<string>();

    for (const n of ROAD_GRAPH_NODES) {
      if (mode === 'driving' && n.walkingOnly) continue;
      distMap.set(n.id, Infinity);
      unvisited.add(n.id);
    }
    distMap.set(startNode.id, 0);

    while (unvisited.size > 0) {
      let currentId: string | null = null;
      let smallestDist = Infinity;
      for (const id of unvisited) {
        const d = distMap.get(id) ?? Infinity;
        if (d < smallestDist) {
          smallestDist = d;
          currentId = id;
        }
      }

      if (!currentId || currentId === endNode.id || smallestDist === Infinity) {
        break;
      }
      unvisited.delete(currentId);

      const curNode = ROAD_GRAPH_NODES.find((n) => n.id === currentId)!;

      for (const edge of ROAD_GRAPH_EDGES) {
        if (mode === 'driving' && edge.walkingOnly) continue;
        const neighborId =
          edge.from === currentId ? edge.to : edge.to === currentId ? edge.from : null;
        if (!neighborId || !unvisited.has(neighborId)) continue;

        const neighborNode = ROAD_GRAPH_NODES.find((n) => n.id === neighborId)!;
        const edgeWeight = Math.hypot(neighborNode.x - curNode.x, neighborNode.z - curNode.z);
        const alt = smallestDist + edgeWeight;
        if (alt < (distMap.get(neighborId) ?? Infinity)) {
          distMap.set(neighborId, alt);
          prevMap.set(neighborId, { prevId: currentId, edge });
        }
      }
    }

    const nodeIds: string[] = [];
    let crossesBridge = false;
    let passesTunnel = false;
    let firstRoadName = 'Ocean Drive Promenade';

    let cursor: string | undefined = endNode.id;
    while (cursor) {
      nodeIds.unshift(cursor);
      const stepInfo = prevMap.get(cursor);
      if (!stepInfo) break;
      if (stepInfo.edge.isBridge) crossesBridge = true;
      if (stepInfo.edge.isTunnel) passesTunnel = true;
      firstRoadName = stepInfo.edge.roadName;
      cursor = stepInfo.prevId;
    }

    const waypoints: Vector3Tuple[] = [
      { x: startPos.x, y: groundHeightAt(startPos.x, startPos.z), z: startPos.z },
    ];

    for (const id of nodeIds) {
      const n = ROAD_GRAPH_NODES.find((node) => node.id === id);
      if (n) {
        waypoints.push({ x: n.x, y: groundHeightAt(n.x, n.z), z: n.z });
      }
    }

    // Clamp final destination outside invalid building interiors or deep water
    let safeDestX = destPos.x;
    let safeDestZ = destPos.z;
    if (isInvalidNavigationPoint(safeDestX, safeDestZ, mode)) {
      safeDestX = endNode.x;
      safeDestZ = endNode.z;
    }

    waypoints.push({
      x: safeDestX,
      y: groundHeightAt(safeDestX, safeDestZ),
      z: safeDestZ,
    });

    let totalDist = 0;
    for (let i = 1; i < waypoints.length; i++) {
      totalDist += distance2D(waypoints[i - 1], waypoints[i]);
    }

    const nextTarget = waypoints[Math.min(1, waypoints.length - 1)];
    const dx = nextTarget.x - startPos.x;
    const dz = nextTarget.z - startPos.z;
    const cardinal =
      Math.abs(dz) >= Math.abs(dx)
        ? dz < 0
          ? 'North'
          : 'South'
        : dx > 0
        ? 'East'
        : 'West';

    const nextTurnInstruction =
      totalDist < 6
        ? 'Arrived at GPS destination'
        : `Head ${cardinal} via ${firstRoadName} (${Math.round(totalDist)}m)`;

    const avgSpeedMps = mode === 'driving' ? 16.5 : 5.4;
    const estimatedTravelSeconds = Math.max(1, Math.round(totalDist / avgSpeedMps));

    return {
      waypoints,
      nodeIds,
      totalDistanceMeters: Math.round(totalDist),
      nextTurnInstruction,
      estimatedTravelSeconds,
      crossesBridge,
      passesTunnel,
      mode,
    };
  }

  /**
   * Checks if the player's current position unlocks a new district or landmark for Fog-of-War exploration.
   */
  public checkExplorationDiscovery(
    x: number,
    z: number,
    discoveredDistricts: string[]
  ): { newlyDiscovered: string | null; updatedDistricts: string[] } {
    for (const zone of DISTRICT_ZONES) {
      if (x >= zone.minX && x <= zone.maxX && z >= zone.minZ && z <= zone.maxZ) {
        if (!discoveredDistricts.includes(zone.name)) {
          return {
            newlyDiscovered: zone.name,
            updatedDistricts: [...discoveredDistricts, zone.name],
          };
        }
      }
    }
    return { newlyDiscovered: null, updatedDistricts: discoveredDistricts };
  }
}

export const globalGPSManager = new GPSManager();
