/**
 * PROJECT URBANVERSE — PHASE 33: COMPLETE PORTS, HARBORS AND MARINE TRANSPORTATION
 *
 * Pure deterministic TypeScript (zero DOM/WebGL dependencies) integrating directly with
 * Phase 26 Port Royale Harbor (-100, 2.5, 7400), Vice Bay Marina, Oceanview Bay,
 * Silver Sands Beach, Paradise Beach, Eastern Frontier Cape, Westridge Cliffs,
 * Clearwater Fjord Port, Zenith Lake, and Lakewood Basin.
 *
 * Covers:
 * - All 10 marine facility categories (commercial port, international shipping harbor,
 *   passenger ferry terminal, cargo harbor, fishing harbor, private marina, yacht harbor,
 *   industrial marine terminal, coastal dock, river/lake dock).
 * - All 12 marine vehicle categories (motorboat, fishing boat, speedboat, sailboat, yacht,
 *   passenger ferry, cargo ship, container ship, tugboat, coast guard, marine service,
 *   recreational watercraft).
 * - Strictly water-based navigation routes validated via getCoastlineSignedDistance /
 *   sampleWaterBodyAt so ocean vessels never cross land or shallow terrain.
 * - Buoyancy/heave/pitch/roll water physics, hydrodynamic drag, thrust, turning radius,
 *   scheduled passenger ferries, commercial cargo shipping, and marine route planning.
 */

import {
  ISLAND_WORLD_BOUNDS,
  LAKEWOOD_BASIN_SPEC,
  ZENITH_LAKE_SPEC,
  getCoastlineSignedDistance,
  sampleWaterBodyAt,
} from '../world/islandGeography';
import { PORT_ROYALE_CENTER } from '../world/portRoyaleHarbor';
import type { ViceBayInteractable } from '../world/viceBayInteractions';

export type MarineFacilityCategory =
  | 'commercial_port'
  | 'international_shipping_harbor'
  | 'passenger_ferry_terminal'
  | 'cargo_harbor'
  | 'fishing_harbor'
  | 'private_marina'
  | 'yacht_harbor'
  | 'industrial_marine_terminal'
  | 'coastal_dock'
  | 'river_lake_dock';

export interface MarineFacilityDefinition {
  id: string;
  code: string;
  name: string;
  regionName: string;
  category: MarineFacilityCategory;
  waterDomain: 'ocean' | 'freshwater_lake';
  /** Dock / shore interaction coordinate */
  dockX: number;
  dockY: number;
  dockZ: number;
  /** Navigable berth water coordinate right beside the pier */
  berthX: number;
  berthZ: number;
  waterSurfaceY: number;
  berthCount: number;
  hasTicketBooth: boolean;
  hasFuelDock: boolean;
  hasCargoCranes: boolean;
  connectedRoadLabel: string;
  ferryFareCredits: number;
}

const ISLAND_APPROX_CENTER = { x: -16000, z: -1000 };

/**
 * Projects any candidate ocean point radially outward from the island center until
 * its coastline signed distance is strictly <= -minOffshoreM (guaranteed open navigable ocean).
 */
export function projectToNavigableOceanWater(
  x: number,
  z: number,
  minOffshoreM = 240
): { x: number; z: number } {
  const sdf = getCoastlineSignedDistance(x, z);
  if (sdf <= -minOffshoreM) return { x, z };

  let dx = x - ISLAND_APPROX_CENTER.x;
  let dz = z - ISLAND_APPROX_CENTER.z;
  const len = Math.hypot(dx, dz) || 1;
  dx /= len;
  dz /= len;

  let cx = x;
  let cz = z;
  for (let iter = 0; iter < 45; iter++) {
    const curSdf = getCoastlineSignedDistance(cx, cz);
    if (curSdf <= -minOffshoreM) {
      return { x: Math.round(cx), z: Math.round(cz) };
    }
    const push = Math.max(180, curSdf + minOffshoreM + 80);
    cx += dx * push;
    cz += dz * push;
  }
  return { x: Math.round(cx), z: Math.round(cz) };
}

/**
 * Subdivides an ocean path segment and guarantees every intermediate point lies strictly
 * in navigable open water (never cutting across coastal headlands or beaches).
 */
function buildWaterSafeOceanPath(
  rawPoints: Array<{ x: number; z: number }>,
  minOffshoreM = 260
): Array<{ x: number; z: number }> {
  const result: Array<{ x: number; z: number }> = [];
  for (let i = 0; i < rawPoints.length; i++) {
    const p = projectToNavigableOceanWater(rawPoints[i].x, rawPoints[i].z, minOffshoreM);
    if (i === 0) {
      result.push(p);
      continue;
    }
    const prev = result[result.length - 1];
    const dist = Math.hypot(p.x - prev.x, p.z - prev.z);
    const steps = Math.max(1, Math.min(18, Math.ceil(dist / 1600)));
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const mx = prev.x + (p.x - prev.x) * t;
      const mz = prev.z + (p.z - prev.z) * t;
      result.push(projectToNavigableOceanWater(mx, mz, minOffshoreM));
    }
  }
  return result;
}

const OCEAN_Y = ISLAND_WORLD_BOUNDS.waterSurfaceY;

export const ISLAND_MARINE_FACILITIES: MarineFacilityDefinition[] = [
  {
    id: 'mar_port_royale_container',
    code: 'PRC',
    name: 'Port Royale Commercial Container Port',
    regionName: 'Port Royale Harbor',
    category: 'commercial_port',
    waterDomain: 'ocean',
    dockX: -288,
    dockY: PORT_ROYALE_CENTER.y,
    dockZ: 7518,
    ...(() => {
      const w = projectToNavigableOceanWater(-288, 7850, 260);
      return { berthX: w.x, berthZ: w.z };
    })(),
    waterSurfaceY: OCEAN_Y,
    berthCount: 6,
    hasTicketBooth: false,
    hasFuelDock: true,
    hasCargoCranes: true,
    connectedRoadLabel: 'Port Royale Container Terminal & Freight Rail Yard',
    ferryFareCredits: 0,
  },
  {
    id: 'mar_port_royale_intl',
    code: 'PRI',
    name: 'Port Royale Deep-Water International Shipping Terminal',
    regionName: 'Port Royale Harbor',
    category: 'international_shipping_harbor',
    waterDomain: 'ocean',
    dockX: -162,
    dockY: PORT_ROYALE_CENTER.y,
    dockZ: 7518,
    ...(() => {
      const w = projectToNavigableOceanWater(-162, 7950, 320);
      return { berthX: w.x, berthZ: w.z };
    })(),
    waterSurfaceY: OCEAN_Y,
    berthCount: 4,
    hasTicketBooth: false,
    hasFuelDock: true,
    hasCargoCranes: true,
    connectedRoadLabel: 'Port Royale Customs & Deep-Water Quay',
    ferryFareCredits: 0,
  },
  {
    id: 'mar_port_royale_ferry',
    code: 'PRF',
    name: 'Port Royale Passenger Ferry Terminal',
    regionName: 'Port Royale Harbor',
    category: 'passenger_ferry_terminal',
    waterDomain: 'ocean',
    dockX: 88,
    dockY: PORT_ROYALE_CENTER.y,
    dockZ: 7522,
    ...(() => {
      const w = projectToNavigableOceanWater(260, 7720, 220);
      return { berthX: w.x, berthZ: w.z };
    })(),
    waterSurfaceY: OCEAN_Y,
    berthCount: 4,
    hasTicketBooth: true,
    hasFuelDock: true,
    hasCargoCranes: false,
    connectedRoadLabel: 'Port Royale Ferry Plaza & Southern Expressway',
    ferryFareCredits: 18,
  },
  {
    id: 'mar_vice_bay_yacht_ferry',
    code: 'VBM',
    name: 'Vice Bay Marina & Passenger Ferry Pier',
    regionName: 'Vice Bay City',
    category: 'yacht_harbor',
    waterDomain: 'ocean',
    dockX: 54,
    dockY: 1.4,
    dockZ: 14,
    ...(() => {
      const w = projectToNavigableOceanWater(420, 14, 220);
      return { berthX: w.x, berthZ: w.z };
    })(),
    waterSurfaceY: OCEAN_Y,
    berthCount: 16,
    hasTicketBooth: true,
    hasFuelDock: true,
    hasCargoCranes: false,
    connectedRoadLabel: 'Bayview Park & Ocean Drive Marina',
    ferryFareCredits: 15,
  },
  {
    id: 'mar_eastern_industrial_jetty',
    code: 'EFJ',
    name: 'Eastern Frontier Industrial Marine Jetty',
    regionName: 'Eastern Frontier',
    category: 'industrial_marine_terminal',
    waterDomain: 'ocean',
    dockX: 520,
    dockY: 4.5,
    dockZ: 3600,
    ...(() => {
      const w = projectToNavigableOceanWater(1050, 3600, 260);
      return { berthX: w.x, berthZ: w.z };
    })(),
    waterSurfaceY: OCEAN_Y,
    berthCount: 3,
    hasTicketBooth: false,
    hasFuelDock: true,
    hasCargoCranes: true,
    connectedRoadLabel: 'Eastern Cape Coastal Logistics Road',
    ferryFareCredits: 14,
  },
  {
    id: 'mar_paradise_private_marina',
    code: 'PBM',
    name: 'Paradise Beach Private Marina & Lagoon Ferry Dock',
    regionName: 'Paradise Beach',
    category: 'private_marina',
    waterDomain: 'ocean',
    dockX: -1460,
    dockY: 2.2,
    dockZ: -7540,
    ...(() => {
      const w = projectToNavigableOceanWater(-900, -7900, 240);
      return { berthX: w.x, berthZ: w.z };
    })(),
    waterSurfaceY: OCEAN_Y,
    berthCount: 14,
    hasTicketBooth: true,
    hasFuelDock: true,
    hasCargoCranes: false,
    connectedRoadLabel: 'Paradise Resort Waterfront Boulevard',
    ferryFareCredits: 22,
  },
  {
    id: 'mar_silver_sands_fishing',
    code: 'SSF',
    name: 'Silver Sands Fishing Harbor & Ocean Pier',
    regionName: 'Silver Sands Beach',
    category: 'fishing_harbor',
    waterDomain: 'ocean',
    dockX: -10200,
    dockY: 2.5,
    dockZ: 9700,
    ...(() => {
      const w = projectToNavigableOceanWater(-10200, 10600, 240);
      return { berthX: w.x, berthZ: w.z };
    })(),
    waterSurfaceY: OCEAN_Y,
    berthCount: 10,
    hasTicketBooth: true,
    hasFuelDock: true,
    hasCargoCranes: false,
    connectedRoadLabel: 'Silver Sands Beachfront Promenade',
    ferryFareCredits: 16,
  },
  {
    id: 'mar_oceanview_ferry_marina',
    code: 'OVM',
    name: 'Oceanview Bay Ferry Terminal & Yacht Club',
    regionName: 'Oceanview Bay',
    category: 'passenger_ferry_terminal',
    waterDomain: 'ocean',
    dockX: -19280,
    dockY: 4.0,
    dockZ: 5280,
    ...(() => {
      const w = projectToNavigableOceanWater(-20400, 6400, 260);
      return { berthX: w.x, berthZ: w.z };
    })(),
    waterSurfaceY: OCEAN_Y,
    berthCount: 12,
    hasTicketBooth: true,
    hasFuelDock: true,
    hasCargoCranes: false,
    connectedRoadLabel: 'Oceanview Bayfront Marina Drive',
    ferryFareCredits: 20,
  },
  {
    id: 'mar_westridge_coastal_dock',
    code: 'WCD',
    name: 'Westridge Cliffs Cove Coastal Dock',
    regionName: 'Westridge Cliffs',
    category: 'coastal_dock',
    waterDomain: 'ocean',
    dockX: -21520,
    dockY: 4.0,
    dockZ: -800,
    ...(() => {
      const w = projectToNavigableOceanWater(-23200, -800, 280);
      return { berthX: w.x, berthZ: w.z };
    })(),
    waterSurfaceY: OCEAN_Y,
    berthCount: 4,
    hasTicketBooth: false,
    hasFuelDock: false,
    hasCargoCranes: false,
    connectedRoadLabel: 'Westridge Lighthouse Cove Path',
    ferryFareCredits: 18,
  },
  {
    id: 'mar_clearwater_cargo_harbor',
    code: 'CFH',
    name: 'Clearwater Fjord Cargo & Timber Harbor',
    regionName: 'Clearwater Fjord Port',
    category: 'cargo_harbor',
    waterDomain: 'ocean',
    dockX: -36500,
    dockY: 7.0,
    dockZ: -15620,
    ...(() => {
      const w = projectToNavigableOceanWater(-38500, -18200, 320);
      return { berthX: w.x, berthZ: w.z };
    })(),
    waterSurfaceY: OCEAN_Y,
    berthCount: 5,
    hasTicketBooth: true,
    hasFuelDock: true,
    hasCargoCranes: true,
    connectedRoadLabel: 'Clearwater Fjord Wharf & Freight Rail Yard',
    ferryFareCredits: 26,
  },
  {
    id: 'mar_zenith_lake_dock',
    code: 'ZLM',
    name: 'Zenith Lake Grand Marina & Ferry Pier',
    regionName: 'Zenith Lake',
    category: 'river_lake_dock',
    waterDomain: 'freshwater_lake',
    dockX: -10400,
    dockY: ZENITH_LAKE_SPEC.waterSurfaceY + 1.2,
    dockZ: -5780,
    berthX: ZENITH_LAKE_SPEC.cx,
    berthZ: ZENITH_LAKE_SPEC.cz + 380,
    waterSurfaceY: ZENITH_LAKE_SPEC.waterSurfaceY,
    berthCount: 8,
    hasTicketBooth: true,
    hasFuelDock: true,
    hasCargoCranes: false,
    connectedRoadLabel: 'Zenith Lakefront Scenic Drive',
    ferryFareCredits: 10,
  },
  {
    id: 'mar_lakewood_river_dock',
    code: 'LWD',
    name: 'Lakewood Freshwater Boat & Rowing Dock',
    regionName: 'Lakewood Basin',
    category: 'river_lake_dock',
    waterDomain: 'freshwater_lake',
    dockX: -4100,
    dockY: LAKEWOOD_BASIN_SPEC.waterSurfaceY + 1.2,
    dockZ: 3120,
    berthX: LAKEWOOD_BASIN_SPEC.cx,
    berthZ: LAKEWOOD_BASIN_SPEC.cz + 340,
    waterSurfaceY: LAKEWOOD_BASIN_SPEC.waterSurfaceY,
    berthCount: 6,
    hasTicketBooth: false,
    hasFuelDock: false,
    hasCargoCranes: false,
    connectedRoadLabel: 'Lakewood Basin Recreation Trail',
    ferryFareCredits: 8,
  },
];

// ============================================================================
// ALL 12 MARINE VEHICLE CATEGORIES
// ============================================================================

export type MarineVehicleCategory =
  | 'motorboat'
  | 'fishing_boat'
  | 'speedboat'
  | 'sailboat'
  | 'yacht'
  | 'passenger_ferry'
  | 'cargo_ship'
  | 'container_ship'
  | 'tugboat'
  | 'coast_guard'
  | 'marine_service'
  | 'recreational_watercraft';

export interface MarineVehicleCategorySpec {
  category: MarineVehicleCategory;
  displayName: string;
  lengthM: number;
  beamM: number;
  draftM: number;
  maxSpeedKnots: number;
  thrustMs2: number;
  hydroDrag: number;
  maxTurnRateRadPerSec: number;
  passengerCapacity: number;
  cargoCapacityTons: number;
  hullColorHex: string;
  superstructureColorHex: string;
}

export const MARINE_VEHICLE_CATEGORIES: Record<MarineVehicleCategory, MarineVehicleCategorySpec> = {
  motorboat: {
    category: 'motorboat',
    displayName: 'Coastal Runabout Motorboat',
    lengthM: 8.5,
    beamM: 2.8,
    draftM: 0.9,
    maxSpeedKnots: 28,
    thrustMs2: 2.4,
    hydroDrag: 0.14,
    maxTurnRateRadPerSec: 0.95,
    passengerCapacity: 6,
    cargoCapacityTons: 0.5,
    hullColorHex: '#f8fafc',
    superstructureColorHex: '#0284c7',
  },
  fishing_boat: {
    category: 'fishing_boat',
    displayName: 'Silver Sands Fishing Trawler',
    lengthM: 16.5,
    beamM: 5.2,
    draftM: 2.2,
    maxSpeedKnots: 15,
    thrustMs2: 1.1,
    hydroDrag: 0.12,
    maxTurnRateRadPerSec: 0.52,
    passengerCapacity: 8,
    cargoCapacityTons: 18,
    hullColorHex: '#1e3a8a',
    superstructureColorHex: '#f1f5f9',
  },
  speedboat: {
    category: 'speedboat',
    displayName: 'Offshore Twin-Hull Speedboat',
    lengthM: 11.2,
    beamM: 3.1,
    draftM: 0.85,
    maxSpeedKnots: 46,
    thrustMs2: 3.8,
    hydroDrag: 0.13,
    maxTurnRateRadPerSec: 1.15,
    passengerCapacity: 5,
    cargoCapacityTons: 0.3,
    hullColorHex: '#ef4444',
    superstructureColorHex: '#ffffff',
  },
  sailboat: {
    category: 'sailboat',
    displayName: 'Ocean Cruiser Sailboat',
    lengthM: 13.5,
    beamM: 4.1,
    draftM: 2.0,
    maxSpeedKnots: 12,
    thrustMs2: 0.85,
    hydroDrag: 0.11,
    maxTurnRateRadPerSec: 0.62,
    passengerCapacity: 8,
    cargoCapacityTons: 0.6,
    hullColorHex: '#e2e8f0',
    superstructureColorHex: '#0f766e',
  },
  yacht: {
    category: 'yacht',
    displayName: 'Vice Bay Luxury Motor Yacht',
    lengthM: 34.0,
    beamM: 7.8,
    draftM: 2.8,
    maxSpeedKnots: 24,
    thrustMs2: 1.25,
    hydroDrag: 0.1,
    maxTurnRateRadPerSec: 0.42,
    passengerCapacity: 24,
    cargoCapacityTons: 4,
    hullColorHex: '#f8fafc',
    superstructureColorHex: '#1e293b',
  },
  passenger_ferry: {
    category: 'passenger_ferry',
    displayName: 'UrbanVerse Express Catamaran Ferry',
    lengthM: 44.0,
    beamM: 12.2,
    draftM: 2.6,
    maxSpeedKnots: 27,
    thrustMs2: 1.15,
    hydroDrag: 0.095,
    maxTurnRateRadPerSec: 0.38,
    passengerCapacity: 220,
    cargoCapacityTons: 12,
    hullColorHex: '#0284c7',
    superstructureColorHex: '#f8fafc',
  },
  cargo_ship: {
    category: 'cargo_ship',
    displayName: 'Coastal General Cargo Ship',
    lengthM: 78.0,
    beamM: 15.0,
    draftM: 6.2,
    maxSpeedKnots: 16,
    thrustMs2: 0.55,
    hydroDrag: 0.075,
    maxTurnRateRadPerSec: 0.2,
    passengerCapacity: 18,
    cargoCapacityTons: 1800,
    hullColorHex: '#7c2d12',
    superstructureColorHex: '#e2e8f0',
  },
  container_ship: {
    category: 'container_ship',
    displayName: 'Panamax Container Ship',
    lengthM: 118.0,
    beamM: 22.0,
    draftM: 9.5,
    maxSpeedKnots: 20,
    thrustMs2: 0.45,
    hydroDrag: 0.068,
    maxTurnRateRadPerSec: 0.14,
    passengerCapacity: 24,
    cargoCapacityTons: 4200,
    hullColorHex: '#1e293b',
    superstructureColorHex: '#f8fafc',
  },
  tugboat: {
    category: 'tugboat',
    displayName: 'Port Royale Azimuth Tugboat',
    lengthM: 22.0,
    beamM: 8.2,
    draftM: 3.4,
    maxSpeedKnots: 14,
    thrustMs2: 1.65,
    hydroDrag: 0.16,
    maxTurnRateRadPerSec: 0.72,
    passengerCapacity: 6,
    cargoCapacityTons: 10,
    hullColorHex: '#b91c1c',
    superstructureColorHex: '#f8fafc',
  },
  coast_guard: {
    category: 'coast_guard',
    displayName: 'Island Coast Guard Patrol Cutter',
    lengthM: 28.0,
    beamM: 6.8,
    draftM: 2.3,
    maxSpeedKnots: 32,
    thrustMs2: 2.1,
    hydroDrag: 0.11,
    maxTurnRateRadPerSec: 0.65,
    passengerCapacity: 14,
    cargoCapacityTons: 6,
    hullColorHex: '#f8fafc',
    superstructureColorHex: '#ea580c',
  },
  marine_service: {
    category: 'marine_service',
    displayName: 'Harbor Pilot & Buoy Service Boat',
    lengthM: 17.0,
    beamM: 5.4,
    draftM: 1.9,
    maxSpeedKnots: 19,
    thrustMs2: 1.4,
    hydroDrag: 0.13,
    maxTurnRateRadPerSec: 0.6,
    passengerCapacity: 8,
    cargoCapacityTons: 12,
    hullColorHex: '#eab308',
    superstructureColorHex: '#1e293b',
  },
  recreational_watercraft: {
    category: 'recreational_watercraft',
    displayName: 'Personal Jet Watercraft (PWC)',
    lengthM: 3.6,
    beamM: 1.3,
    draftM: 0.35,
    maxSpeedKnots: 38,
    thrustMs2: 4.4,
    hydroDrag: 0.18,
    maxTurnRateRadPerSec: 1.45,
    passengerCapacity: 2,
    cargoCapacityTons: 0.05,
    hullColorHex: '#06b6d4',
    superstructureColorHex: '#0f172a',
  },
};

export const MARINE_VEHICLE_CATEGORY_LIST: MarineVehicleCategorySpec[] = Object.values(MARINE_VEHICLE_CATEGORIES);

// ============================================================================
// WATER-ONLY NAVIGATION ROUTES & FERRY TIMETABLES
// ============================================================================

export type MarineRouteKind =
  | 'passenger_ferry'
  | 'commercial_shipping'
  | 'coastal_patrol'
  | 'fishing_grounds'
  | 'marina_recreation'
  | 'lake_shuttle';

export interface MarineRouteDefinition {
  id: string;
  code: string;
  name: string;
  kind: MarineRouteKind;
  waterDomain: 'ocean' | 'freshwater_lake';
  waterSurfaceY: number;
  vesselCategory: MarineVehicleCategory;
  originFacilityId: string;
  destinationFacilityId: string;
  headwayMinutes: number;
  waypoints: Array<{ x: number; z: number }>;
}

function facilityBerth(id: string): { x: number; z: number } {
  const f = ISLAND_MARINE_FACILITIES.find((m) => m.id === id)!;
  return { x: f.berthX, z: f.berthZ };
}

export const MARINE_ROUTES: MarineRouteDefinition[] = [
  {
    id: 'mroute_ferry_east_coast',
    code: 'F1',
    name: 'East Coast Express Ferry (Port Royale ↔ Vice Bay ↔ Paradise Beach)',
    kind: 'passenger_ferry',
    waterDomain: 'ocean',
    waterSurfaceY: OCEAN_Y,
    vesselCategory: 'passenger_ferry',
    originFacilityId: 'mar_port_royale_ferry',
    destinationFacilityId: 'mar_paradise_private_marina',
    headwayMinutes: 15,
    waypoints: buildWaterSafeOceanPath([
      facilityBerth('mar_port_royale_ferry'),
      { x: 1600, z: 6800 },
      facilityBerth('mar_eastern_industrial_jetty'),
      { x: 1400, z: 1600 },
      facilityBerth('mar_vice_bay_yacht_ferry'),
      { x: 1200, z: -4200 },
      facilityBerth('mar_paradise_private_marina'),
    ], 260),
  },
  {
    id: 'mroute_ferry_south_bay',
    code: 'F2',
    name: 'Southern Resort Ferry (Port Royale ↔ Silver Sands ↔ Oceanview Bay)',
    kind: 'passenger_ferry',
    waterDomain: 'ocean',
    waterSurfaceY: OCEAN_Y,
    vesselCategory: 'passenger_ferry',
    originFacilityId: 'mar_port_royale_ferry',
    destinationFacilityId: 'mar_oceanview_ferry_marina',
    headwayMinutes: 20,
    waypoints: buildWaterSafeOceanPath([
      facilityBerth('mar_port_royale_ferry'),
      { x: -4500, z: 11200 },
      facilityBerth('mar_silver_sands_fishing'),
      { x: -16500, z: 10800 },
      facilityBerth('mar_oceanview_ferry_marina'),
    ], 260),
  },
  {
    id: 'mroute_intl_container_lane',
    code: 'CS1',
    name: 'International Deep-Water Container Shipping Lane',
    kind: 'commercial_shipping',
    waterDomain: 'ocean',
    waterSurfaceY: OCEAN_Y,
    vesselCategory: 'container_ship',
    originFacilityId: 'mar_port_royale_container',
    destinationFacilityId: 'mar_port_royale_intl',
    headwayMinutes: 45,
    waypoints: buildWaterSafeOceanPath([
      facilityBerth('mar_port_royale_container'),
      { x: 2600, z: 11500 },
      { x: 4600, z: 4500 },
      { x: 4200, z: -5500 },
      { x: 2200, z: 11200 },
      facilityBerth('mar_port_royale_intl'),
    ], 550),
  },
  {
    id: 'mroute_cargo_clearwater',
    code: 'CG2',
    name: 'Port Royale ↔ Clearwater Fjord Coastal Cargo Corridor',
    kind: 'commercial_shipping',
    waterDomain: 'ocean',
    waterSurfaceY: OCEAN_Y,
    vesselCategory: 'cargo_ship',
    originFacilityId: 'mar_port_royale_intl',
    destinationFacilityId: 'mar_clearwater_cargo_harbor',
    headwayMinutes: 60,
    waypoints: buildWaterSafeOceanPath([
      facilityBerth('mar_port_royale_intl'),
      { x: 3200, z: 8500 },
      { x: 3500, z: -8500 },
      { x: -8500, z: -22500 },
      { x: -26500, z: -26500 },
      facilityBerth('mar_clearwater_cargo_harbor'),
    ], 480),
  },
  {
    id: 'mroute_harbor_tug_assist',
    code: 'TG1',
    name: 'Port Royale Basin Tugboat Escort Loop',
    kind: 'commercial_shipping',
    waterDomain: 'ocean',
    waterSurfaceY: OCEAN_Y,
    vesselCategory: 'tugboat',
    originFacilityId: 'mar_port_royale_container',
    destinationFacilityId: 'mar_port_royale_ferry',
    headwayMinutes: 12,
    waypoints: buildWaterSafeOceanPath([
      facilityBerth('mar_port_royale_container'),
      { x: -300, z: 8600 },
      { x: 850, z: 8500 },
      facilityBerth('mar_port_royale_ferry'),
    ], 240),
  },
  {
    id: 'mroute_coast_guard_patrol',
    code: 'CGP',
    name: 'Coast Guard Perimeter Maritime Patrol',
    kind: 'coastal_patrol',
    waterDomain: 'ocean',
    waterSurfaceY: OCEAN_Y,
    vesselCategory: 'coast_guard',
    originFacilityId: 'mar_port_royale_ferry',
    destinationFacilityId: 'mar_vice_bay_yacht_ferry',
    headwayMinutes: 25,
    waypoints: buildWaterSafeOceanPath([
      facilityBerth('mar_port_royale_ferry'),
      { x: 2200, z: 5400 },
      facilityBerth('mar_vice_bay_yacht_ferry'),
      { x: 2400, z: -3200 },
      { x: 2800, z: 3200 },
      facilityBerth('mar_port_royale_ferry'),
    ], 320),
  },
  {
    id: 'mroute_marine_service_buoys',
    code: 'MS1',
    name: 'Harbor Pilot & Navigation Buoy Service Loop',
    kind: 'coastal_patrol',
    waterDomain: 'ocean',
    waterSurfaceY: OCEAN_Y,
    vesselCategory: 'marine_service',
    originFacilityId: 'mar_vice_bay_yacht_ferry',
    destinationFacilityId: 'mar_eastern_industrial_jetty',
    headwayMinutes: 30,
    waypoints: buildWaterSafeOceanPath([
      facilityBerth('mar_vice_bay_yacht_ferry'),
      { x: 1150, z: 1450 },
      facilityBerth('mar_eastern_industrial_jetty'),
      { x: 1450, z: 2400 },
      facilityBerth('mar_vice_bay_yacht_ferry'),
    ], 240),
  },
  {
    id: 'mroute_silver_sands_fishing',
    code: 'FS1',
    name: 'Silver Sands Offshore Fishing Grounds Circuit',
    kind: 'fishing_grounds',
    waterDomain: 'ocean',
    waterSurfaceY: OCEAN_Y,
    vesselCategory: 'fishing_boat',
    originFacilityId: 'mar_silver_sands_fishing',
    destinationFacilityId: 'mar_silver_sands_fishing',
    headwayMinutes: 35,
    waypoints: buildWaterSafeOceanPath([
      facilityBerth('mar_silver_sands_fishing'),
      { x: -8200, z: 12200 },
      { x: -12400, z: 12800 },
      facilityBerth('mar_silver_sands_fishing'),
    ], 300),
  },
  {
    id: 'mroute_vice_bay_yacht_cruise',
    code: 'YC1',
    name: 'Vice Bay & Paradise Luxury Yacht Charter',
    kind: 'marina_recreation',
    waterDomain: 'ocean',
    waterSurfaceY: OCEAN_Y,
    vesselCategory: 'yacht',
    originFacilityId: 'mar_vice_bay_yacht_ferry',
    destinationFacilityId: 'mar_paradise_private_marina',
    headwayMinutes: 22,
    waypoints: buildWaterSafeOceanPath([
      facilityBerth('mar_vice_bay_yacht_ferry'),
      { x: 1650, z: -2200 },
      facilityBerth('mar_paradise_private_marina'),
      { x: 1900, z: -5000 },
      facilityBerth('mar_vice_bay_yacht_ferry'),
    ], 280),
  },
  {
    id: 'mroute_oceanview_sailboat',
    code: 'SB1',
    name: 'Oceanview Bay & Westridge Sailing Regatta Loop',
    kind: 'marina_recreation',
    waterDomain: 'ocean',
    waterSurfaceY: OCEAN_Y,
    vesselCategory: 'sailboat',
    originFacilityId: 'mar_oceanview_ferry_marina',
    destinationFacilityId: 'mar_westridge_coastal_dock',
    headwayMinutes: 28,
    waypoints: buildWaterSafeOceanPath([
      facilityBerth('mar_oceanview_ferry_marina'),
      { x: -23800, z: 3600 },
      facilityBerth('mar_westridge_coastal_dock'),
      { x: -24200, z: 2200 },
      facilityBerth('mar_oceanview_ferry_marina'),
    ], 300),
  },
  {
    id: 'mroute_vice_bay_speedboat',
    code: 'SP1',
    name: 'Vice Bay Offshore Speedboat Run',
    kind: 'marina_recreation',
    waterDomain: 'ocean',
    waterSurfaceY: OCEAN_Y,
    vesselCategory: 'speedboat',
    originFacilityId: 'mar_vice_bay_yacht_ferry',
    destinationFacilityId: 'mar_vice_bay_yacht_ferry',
    headwayMinutes: 10,
    waypoints: buildWaterSafeOceanPath([
      facilityBerth('mar_vice_bay_yacht_ferry'),
      { x: 1400, z: -900 },
      { x: 1600, z: 1200 },
      facilityBerth('mar_vice_bay_yacht_ferry'),
    ], 240),
  },
  {
    id: 'mroute_paradise_pwc_loop',
    code: 'PW1',
    name: 'Paradise Lagoon Recreational Watercraft Circuit',
    kind: 'marina_recreation',
    waterDomain: 'ocean',
    waterSurfaceY: OCEAN_Y,
    vesselCategory: 'recreational_watercraft',
    originFacilityId: 'mar_paradise_private_marina',
    destinationFacilityId: 'mar_paradise_private_marina',
    headwayMinutes: 8,
    waypoints: buildWaterSafeOceanPath([
      facilityBerth('mar_paradise_private_marina'),
      { x: -200, z: -8400 },
      { x: 400, z: -7200 },
      facilityBerth('mar_paradise_private_marina'),
    ], 220),
  },
  {
    id: 'mroute_zenith_lake_motorboat',
    code: 'ZL1',
    name: 'Zenith Lake Freshwater Scenic Shuttle Loop',
    kind: 'lake_shuttle',
    waterDomain: 'freshwater_lake',
    waterSurfaceY: ZENITH_LAKE_SPEC.waterSurfaceY,
    vesselCategory: 'motorboat',
    originFacilityId: 'mar_zenith_lake_dock',
    destinationFacilityId: 'mar_zenith_lake_dock',
    headwayMinutes: 12,
    waypoints: [
      { x: ZENITH_LAKE_SPEC.cx, z: ZENITH_LAKE_SPEC.cz + 340 },
      { x: ZENITH_LAKE_SPEC.cx + 420, z: ZENITH_LAKE_SPEC.cz },
      { x: ZENITH_LAKE_SPEC.cx, z: ZENITH_LAKE_SPEC.cz - 340 },
      { x: ZENITH_LAKE_SPEC.cx - 420, z: ZENITH_LAKE_SPEC.cz },
      { x: ZENITH_LAKE_SPEC.cx, z: ZENITH_LAKE_SPEC.cz + 340 },
    ],
  },
  {
    id: 'mroute_lakewood_motorboat',
    code: 'LW1',
    name: 'Lakewood Basin Freshwater Cruiser Loop',
    kind: 'lake_shuttle',
    waterDomain: 'freshwater_lake',
    waterSurfaceY: LAKEWOOD_BASIN_SPEC.waterSurfaceY,
    vesselCategory: 'motorboat',
    originFacilityId: 'mar_lakewood_river_dock',
    destinationFacilityId: 'mar_lakewood_river_dock',
    headwayMinutes: 14,
    waypoints: [
      { x: LAKEWOOD_BASIN_SPEC.cx, z: LAKEWOOD_BASIN_SPEC.cz + 260 },
      { x: LAKEWOOD_BASIN_SPEC.cx + 300, z: LAKEWOOD_BASIN_SPEC.cz },
      { x: LAKEWOOD_BASIN_SPEC.cx, z: LAKEWOOD_BASIN_SPEC.cz - 260 },
      { x: LAKEWOOD_BASIN_SPEC.cx - 300, z: LAKEWOOD_BASIN_SPEC.cz },
      { x: LAKEWOOD_BASIN_SPEC.cx, z: LAKEWOOD_BASIN_SPEC.cz + 260 },
    ],
  },
];

// ============================================================================
// WATER SURFACE BUOYANCY PHYSICS & MARINE TRAFFIC ENGINE
// ============================================================================

export function sampleWaterWaveHeight(
  x: number,
  z: number,
  elapsedSec: number,
  waterDomain: 'ocean' | 'freshwater_lake'
): number {
  const amp = waterDomain === 'ocean' ? 0.34 : 0.09;
  const w1 = Math.sin(x * 0.018 + elapsedSec * 1.45) * amp;
  const w2 = Math.cos(z * 0.022 - elapsedSec * 1.15) * (amp * 0.65);
  return w1 + w2;
}

export type VesselOperationalState =
  | 'moored_at_dock'
  | 'undocking'
  | 'cruising'
  | 'approaching_dock'
  | 'docking';

export interface ActiveVesselState {
  id: string;
  name: string;
  routeId: string;
  category: MarineVehicleCategory;
  waterDomain: 'ocean' | 'freshwater_lake';
  state: VesselOperationalState;
  stateTimerSec: number;
  direction: 1 | -1;
  waypointIndex: number;
  x: number;
  y: number;
  z: number;
  headingRad: number;
  pitchRad: number;
  rollRad: number;
  speedMs: number;
  speedKnots: number;
  throttle: number; // -1..1
  passengersOnBoard: number;
  cargoTonsOnBoard: number;
  totalDistanceM: number;
}

export class MarinePhysicsAndTrafficEngine {
  private vessels: ActiveVesselState[] = [];
  private elapsedSec = 0;
  private completedDockings = 0;

  constructor() {
    this.reset();
  }

  public reset(): void {
    this.elapsedSec = 0;
    this.completedDockings = 0;

    this.vessels = MARINE_ROUTES.map((route, idx) => {
      const spec = MARINE_VEHICLE_CATEGORIES[route.vesselCategory];
      const startWpIdx = Math.min(route.waypoints.length - 2, idx % Math.max(1, route.waypoints.length - 1));
      const p0 = route.waypoints[startWpIdx];
      const p1 = route.waypoints[Math.min(route.waypoints.length - 1, startWpIdx + 1)];
      const heading = Math.atan2(p1.x - p0.x, p1.z - p0.z);
      const cruiseMs = (spec.maxSpeedKnots * 0.514444) * 0.78;

      return {
        id: `vsl_${route.id}`,
        name: `${route.code} ${spec.displayName}`,
        routeId: route.id,
        category: route.vesselCategory,
        waterDomain: route.waterDomain,
        state: 'cruising',
        stateTimerSec: 0,
        direction: 1,
        waypointIndex: startWpIdx + 1,
        x: p0.x,
        y: route.waterSurfaceY,
        z: p0.z,
        headingRad: heading,
        pitchRad: 0,
        rollRad: 0,
        speedMs: cruiseMs,
        speedKnots: Math.round((cruiseMs / 0.514444) * 10) / 10,
        throttle: 0.75,
        passengersOnBoard: Math.round(spec.passengerCapacity * 0.55),
        cargoTonsOnBoard: Math.round(spec.cargoCapacityTons * 0.7),
        totalDistanceM: 0,
      };
    });
  }

  public step(dtSec: number, gameHour = 12): void {
    const dt = Math.max(0.001, Math.min(0.25, dtSec));
    this.elapsedSec += dt;
    const isPeak = (gameHour >= 7 && gameHour <= 10) || (gameHour >= 16 && gameHour <= 20);

    for (const v of this.vessels) {
      const route = MARINE_ROUTES.find((r) => r.id === v.routeId);
      if (!route) continue;
      const spec = MARINE_VEHICLE_CATEGORIES[v.category];
      const maxSpeedMs = spec.maxSpeedKnots * 0.514444;

      if (v.state === 'moored_at_dock') {
        v.speedMs = Math.max(0, v.speedMs - spec.thrustMs2 * 1.4 * dt);
        v.throttle = 0;
        v.stateTimerSec -= dt;
        if (v.stateTimerSec <= 0) {
          v.state = 'undocking';
          v.stateTimerSec = 2.5;
          v.direction = v.direction === 1 ? -1 : 1;
          v.waypointIndex = v.direction === 1 ? 1 : route.waypoints.length - 2;
          if (spec.passengerCapacity > 10) {
            v.passengersOnBoard = Math.round(spec.passengerCapacity * (isPeak ? 0.82 : 0.48));
          }
          if (spec.cargoCapacityTons > 50) {
            v.cargoTonsOnBoard = Math.round(spec.cargoCapacityTons * (0.6 + 0.3 * Math.abs(Math.sin(this.elapsedSec))));
          }
        }
      } else if (v.state === 'undocking') {
        // Gentle reverse/outward thrust before turning onto channel heading
        v.throttle = 0.35;
        v.speedMs = Math.min(maxSpeedMs * 0.35, v.speedMs + spec.thrustMs2 * 0.4 * dt);
        v.stateTimerSec -= dt;
        if (v.stateTimerSec <= 0) {
          v.state = 'cruising';
        }
      } else {
        const target = route.waypoints[v.waypointIndex] ?? route.waypoints[0];
        const dx = target.x - v.x;
        const dz = target.z - v.z;
        const distToTarget = Math.hypot(dx, dz);
        const isTerminalWp =
          (v.direction === 1 && v.waypointIndex === route.waypoints.length - 1) ||
          (v.direction === -1 && v.waypointIndex === 0);

        const desiredHeading = Math.atan2(dx, dz);
        let diff = desiredHeading - v.headingRad;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;

        // Rudder turning rate clamped realistically by vessel class
        const maxTurn = spec.maxTurnRateRadPerSec * dt;
        v.headingRad += Math.max(-maxTurn, Math.min(maxTurn, diff));

        // Hydrodynamic acceleration + drag
        const desiredFrac = isTerminalWp && distToTarget < 140 ? Math.max(0.2, distToTarget / 140) : 0.85;
        v.throttle = desiredFrac;
        const accel = spec.thrustMs2 * desiredFrac - spec.hydroDrag * v.speedMs;
        v.speedMs = Math.max(0, Math.min(maxSpeedMs, v.speedMs + accel * dt));

        // Advance position with shoreline/land avoidance check
        const nextX = v.x + Math.sin(v.headingRad) * v.speedMs * dt;
        const nextZ = v.z + Math.cos(v.headingRad) * v.speedMs * dt;
        const safeWater =
          v.waterDomain === 'ocean'
            ? getCoastlineSignedDistance(nextX, nextZ) < -40
            : sampleWaterBodyAt(nextX, nextZ).inWater;

        if (safeWater) {
          v.totalDistanceM += Math.hypot(nextX - v.x, nextZ - v.z);
          v.x = nextX;
          v.z = nextZ;
        } else {
          // Gently steer back toward navigable waypoint if shoreline detected
          const nudged =
            v.waterDomain === 'ocean'
              ? projectToNavigableOceanWater(nextX, nextZ, 180)
              : { x: target.x, z: target.z };
          v.x = v.x + (nudged.x - v.x) * Math.min(1, dt * 1.5);
          v.z = v.z + (nudged.z - v.z) * Math.min(1, dt * 1.5);
        }

        if (distToTarget < Math.max(35, spec.lengthM * 0.9)) {
          if (isTerminalWp) {
            v.state = 'moored_at_dock';
            v.stateTimerSec = v.category === 'passenger_ferry' ? 6.0 : 8.5;
            this.completedDockings++;
          } else {
            v.waypointIndex += v.direction;
          }
        } else if (isTerminalWp && distToTarget < 140) {
          v.state = 'approaching_dock';
        } else {
          v.state = 'cruising';
        }
      }

      // Buoyancy heave, wave pitch & beam roll scaled by vessel size
      const waveY = sampleWaterWaveHeight(v.x, v.z, this.elapsedSec, v.waterDomain);
      const aheadWaveY = sampleWaterWaveHeight(
        v.x + Math.sin(v.headingRad) * (spec.lengthM * 0.45),
        v.z + Math.cos(v.headingRad) * (spec.lengthM * 0.45),
        this.elapsedSec,
        v.waterDomain
      );
      const sideWaveY = sampleWaterWaveHeight(
        v.x + Math.cos(v.headingRad) * (spec.beamM * 0.45),
        v.z - Math.sin(v.headingRad) * (spec.beamM * 0.45),
        this.elapsedSec,
        v.waterDomain
      );

      const stabilityDamping = Math.max(0.22, Math.min(1.0, 14 / spec.lengthM));
      v.y = route.waterSurfaceY + waveY * stabilityDamping;
      v.pitchRad = Math.atan2(aheadWaveY - waveY, Math.max(3, spec.lengthM * 0.45)) * stabilityDamping;
      v.rollRad = Math.atan2(sideWaveY - waveY, Math.max(2, spec.beamM * 0.45)) * stabilityDamping;
      v.speedKnots = Math.round((v.speedMs / 0.514444) * 10) / 10;
    }
  }

  public getVessels(): readonly ActiveVesselState[] {
    return this.vessels;
  }

  public getMetrics(): {
    activeVesselCount: number;
    completedDockings: number;
    totalMarinePassengers: number;
    totalCargoTonsAtSea: number;
  } {
    let pax = 0;
    let cargo = 0;
    for (const v of this.vessels) {
      pax += v.passengersOnBoard;
      cargo += v.cargoTonsOnBoard;
    }
    return {
      activeVesselCount: this.vessels.length,
      completedDockings: this.completedDockings,
      totalMarinePassengers: pax,
      totalCargoTonsAtSea: cargo,
    };
  }
}

// ============================================================================
// MARINE WATER-ONLY ROUTE PLANNER
// ============================================================================

export interface MarineRoutePlan {
  reachable: boolean;
  fromFacility: MarineFacilityDefinition;
  toFacility: MarineFacilityDefinition;
  distanceKm: number;
  distanceNauticalMiles: number;
  estimatedMinutes: number;
  fareCredits: number;
  waypoints: Array<{ x: number; z: number }>;
  allWaypointsInWater: boolean;
}

export function computeMarineRoute(
  fromFacilityId: string,
  toFacilityId: string
): MarineRoutePlan | null {
  const from = ISLAND_MARINE_FACILITIES.find((f) => f.id === fromFacilityId);
  const to = ISLAND_MARINE_FACILITIES.find((f) => f.id === toFacilityId);
  if (!from || !to) return null;

  if (from.waterDomain !== to.waterDomain) {
    return {
      reachable: false,
      fromFacility: from,
      toFacility: to,
      distanceKm: 0,
      distanceNauticalMiles: 0,
      estimatedMinutes: 0,
      fareCredits: 0,
      waypoints: [],
      allWaypointsInWater: true,
    };
  }

  // Construct strictly offshore water arc around island center from origin angle to destination angle
  if (from.waterDomain === 'ocean') {
    const a0 = Math.atan2(from.berthZ - ISLAND_APPROX_CENTER.z, from.berthX - ISLAND_APPROX_CENTER.x);
    const a1 = Math.atan2(to.berthZ - ISLAND_APPROX_CENTER.z, to.berthX - ISLAND_APPROX_CENTER.x);
    let delta = a1 - a0;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;

    const r0 = Math.hypot(from.berthX - ISLAND_APPROX_CENTER.x, from.berthZ - ISLAND_APPROX_CENTER.z);
    const r1 = Math.hypot(to.berthX - ISLAND_APPROX_CENTER.x, to.berthZ - ISLAND_APPROX_CENTER.z);
    const steps = Math.max(4, Math.ceil(Math.abs(delta) * 14));
    const rawPts: Array<{ x: number; z: number }> = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const a = a0 + delta * t;
      const r = r0 + (r1 - r0) * t;
      rawPts.push({
        x: ISLAND_APPROX_CENTER.x + Math.cos(a) * r,
        z: ISLAND_APPROX_CENTER.z + Math.sin(a) * r,
      });
    }
    const waypoints = buildWaterSafeOceanPath(rawPts, 240);
    let totalM = 0;
    let allWater = true;
    for (let i = 0; i < waypoints.length; i++) {
      if (getCoastlineSignedDistance(waypoints[i].x, waypoints[i].z) >= 0) allWater = false;
      if (i > 0) {
        totalM += Math.hypot(waypoints[i].x - waypoints[i - 1].x, waypoints[i].z - waypoints[i - 1].z);
      }
    }
    const km = Math.round((totalM / 1000) * 100) / 100;
    const nm = Math.round((totalM / 1852) * 100) / 100;
    const estMin = Math.round((nm / 24) * 60 * 10) / 10;
    const fare = Math.max(12, Math.round(from.ferryFareCredits + km * 0.85));

    return {
      reachable: true,
      fromFacility: from,
      toFacility: to,
      distanceKm: km,
      distanceNauticalMiles: nm,
      estimatedMinutes: estMin,
      fareCredits: fare,
      waypoints,
      allWaypointsInWater: allWater,
    };
  }

  // Freshwater lake route
  const distM = Math.hypot(to.berthX - from.berthX, to.berthZ - from.berthZ);
  return {
    reachable: from.id === to.id,
    fromFacility: from,
    toFacility: to,
    distanceKm: Math.round((distM / 1000) * 100) / 100,
    distanceNauticalMiles: Math.round((distM / 1852) * 100) / 100,
    estimatedMinutes: 6,
    fareCredits: from.ferryFareCredits,
    waypoints: [{ x: from.berthX, z: from.berthZ }],
    allWaypointsInWater: true,
  };
}

// ============================================================================
// MARINE INTERACTABLES (FERRY BOARDING, BOAT CHARTER, PORT CARGO DISPATCH)
// ============================================================================

export interface MarineInteractionResult {
  message: string;
  creditDelta: number;
  teleportTarget?: { x: number; y: number; z: number };
}

interface MarineInteractableMeta {
  kind: 'ferry_travel' | 'cargo_shipping' | 'lake_cruise';
  fromFacilityId: string;
  toFacilityId?: string;
  creditDelta: number;
}

const MARINE_META = new Map<string, MarineInteractableMeta>();

function buildMarineInteractables(): ViceBayInteractable[] {
  const list: ViceBayInteractable[] = [];
  const ferryLinks: Array<{ from: string; to: string }> = [
    { from: 'mar_port_royale_ferry', to: 'mar_vice_bay_yacht_ferry' },
    { from: 'mar_vice_bay_yacht_ferry', to: 'mar_paradise_private_marina' },
    { from: 'mar_paradise_private_marina', to: 'mar_port_royale_ferry' },
    { from: 'mar_silver_sands_fishing', to: 'mar_oceanview_ferry_marina' },
    { from: 'mar_oceanview_ferry_marina', to: 'mar_port_royale_ferry' },
    { from: 'mar_westridge_coastal_dock', to: 'mar_oceanview_ferry_marina' },
    { from: 'mar_clearwater_cargo_harbor', to: 'mar_port_royale_ferry' },
  ];

  for (const link of ferryLinks) {
    const from = ISLAND_MARINE_FACILITIES.find((f) => f.id === link.from)!;
    const to = ISLAND_MARINE_FACILITIES.find((f) => f.id === link.to)!;
    const id = `int_mar_ferry_${from.id}`;
    MARINE_META.set(id, {
      kind: 'ferry_travel',
      fromFacilityId: from.id,
      toFacilityId: to.id,
      creditDelta: -from.ferryFareCredits,
    });
    list.push({
      id,
      buildingId: from.id,
      buildingName: from.name,
      type: 'bus_stop',
      label: `Passenger Ferry to ${to.name}`,
      promptAction: `Board Ferry to ${to.regionName} (-$${from.ferryFareCredits})`,
      x: from.dockX,
      y: from.dockY,
      z: from.dockZ,
      radius: 12,
      creditDelta: -from.ferryFareCredits,
      targetPos: { x: to.dockX, y: to.dockY + 0.5, z: to.dockZ },
      detailText: `Scheduled passenger ferry from ${from.name} to ${to.name}.`,
    });
  }

  // Commercial shipping cargo dispatch at Port Royale Container & Eastern Frontier Jetty
  for (const cargoId of ['mar_port_royale_container', 'mar_eastern_industrial_jetty']) {
    const fac = ISLAND_MARINE_FACILITIES.find((f) => f.id === cargoId)!;
    const id = `int_mar_cargo_${fac.id}`;
    MARINE_META.set(id, {
      kind: 'cargo_shipping',
      fromFacilityId: fac.id,
      creditDelta: 135,
    });
    list.push({
      id,
      buildingId: fac.id,
      buildingName: fac.name,
      type: 'service_desk',
      label: `${fac.name} — Clear Container Vessel Manifest`,
      promptAction: 'Dispatch Maritime Cargo Shipment (+$135)',
      x: fac.dockX,
      y: fac.dockY,
      z: fac.dockZ,
      radius: 12,
      creditDelta: 135,
      detailText: `Harbor master cleared shipping containers for departure at ${fac.name}.`,
    });
  }

  // Freshwater lake cruise at Zenith Lake & Lakewood
  for (const lakeId of ['mar_zenith_lake_dock', 'mar_lakewood_river_dock']) {
    const fac = ISLAND_MARINE_FACILITIES.find((f) => f.id === lakeId)!;
    const id = `int_mar_lake_${fac.id}`;
    MARINE_META.set(id, {
      kind: 'lake_cruise',
      fromFacilityId: fac.id,
      creditDelta: -fac.ferryFareCredits,
    });
    list.push({
      id,
      buildingId: fac.id,
      buildingName: fac.name,
      type: 'service_desk',
      label: `${fac.name} — Scenic Boat Tour`,
      promptAction: `Take Freshwater Boat Cruise (-$${fac.ferryFareCredits})`,
      x: fac.dockX,
      y: fac.dockY,
      z: fac.dockZ,
      radius: 11,
      creditDelta: -fac.ferryFareCredits,
      healthRestore: 15,
      detailText: `Relaxing scenic freshwater motorboat loop across ${fac.regionName}.`,
    });
  }

  return list;
}

export const MARINE_INTERACTABLES: ViceBayInteractable[] = buildMarineInteractables();

export function executeMarineInteraction(interactableId: string): MarineInteractionResult | null {
  const meta = MARINE_META.get(interactableId);
  if (!meta) return null;
  const from = ISLAND_MARINE_FACILITIES.find((f) => f.id === meta.fromFacilityId);
  if (!from) return null;

  if (meta.kind === 'cargo_shipping') {
    return {
      message: `${from.name}: Container shipping manifest cleared for tugboat escort (+$${meta.creditDelta}).`,
      creditDelta: meta.creditDelta,
    };
  }
  if (meta.kind === 'lake_cruise') {
    return {
      message: `Completed scenic freshwater cruise from ${from.name} (+15 stamina/rest, -$${Math.abs(meta.creditDelta)}).`,
      creditDelta: meta.creditDelta,
    };
  }
  const to = ISLAND_MARINE_FACILITIES.find((f) => f.id === meta.toFacilityId);
  if (!to) return null;
  const plan = computeMarineRoute(from.id, to.id);
  const nmStr = plan ? `${plan.distanceNauticalMiles.toFixed(1)} NM · ~${plan.estimatedMinutes.toFixed(0)} min` : 'Direct';
  return {
    message: `Ferry docked at ${to.name} (${to.regionName}, ${nmStr}, -$${Math.abs(meta.creditDelta)}).`,
    creditDelta: meta.creditDelta,
    teleportTarget: { x: to.dockX, y: to.dockY + 0.5, z: to.dockZ },
  };
}

// ============================================================================
// SELF-AUDIT
// ============================================================================

export interface MarineNetworkAudit {
  facilityCount: number;
  facilityCategoriesCovered: MarineFacilityCategory[];
  vehicleCategoriesCovered: MarineVehicleCategory[];
  routeCount: number;
  allOceanWaypointsStrictlyInWater: boolean;
  allLakeWaypointsStrictlyInWater: boolean;
}

export function auditMarineNetwork(): MarineNetworkAudit {
  let allOceanWater = true;
  let allLakeWater = true;

  for (const r of MARINE_ROUTES) {
    for (const wp of r.waypoints) {
      if (r.waterDomain === 'ocean') {
        if (getCoastlineSignedDistance(wp.x, wp.z) >= 0) {
          allOceanWater = false;
        }
      } else {
        if (!sampleWaterBodyAt(wp.x, wp.z).inWater) {
          allLakeWater = false;
        }
      }
    }
  }

  return {
    facilityCount: ISLAND_MARINE_FACILITIES.length,
    facilityCategoriesCovered: Array.from(new Set(ISLAND_MARINE_FACILITIES.map((f) => f.category))),
    vehicleCategoriesCovered: Array.from(new Set(MARINE_ROUTES.map((r) => r.vesselCategory))),
    routeCount: MARINE_ROUTES.length,
    allOceanWaypointsStrictlyInWater: allOceanWater,
    allLakeWaypointsStrictlyInWater: allLakeWater,
  };
}
