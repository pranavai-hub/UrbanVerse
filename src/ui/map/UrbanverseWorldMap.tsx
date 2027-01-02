import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles, Waves } from 'lucide-react';
import { useGameStore } from '../../stores/useGameStore';
import {
  ISLAND_SETTLEMENTS,
  ISLAND_WORLD_BOUNDS,
  SettlementLocation,
  getCoastlineSignedDistance,
  sampleBiomeAndHeight,
  sampleWaterBodyAt,
} from '../../game/world/islandGeography';
import { ROAD_GRAPH_EDGES, ROAD_GRAPH_NODES } from '../../game/navigation/GPSManager';
import { getRoadCategorySpec } from '../../game/navigation/roadNetworkAudit';
import {
  HIGHWAY_INTERCHANGES,
  HIGHWAY_SERVICE_PLAZAS,
  HIGHWAY_TOLL_PLAZAS,
} from '../../game/navigation/highwayNetwork';
import {
  RAILWAY_CORRIDORS,
  RAILWAY_STATIONS,
} from '../../game/transport/railwayMetroNetwork';
import {
  FLIGHT_ROUTES,
  ISLAND_AIRPORTS,
  ISLAND_HELIPADS,
} from '../../game/transport/aviationNetwork';
import {
  ISLAND_MARINE_FACILITIES,
  MARINE_ROUTES,
} from '../../game/transport/marineNetwork';
import {
  ISLAND_GEOGRAPHY_AUDIT,
  TEN_ISLAND_ZONES,
  VICE_BAY_BUILDINGS,
  METROVALE_12_DISTRICTS,
  METROVALE_LANDMARK_BUILDINGS,
  SUNRIDGE_10_DISTRICTS,
  SUNRIDGE_LANDMARK_BUILDINGS,
  IRONRIDGE_12_DISTRICTS,
  IRONRIDGE_LANDMARK_BUILDINGS,
  PARADISE_12_DISTRICTS,
  PARADISE_LANDMARK_BUILDINGS,
  EVERGREEN_12_DISTRICTS,
  EVERGREEN_LANDMARK_BUILDINGS,
  FROSTPEAK_12_DISTRICTS,
  FROSTPEAK_LANDMARK_BUILDINGS,
  ZENITH_12_DISTRICTS,
  ZENITH_LANDMARK_BUILDINGS,
  RIVERVIEW_12_DISTRICTS,
  RIVERVIEW_LANDMARK_BUILDINGS,
  AIRPORT_12_DISTRICTS,
  AIRPORT_LANDMARK_BUILDINGS,
  WESTRIDGE_12_DISTRICTS,
  WESTRIDGE_LANDMARK_BUILDINGS,
  OCEANVIEW_12_DISTRICTS,
  OCEANVIEW_LANDMARK_BUILDINGS,
  SILVER_SANDS_12_DISTRICTS,
  SILVER_SANDS_LANDMARK_BUILDINGS,
  DREAMLAND_12_DISTRICTS,
  DREAMLAND_LANDMARK_BUILDINGS,
  GREENFIELD_12_DISTRICTS,
  GREENFIELD_LANDMARK_BUILDINGS,
  PORT_ROYALE_12_DISTRICTS,
  PORT_ROYALE_LANDMARK_BUILDINGS,
  EASTERN_FRONTIER_12_DISTRICTS,
  EASTERN_FRONTIER_LANDMARK_BUILDINGS,
} from '../../game/world/cities/worldData';
import {
  VICE_BAY_18_DISTRICTS,
  VICE_BAY_MAIN_ATTRACTION,
} from '../../game/world/viceBayDistricts';
import { VICE_BAY_BUS_STOPS } from '../../game/world/viceBayInteractions';
import {
  PUBLIC_BUS_ROUTES,
  PUBLIC_BUS_STOP_BY_ID,
  PUBLIC_BUS_TERMINALS,
} from '../../game/transport/publicTransportNetwork';
import { METROVALE_BUS_STOPS } from '../../game/world/metrovaleCity';
import { SUNRIDGE_BUS_STOPS } from '../../game/world/sunridgeHills';
import { IRONRIDGE_BUS_STOPS } from '../../game/world/ironridgeIndustrial';
import { PARADISE_BUS_STOPS } from '../../game/world/paradiseBeach';
import { EVERGREEN_BUS_STOPS } from '../../game/world/evergreenForest';
import { FROSTPEAK_BUS_STOPS } from '../../game/world/frostpeakMountains';
import { ZENITH_BUS_STOPS } from '../../game/world/zenithLake';
import { RIVERVIEW_BUS_STOPS } from '../../game/world/riverviewTown';
import { AIRPORT_BUS_STOPS } from '../../game/world/urbanverseAirport';
import { WESTRIDGE_BUS_STOPS } from '../../game/world/westridgeCliffs';
import { OCEANVIEW_BUS_STOPS } from '../../game/world/oceanviewBay';
import { SILVER_SANDS_BUS_STOPS } from '../../game/world/silverSandsBeach';
import { DREAMLAND_BUS_STOPS, DREAMLAND_WATER_ZONES } from '../../game/world/dreamlandEntertainment';
import {
  GREENFIELD_BUS_STOPS,
  GREENFIELD_FARM_FIELDS,
  GREENFIELD_WATER_ZONES,
} from '../../game/world/greenfieldFarms';
import { PORT_ROYALE_BUS_STOPS, PORT_ROYALE_WATER_ZONES } from '../../game/world/portRoyaleHarbor';
import {
  EASTERN_FRONTIER_BUS_STOPS,
  EASTERN_FRONTIER_ROAD_CORRIDORS,
  EASTERN_FRONTIER_WATER_ZONES,
} from '../../game/world/easternFrontier';
import { groundHeightAt } from '../../game/physics/collision';
import {
  PHASE6_PROPERTY_DATABASE,
  WorldPropertyDefinition,
} from '../../game/economy/PropertySystem';
import { LEGITIMATE_BUSINESS_CATALOG } from '../../game/economy/EconomyManager';
import {
  VEHICLE_SHOWROOMS,
  VehicleShowroomDefinition,
} from '../../game/vehicles/vehicleEcosystem';

export type MapLegendCategory =
  | 'mission'
  | 'activity'
  | 'poi'
  | 'airport'
  | 'port'
  | 'railway'
  | 'hospital'
  | 'police'
  | 'fire'
  | 'shop'
  | 'fuel'
  | 'safehouse';

export interface IslandMapHotspot {
  id: string;
  name: string;
  regionSubtitle: string;
  category: MapLegendCategory;
  /** True projected percentage X across ISLAND_WORLD_BOUNDS [0..100] */
  mapXPercent: number;
  /** True projected percentage Y across ISLAND_WORLD_BOUNDS [0..100] */
  mapYPercent: number;
  /** Real 3D open-world coordinates (1 unit = 1 metre) */
  worldX: number;
  worldZ: number;
  elevationMeters: number;
  description: string;
}

export function worldToMapPercent(wx: number, wz: number): { x: number; y: number } {
  const x = ((wx - ISLAND_WORLD_BOUNDS.minX) / ISLAND_WORLD_BOUNDS.widthMeters) * 100;
  const y = ((wz - ISLAND_WORLD_BOUNDS.minZ) / ISLAND_WORLD_BOUNDS.depthMeters) * 100;
  return {
    x: Math.max(0, Math.min(100, Number(x.toFixed(2)))),
    y: Math.max(0, Math.min(100, Number(y.toFixed(2)))),
  };
}

export const VICE_BAY_CITY_MAP_BOUNDS = {
  minX: -195,
  maxX: 145,
  minZ: -155,
  maxZ: 185,
  span: 340,
};

export function worldToViceBayPercent(wx: number, wz: number): { x: number; y: number } {
  const x = ((wx - VICE_BAY_CITY_MAP_BOUNDS.minX) / VICE_BAY_CITY_MAP_BOUNDS.span) * 100;
  const y = ((wz - VICE_BAY_CITY_MAP_BOUNDS.minZ) / VICE_BAY_CITY_MAP_BOUNDS.span) * 100;
  return {
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
  };
}

export const METROVALE_CITY_MAP_BOUNDS = {
  minX: -2630,
  maxX: -2170,
  minZ: -5630,
  maxZ: -5170,
  span: 460,
};

export function worldToMetrovalePercent(wx: number, wz: number): { x: number; y: number } {
  const x = ((wx - METROVALE_CITY_MAP_BOUNDS.minX) / METROVALE_CITY_MAP_BOUNDS.span) * 100;
  const y = ((wz - METROVALE_CITY_MAP_BOUNDS.minZ) / METROVALE_CITY_MAP_BOUNDS.span) * 100;
  return {
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
  };
}

export const SUNRIDGE_HILLS_MAP_BOUNDS = {
  minX: -13830,
  maxX: -13370,
  minZ: 5170,
  maxZ: 5630,
  span: 460,
};

export function worldToSunridgePercent(wx: number, wz: number): { x: number; y: number } {
  const x = ((wx - SUNRIDGE_HILLS_MAP_BOUNDS.minX) / SUNRIDGE_HILLS_MAP_BOUNDS.span) * 100;
  const y = ((wz - SUNRIDGE_HILLS_MAP_BOUNDS.minZ) / SUNRIDGE_HILLS_MAP_BOUNDS.span) * 100;
  return {
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
  };
}

export const IRONRIDGE_INDUSTRIAL_MAP_BOUNDS = {
  minX: -1360,
  maxX: -840,
  minZ: -3550,
  maxZ: -3030,
  span: 520,
};

export function worldToIronridgePercent(wx: number, wz: number): { x: number; y: number } {
  const x = ((wx - IRONRIDGE_INDUSTRIAL_MAP_BOUNDS.minX) / IRONRIDGE_INDUSTRIAL_MAP_BOUNDS.span) * 100;
  const y = ((wz - IRONRIDGE_INDUSTRIAL_MAP_BOUNDS.minZ) / IRONRIDGE_INDUSTRIAL_MAP_BOUNDS.span) * 100;
  return {
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
  };
}

export const PARADISE_BEACH_MAP_BOUNDS = {
  minX: -1800,
  maxX: -1300,
  minZ: -7750,
  maxZ: -7250,
  span: 500,
};

export function worldToParadisePercent(wx: number, wz: number): { x: number; y: number } {
  const x = ((wx - PARADISE_BEACH_MAP_BOUNDS.minX) / PARADISE_BEACH_MAP_BOUNDS.span) * 100;
  const y = ((wz - PARADISE_BEACH_MAP_BOUNDS.minZ) / PARADISE_BEACH_MAP_BOUNDS.span) * 100;
  return {
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
  };
}

export const EVERGREEN_FOREST_MAP_BOUNDS = {
  minX: -6650,
  maxX: -6150,
  minZ: -7450,
  maxZ: -6950,
  span: 500,
};

export function worldToEvergreenPercent(wx: number, wz: number): { x: number; y: number } {
  const x = ((wx - EVERGREEN_FOREST_MAP_BOUNDS.minX) / EVERGREEN_FOREST_MAP_BOUNDS.span) * 100;
  const y = ((wz - EVERGREEN_FOREST_MAP_BOUNDS.minZ) / EVERGREEN_FOREST_MAP_BOUNDS.span) * 100;
  return {
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
  };
}

export const FROSTPEAK_MOUNTAINS_MAP_BOUNDS = {
  minX: -11650,
  maxX: -11150,
  minZ: -9150,
  maxZ: -8650,
  span: 500,
};

export function worldToFrostpeakPercent(wx: number, wz: number): { x: number; y: number } {
  const x = ((wx - FROSTPEAK_MOUNTAINS_MAP_BOUNDS.minX) / FROSTPEAK_MOUNTAINS_MAP_BOUNDS.span) * 100;
  const y = ((wz - FROSTPEAK_MOUNTAINS_MAP_BOUNDS.minZ) / FROSTPEAK_MOUNTAINS_MAP_BOUNDS.span) * 100;
  return {
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
  };
}

export const ZENITH_LAKE_MAP_BOUNDS = {
  minX: -10650,
  maxX: -10150,
  minZ: -5600,
  maxZ: -5100,
  span: 500,
};

export function worldToZenithPercent(wx: number, wz: number): { x: number; y: number } {
  const x = ((wx - ZENITH_LAKE_MAP_BOUNDS.minX) / ZENITH_LAKE_MAP_BOUNDS.span) * 100;
  const y = ((wz - ZENITH_LAKE_MAP_BOUNDS.minZ) / ZENITH_LAKE_MAP_BOUNDS.span) * 100;
  return {
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
  };
}

export const RIVERVIEW_TOWN_MAP_BOUNDS = {
  minX: -17450,
  maxX: -16950,
  minZ: -7300,
  maxZ: -6800,
  span: 500,
};

export function worldToRiverviewPercent(wx: number, wz: number): { x: number; y: number } {
  const x = ((wx - RIVERVIEW_TOWN_MAP_BOUNDS.minX) / RIVERVIEW_TOWN_MAP_BOUNDS.span) * 100;
  const y = ((wz - RIVERVIEW_TOWN_MAP_BOUNDS.minZ) / RIVERVIEW_TOWN_MAP_BOUNDS.span) * 100;
  return {
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
  };
}

export const AIRPORT_MAP_BOUNDS = {
  minX: -17860,
  maxX: -16940,
  minZ: -2720,
  maxZ: -2080,
  width: 920,
  height: 640,
};

export function worldToAirportPercent(wx: number, wz: number): { x: number; y: number } {
  const x = ((wx - AIRPORT_MAP_BOUNDS.minX) / AIRPORT_MAP_BOUNDS.width) * 100;
  const y = ((wz - AIRPORT_MAP_BOUNDS.minZ) / AIRPORT_MAP_BOUNDS.height) * 100;
  return {
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
  };
}

export const WESTRIDGE_MAP_BOUNDS = {
  minX: -21650,
  maxX: -21150,
  minZ: -1050,
  maxZ: -550,
  span: 500,
};

export function worldToWestridgePercent(wx: number, wz: number): { x: number; y: number } {
  const x = ((wx - WESTRIDGE_MAP_BOUNDS.minX) / WESTRIDGE_MAP_BOUNDS.span) * 100;
  const y = ((wz - WESTRIDGE_MAP_BOUNDS.minZ) / WESTRIDGE_MAP_BOUNDS.span) * 100;
  return {
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
  };
}

export const OCEANVIEW_MAP_BOUNDS = {
  minX: -19450,
  maxX: -18950,
  minZ: 4950,
  maxZ: 5450,
  span: 500,
};

export function worldToOceanviewPercent(wx: number, wz: number): { x: number; y: number } {
  const x = ((wx - OCEANVIEW_MAP_BOUNDS.minX) / OCEANVIEW_MAP_BOUNDS.span) * 100;
  const y = ((wz - OCEANVIEW_MAP_BOUNDS.minZ) / OCEANVIEW_MAP_BOUNDS.span) * 100;
  return {
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
  };
}

export const SILVER_SANDS_MAP_BOUNDS = {
  minX: -10450,
  maxX: -9950,
  minZ: 9350,
  maxZ: 9850,
  span: 500,
};

export function worldToSilverSandsPercent(wx: number, wz: number): { x: number; y: number } {
  const x = ((wx - SILVER_SANDS_MAP_BOUNDS.minX) / SILVER_SANDS_MAP_BOUNDS.span) * 100;
  const y = ((wz - SILVER_SANDS_MAP_BOUNDS.minZ) / SILVER_SANDS_MAP_BOUNDS.span) * 100;
  return {
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
  };
}

export const DREAMLAND_MAP_BOUNDS = {
  minX: -6905,
  maxX: -6295,
  minZ: 4285,
  maxZ: 4895,
  span: 610,
};

export function worldToDreamlandPercent(wx: number, wz: number): { x: number; y: number } {
  const x = ((wx - DREAMLAND_MAP_BOUNDS.minX) / DREAMLAND_MAP_BOUNDS.span) * 100;
  const y = ((wz - DREAMLAND_MAP_BOUNDS.minZ) / DREAMLAND_MAP_BOUNDS.span) * 100;
  return {
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
  };
}

export const GREENFIELD_MAP_BOUNDS = {
  minX: -3925,
  maxX: -3275,
  minZ: 6260,
  maxZ: 6910,
  span: 650,
};

export function worldToGreenfieldPercent(wx: number, wz: number): { x: number; y: number } {
  const x = ((wx - GREENFIELD_MAP_BOUNDS.minX) / GREENFIELD_MAP_BOUNDS.span) * 100;
  const y = ((wz - GREENFIELD_MAP_BOUNDS.minZ) / GREENFIELD_MAP_BOUNDS.span) * 100;
  return {
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
  };
}

export const PORT_ROYALE_MAP_BOUNDS = {
  minX: -478,
  maxX: 277,
  minZ: 7065,
  maxZ: 7820,
  span: 755,
};

export function worldToPortRoyalePercent(wx: number, wz: number): { x: number; y: number } {
  const x = ((wx - PORT_ROYALE_MAP_BOUNDS.minX) / PORT_ROYALE_MAP_BOUNDS.span) * 100;
  const y = ((wz - PORT_ROYALE_MAP_BOUNDS.minZ) / PORT_ROYALE_MAP_BOUNDS.span) * 100;
  return {
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
  };
}

export const EASTERN_FRONTIER_MAP_BOUNDS = {
  minX: 140,
  maxX: 700,
  minZ: 3320,
  maxZ: 3880,
  span: 560,
};

export function worldToEasternFrontierPercent(wx: number, wz: number): { x: number; y: number } {
  const x = ((wx - EASTERN_FRONTIER_MAP_BOUNDS.minX) / EASTERN_FRONTIER_MAP_BOUNDS.span) * 100;
  const y = ((wz - EASTERN_FRONTIER_MAP_BOUNDS.minZ) / EASTERN_FRONTIER_MAP_BOUNDS.span) * 100;
  return {
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
  };
}

function mapSettlementCategory(s: SettlementLocation): MapLegendCategory {
  if (s.id === 'metrovale_city') return 'shop';
  if (s.id === 'eastern_frontier') return 'police';
  switch (s.kind) {
    case 'city':
      return 'mission';
    case 'town':
      return 'safehouse';
    case 'village':
      return 'fuel';
    case 'airport':
      return 'airport';
    case 'harbor':
      return 'port';
    case 'industrial':
      return 'railway';
    case 'beach':
      return 'activity';
    case 'landmark':
    default:
      return 'poi';
  }
}

export const URBANVERSE_MAP_HOTSPOTS: IslandMapHotspot[] = ISLAND_SETTLEMENTS.map((s) => {
  const pct = worldToMapPercent(s.x, s.z);
  return {
    id: s.id,
    name: s.name,
    regionSubtitle: s.subtitle,
    category: mapSettlementCategory(s),
    mapXPercent: pct.x,
    mapYPercent: pct.y,
    worldX: s.x,
    worldZ: s.z,
    elevationMeters: Math.round(groundHeightAt(s.x, s.z)),
    description: s.description,
  };
});

const LEGEND_ITEMS: Array<{
  id: MapLegendCategory;
  label: string;
  dotColor: string;
  symbol: string;
}> = [
  { id: 'mission', label: 'Major City', dotColor: 'text-amber-400', symbol: '★' },
  { id: 'activity', label: 'Beach / Resort', dotColor: 'text-fuchsia-400', symbol: '◆' },
  { id: 'poi', label: 'Landmark / Peak', dotColor: 'text-cyan-400', symbol: '◉' },
  { id: 'airport', label: 'Airport', dotColor: 'text-slate-100', symbol: '✈' },
  { id: 'port', label: 'Harbor / Port', dotColor: 'text-sky-300', symbol: '⚓' },
  { id: 'railway', label: 'Industrial / Rail', dotColor: 'text-amber-200', symbol: '🚆' },
  { id: 'shop', label: 'Financial Core', dotColor: 'text-yellow-300', symbol: '🛒' },
  { id: 'fuel', label: 'Rural / Farms', dotColor: 'text-amber-300', symbol: '⛽' },
  { id: 'safehouse', label: 'Town / Outpost', dotColor: 'text-emerald-300', symbol: '⌂' },
  { id: 'police', label: 'Frontier Patrol', dotColor: 'text-blue-400', symbol: '🛡' },
];

// Cached procedural island topography bitmap so reopening the world map is instant
let cachedIslandMapDataUrl: string | null = null;

function getNearestZoneIndex(wx: number, wz: number): number {
  let bestIdx = 0;
  let bestDistSq = Infinity;
  for (let i = 0; i < TEN_ISLAND_ZONES.length; i++) {
    const z = TEN_ISLAND_ZONES[i];
    const dx = wx - z.centerX;
    const dz = wz - z.centerZ;
    const dSq = dx * dx + dz * dz;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestIdx = i;
    }
  }
  return bestIdx;
}

function buildIslandTopographyDataUrl(): string {
  if (cachedIslandMapDataUrl) return cachedIslandMapDataUrl;
  const resW = 584;
  const resH = 580;
  const offscreen = document.createElement('canvas');
  offscreen.width = resW;
  offscreen.height = resH;
  const ctx = offscreen.getContext('2d');
  if (!ctx) return '';

  const img = ctx.createImageData(resW, resH);
  const data = img.data;
  const stepX = ISLAND_WORLD_BOUNDS.widthMeters / resW;
  const stepZ = ISLAND_WORLD_BOUNDS.depthMeters / resH;
  const zoneGrid = new Int8Array(resW * resH);
  zoneGrid.fill(-1);

  for (let py = 0; py < resH; py++) {
    const wz = ISLAND_WORLD_BOUNDS.minZ + (py + 0.5) * stepZ;
    for (let px = 0; px < resW; px++) {
      const wx = ISLAND_WORLD_BOUNDS.minX + (px + 0.5) * stepX;
      const coastDist = getCoastlineSignedDistance(wx, wz);
      const sample = sampleBiomeAndHeight(wx, wz);
      const water = sampleWaterBodyAt(wx, wz);
      const pixelIdx = py * resW + px;
      const idx = pixelIdx * 4;

      let r = 8;
      let g = 34;
      let b = 68;

      if (!sample.isLand) {
        // Shallow turquoise coastal shelf blending into deep ocean
        const shelfT = Math.max(0, Math.min(1, (-coastDist) / 480));
        const depthT = Math.max(0, Math.min(1, (-sample.height) / 22));
        r = Math.round(24 - shelfT * 14 - depthT * 5);
        g = Math.round(118 - shelfT * 64 - depthT * 24);
        b = Math.round(158 - shelfT * 46 - depthT * 44);
      } else {
        zoneGrid[pixelIdx] = getNearestZoneIndex(wx, wz);
        if (water.inWater) {
          r = 30;
          g = 128;
          b = 196;
        } else {
          const hx = sampleBiomeAndHeight(wx + 75, wz).height;
          const hz = sampleBiomeAndHeight(wx, wz + 75).height;
          const slopeX = (hx - sample.height) / 75;
          const slopeZ = (hz - sample.height) / 75;
          const shade = Math.max(0.7, Math.min(1.26, 1.0 - slopeX * 0.58 - slopeZ * 0.58));
          const isContour = Math.floor(sample.height / 45) !== Math.floor(hx / 45);

          switch (sample.biome) {
            case 'beach':
              r = 228;
              g = 202;
              b = 142;
              break;
            case 'wetland':
              r = 54;
              g = 112;
              b = 98;
              break;
            case 'grassland':
              r = 84;
              g = 136;
              b = 64;
              break;
            case 'urban':
              r = 104;
              g = 116;
              b = 136;
              break;
            case 'road':
              r = 76;
              g = 86;
              b = 102;
              break;
            case 'farmland':
              r = 114;
              g = 152;
              b = 62;
              break;
            case 'highland':
              r = 68;
              g = 104;
              b = 58;
              break;
            case 'alpine_rock':
              r = 118;
              g = 128;
              b = 140;
              break;
            case 'alpine_snow':
              r = 238;
              g = 245;
              b = 252;
              break;
            case 'forest':
            default:
              r = 38;
              g = 96;
              b = 58;
              break;
          }

          // Smooth sub-pixel coastal shoreline AA blend across -30m .. +35m
          const shoreAA = Math.max(0, Math.min(1, (coastDist + 25) / 60));
          const contourMul = isContour ? 0.88 : 1.0;
          const landR = Math.min(255, Math.round(r * shade * contourMul));
          const landG = Math.min(255, Math.round(g * shade * contourMul));
          const landB = Math.min(255, Math.round(b * shade * contourMul));
          r = Math.round(24 + (landR - 24) * shoreAA);
          g = Math.round(118 + (landG - 118) * shoreAA);
          b = Math.round(158 + (landB - 158) * shoreAA);
        }
      }

      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = 255;
    }
  }

  // Draw crisp dashed geographical region boundaries between the 10 island zones on land
  for (let py = 1; py < resH - 1; py++) {
    for (let px = 1; px < resW - 1; px++) {
      const pIdx = py * resW + px;
      const zHere = zoneGrid[pIdx];
      if (zHere < 0) continue;
      const zRight = zoneGrid[pIdx + 1];
      const zDown = zoneGrid[pIdx + resW];
      if ((zRight >= 0 && zRight !== zHere) || (zDown >= 0 && zDown !== zHere)) {
        if ((px + py) % 6 < 4) {
          const dIdx = pIdx * 4;
          data[dIdx] = Math.round(data[dIdx] * 0.4 + 250 * 0.6);
          data[dIdx + 1] = Math.round(data[dIdx + 1] * 0.4 + 204 * 0.6);
          data[dIdx + 2] = Math.round(data[dIdx + 2] * 0.4 + 21 * 0.6);
        }
      }
    }
  }

  ctx.putImageData(img, 0, 0);
  cachedIslandMapDataUrl = offscreen.toDataURL('image/png');
  return cachedIslandMapDataUrl;
}

export const UrbanverseWorldMap: React.FC = () => {
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const playerPos = useGameStore((s) => s.playerPos);
  const playerHeading = useGameStore((s) => s.playerHeading);
  const gpsDestination = useGameStore((s) => s.gpsDestination);
  const gpsRoute = useGameStore((s) => s.gpsRoute);
  const setGpsDestination = useGameStore((s) => s.setGpsDestination);
  const fastTravelTo = useGameStore((s) => s.fastTravelTo);
  const minimapMode = useGameStore((s) => s.minimapMode);
  const toggleMinimapMode = useGameStore((s) => s.toggleMinimapMode);
  const ownedPropertyIds = useGameStore((s) => s.ownedPropertyIds);
  const ownedBusinessIds = useGameStore((s) => s.ownedBusinessIds);
  const rentalAgreements = useGameStore((s) => s.rentalAgreements);
  const preferredResidenceId = useGameStore((s) => s.preferredResidenceId);
  const visitPropertyForViewing = useGameStore((s) => s.visitPropertyForViewing);
  const enterOwnedResidence = useGameStore((s) => s.enterOwnedResidence);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mapScope, setMapScope] = useState<'island' | 'vice_bay' | 'metrovale' | 'sunridge' | 'ironridge' | 'paradise' | 'evergreen' | 'frostpeak' | 'zenith' | 'riverview' | 'airport' | 'westridge' | 'oceanview' | 'silver_sands' | 'dreamland' | 'greenfield' | 'port_royale' | 'eastern_frontier'>('island');
  const [selectedSpotId, setSelectedSpotId] = useState<string>('vice_bay_city');
  const [selectedCityPlace, setSelectedCityPlace] = useState<{
    id: string;
    name: string;
    subtitle: string;
    worldX: number;
    worldZ: number;
    description: string;
  } | null>(null);
  const [selectedPropertyId, setSelectedPropertyId] = useState<string | null>(null);
  const [selectedShowroomId, setSelectedShowroomId] = useState<string | null>(null);
  const [showPropertyLayer, setShowPropertyLayer] = useState<boolean>(true);
  const [showHighwayInfra, setShowHighwayInfra] = useState<boolean>(true);
  const [showRailLayer, setShowRailLayer] = useState<boolean>(true);
  const [showAviationLayer, setShowAviationLayer] = useState<boolean>(false);
  const [showMarineLayer, setShowMarineLayer] = useState<boolean>(true);
  const [showBusLayer, setShowBusLayer] = useState<boolean>(false);
  const [activeLegendFilter, setActiveLegendFilter] = useState<MapLegendCategory | 'all'>('all');
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; baseX: number; baseY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    baseX: 0,
    baseY: 0,
  });
  const [celesteBriefing, setCelesteBriefing] = useState<string | null>(null);
  const [loadingBriefing, setLoadingBriefing] = useState(false);

  // Paint true world-coordinate 500 km² topography onto the map canvas once on mount
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = buildIslandTopographyDataUrl();
    if (!dataUrl) return;
    const img = new Image();
    img.onload = () => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    };
    img.src = dataUrl;
  }, []);

  const selectedSpot = useMemo(
    () =>
      URBANVERSE_MAP_HOTSPOTS.find((h) => h.id === selectedSpotId) ||
      URBANVERSE_MAP_HOTSPOTS[0],
    [selectedSpotId]
  );

  const selectedProperty = useMemo<WorldPropertyDefinition | null>(
    () =>
      selectedPropertyId
        ? PHASE6_PROPERTY_DATABASE.find((p) => p.id === selectedPropertyId) ?? null
        : null,
    [selectedPropertyId]
  );

  const selectedShowroom = useMemo<VehicleShowroomDefinition | null>(
    () =>
      selectedShowroomId
        ? VEHICLE_SHOWROOMS.find((s) => s.id === selectedShowroomId) ?? null
        : null,
    [selectedShowroomId]
  );

  const playerPct = useMemo(
    () => worldToMapPercent(playerPos.x, playerPos.z),
    [playerPos.x, playerPos.z]
  );

  const vectorRoadSegments = useMemo(() => {
    const nodeMap = new Map(ROAD_GRAPH_NODES.map((n) => [n.id, n]));
    return ROAD_GRAPH_EDGES.map((edge, idx) => {
      const a = nodeMap.get(edge.from);
      const b = nodeMap.get(edge.to);
      if (!a || !b) return null;
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      if (len < 110) return null;
      const p1 = worldToMapPercent(a.x, a.z);
      const p2 = worldToMapPercent(b.x, b.z);
      return {
        key: `${edge.from}_${edge.to}_${idx}`,
        x1: p1.x,
        y1: p1.y,
        x2: p2.x,
        y2: p2.y,
        roadType: edge.roadType ?? (edge.isBridge ? 'bridge' : edge.isTunnel ? 'tunnel' : 'main'),
        isBridge: Boolean(edge.isBridge),
        isTunnel: Boolean(edge.isTunnel),
      };
    }).filter((s): s is NonNullable<typeof s> => s !== null);
  }, []);

  const vectorRailRoutes = useMemo(
    () =>
      RAILWAY_CORRIDORS.map((rail) => ({
        id: rail.id,
        colorHex: rail.colorHex,
        isMetro: rail.isMetro,
        points: rail.points
          .map((pt) => {
            const p = worldToMapPercent(pt.x, pt.z);
            return `${p.x.toFixed(2)},${p.y.toFixed(2)}`;
          })
          .join(' '),
      })),
    []
  );

  const vectorFlightRoutes = useMemo(
    () =>
      FLIGHT_ROUTES.map((flt) => ({
        id: flt.id,
        kind: flt.kind,
        points: flt.waypoints
          .map((pt) => {
            const p = worldToMapPercent(pt.x, pt.z);
            return `${p.x.toFixed(2)},${p.y.toFixed(2)}`;
          })
          .join(' '),
      })),
    []
  );

  const vectorMarineRoutes = useMemo(
    () =>
      MARINE_ROUTES.map((mr) => ({
        id: mr.id,
        kind: mr.kind,
        points: mr.waypoints
          .map((pt) => {
            const p = worldToMapPercent(pt.x, pt.z);
            return `${p.x.toFixed(2)},${p.y.toFixed(2)}`;
          })
          .join(' '),
      })),
    []
  );

  const vectorPublicBusRoutes = useMemo(
    () =>
      PUBLIC_BUS_ROUTES.filter((r) => r.scope === 'intercity').map((route) => ({
        id: route.id,
        code: route.code,
        colorHex: route.colorHex,
        points: route.stopIds
          .map((sid) => PUBLIC_BUS_STOP_BY_ID[sid])
          .filter((s): s is NonNullable<typeof s> => Boolean(s))
          .map((s) => {
            const p = worldToMapPercent(s.x, s.z);
            return `${p.x.toFixed(2)},${p.y.toFixed(2)}`;
          })
          .join(' '),
      })),
    []
  );

  const scale10KmPercent = (10000 / ISLAND_WORLD_BOUNDS.widthMeters) * 100;

  const handleSelectHotspot = (spot: IslandMapHotspot) => {
    setSelectedShowroomId(null);
    setSelectedPropertyId(null);
    setSelectedCityPlace(null);
    setSelectedSpotId(spot.id);
    setGpsDestination({ x: spot.worldX, y: spot.elevationMeters, z: spot.worldZ });
    setCelesteBriefing(null);
  };

  const handleAskCeleste = () => {
    setLoadingBriefing(false);
    setCelesteBriefing(
      `GPS route synced to ${selectedSpot.name} (${selectedSpot.elevationMeters} m elev). ${selectedSpot.description}`
    );
  };

  const playerHeadingDeg = (-playerHeading * 180) / Math.PI + 180;
  const distKmLabel =
    (gpsRoute?.totalDistanceMeters ?? 0) >= 1000
      ? `${((gpsRoute?.totalDistanceMeters ?? 0) / 1000).toFixed(2)} km`
      : `${gpsRoute?.totalDistanceMeters ?? 0} m`;

  return (
    <div
      className="fixed inset-0 z-40 bg-[#05182e] flex items-center justify-center overflow-hidden select-none"
      role="dialog"
      aria-modal="true"
      data-testid="world-map-modal"
    >
      {/* Left Desktop Sidebar: 2,050+ km² Geographic Audit & Region Area Breakdown (never covers map!) */}
      <div className="hidden lg:flex flex-col gap-3 absolute left-4 top-4 bottom-4 w-[240px] z-30 pointer-events-auto">
        <div
          data-testid="world-map-scale-metrics"
          className="rounded-xl bg-[#070d1b]/94 border border-sky-500/45 px-3.5 py-2.5 shadow-xl"
        >
          <div className="text-[11px] font-display font-extrabold tracking-wider text-sky-300 uppercase">
            URBANVERSE · 2,050+ km² ISLAND
          </div>
          <div className="mt-1 text-[10.5px] font-mono-tabular text-slate-200 leading-relaxed space-y-0.5">
            <div>
              Playable Land:{' '}
              <span className="text-emerald-300 font-bold">
                {ISLAND_GEOGRAPHY_AUDIT.actualLandAreaKm2.toFixed(1)} km²
              </span>
            </div>
            <div className="text-slate-400 text-[10px]">
              ({ISLAND_GEOGRAPHY_AUDIT.actualLandAreaM2.toLocaleString()} m²)
            </div>
            <div>
              World Span: {(ISLAND_GEOGRAPHY_AUDIT.boundingWidthMeters / 1000).toFixed(1)} ×{' '}
              {(ISLAND_GEOGRAPHY_AUDIT.boundingDepthMeters / 1000).toFixed(1)} km
            </div>
            <div>
              Frostpeak Max: {ISLAND_GEOGRAPHY_AUDIT.maxElevationMeters} m
            </div>
            <div>
              Terrain Stream: {ISLAND_GEOGRAPHY_AUDIT.totalChunksCount} chunks (512m LOD)
            </div>
          </div>
        </div>

        {/* Phase 6 Property & Business Map Registry (Aligned with 3D Coordinates) */}
        <div
          data-testid="world-map-property-registry"
          className="rounded-xl bg-[#070d1b]/92 border border-emerald-500/45 px-3 py-2.5 shadow-xl overflow-y-auto flex-1 min-h-0"
        >
          <div className="flex items-center justify-between border-b border-slate-700/70 pb-1 mb-1.5">
            <span className="text-[10px] font-display font-extrabold tracking-widest text-emerald-300 uppercase">
              PROPERTY MAP ({PHASE6_PROPERTY_DATABASE.length})
            </span>
          </div>
          <div className="text-[9.5px] font-mono-tabular text-slate-300 mb-1.5 flex items-center justify-between">
            <span>Owned: {ownedPropertyIds.length}</span>
            <span>Biz: {ownedBusinessIds.length}/{LEGITIMATE_BUSINESS_CATALOG.length}</span>
          </div>
          <div className="space-y-1">
            {PHASE6_PROPERTY_DATABASE.map((prop) => {
              const isOwned = ownedPropertyIds.includes(prop.id);
              const isPreferred = preferredResidenceId === prop.id;
              const lease = rentalAgreements[prop.id];
              const isRented = Boolean(lease && lease.active);
              const isSel = selectedPropertyId === prop.id;
              const badge = isPreferred
                ? 'HOME'
                : isOwned
                  ? 'OWNED'
                  : isRented
                    ? 'RENTED'
                    : `$${Math.round(prop.purchasePrice / 1000)}k`;
              const badgeClass = isPreferred
                ? 'text-sky-300'
                : isOwned
                  ? 'text-emerald-300'
                  : isRented
                    ? 'text-violet-300'
                    : 'text-amber-300';
              return (
                <button
                  key={prop.id}
                  type="button"
                  data-testid={`map-property-list-${prop.id}`}
                  onClick={() => {
                    setSelectedShowroomId(null);
                    setSelectedPropertyId(prop.id);
                    setGpsDestination({
                      x: prop.coordinates.x,
                      y: 0,
                      z: prop.coordinates.z,
                    });
                  }}
                  className={`w-full flex items-center justify-between text-left px-1.5 py-1 rounded text-[9.5px] font-mono-tabular transition-colors cursor-pointer ${
                    isSel
                      ? 'bg-emerald-600/35 border border-emerald-400/60 text-white'
                      : 'hover:bg-slate-800/80 text-slate-200'
                  }`}
                >
                  <span className="truncate pr-1.5">
                    {isPreferred ? '★ ' : prop.isCommercial ? '◆ ' : '⌂ '}
                    {prop.name}
                  </span>
                  <span className={`shrink-0 font-bold ${badgeClass}`}>{badge}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Regions Area Breakdown, 18 Vice Bay Districts, or 12 Metrovale Districts Index */}
        <div className="rounded-xl bg-[#070d1b]/92 border border-slate-700/80 px-3 py-2 shadow-xl max-h-[160px] overflow-y-auto">
          {mapScope === 'vice_bay' ? (
            <>
              <div className="text-[10px] font-display font-extrabold tracking-widest text-amber-300 uppercase border-b border-amber-500/35 pb-1 mb-1 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-amber-300 shrink-0" />
                <span>Main City Attraction</span>
              </div>
              <button
                type="button"
                data-testid="vb-sidebar-main-attraction-waterfall"
                onClick={() => {
                  setSelectedPropertyId(null);
                  setSelectedShowroomId(null);
                  setSelectedCityPlace({
                    id: VICE_BAY_MAIN_ATTRACTION.id,
                    name: VICE_BAY_MAIN_ATTRACTION.name,
                    subtitle: VICE_BAY_MAIN_ATTRACTION.subtitle,
                    worldX: VICE_BAY_MAIN_ATTRACTION.overlookX,
                    worldZ: VICE_BAY_MAIN_ATTRACTION.overlookZ,
                    description: VICE_BAY_MAIN_ATTRACTION.description,
                  });
                  setGpsDestination({
                    x: VICE_BAY_MAIN_ATTRACTION.overlookX,
                    y: 0,
                    z: VICE_BAY_MAIN_ATTRACTION.overlookZ,
                  });
                }}
                className={`w-full flex items-center justify-between gap-1.5 text-left px-1.5 py-1 mb-1.5 rounded border text-[9.5px] font-mono-tabular cursor-pointer transition-colors ${
                  selectedCityPlace?.id === VICE_BAY_MAIN_ATTRACTION.id
                    ? 'bg-cyan-500/25 border-cyan-300 text-white'
                    : 'bg-cyan-950/70 border-cyan-500/50 text-cyan-100 hover:bg-cyan-900/80'
                }`}
              >
                <span className="flex items-center gap-1 min-w-0">
                  <Waves className="w-3 h-3 text-cyan-300 shrink-0" />
                  <span className="truncate font-semibold">{VICE_BAY_MAIN_ATTRACTION.shortLabel}</span>
                </span>
                <span className="text-[8.5px] text-amber-300 font-bold shrink-0">120 m</span>
              </button>
              <div className="text-[10px] font-display font-extrabold tracking-widest text-cyan-300 uppercase border-b border-slate-700/70 pb-1 mb-1">
                VICE BAY DISTRICTS ({VICE_BAY_18_DISTRICTS.length})
              </div>
              <div className="space-y-0.5">
                {VICE_BAY_18_DISTRICTS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      setSelectedCityPlace({
                        id: d.id,
                        name: `${d.number}. ${d.name}`,
                        subtitle: `${d.speedLimitKmh} km/h zone`,
                        worldX: d.centerX,
                        worldZ: d.centerZ,
                        description: d.description,
                      });
                      setGpsDestination({ x: d.centerX, y: 0, z: d.centerZ });
                    }}
                    className="w-full flex items-center justify-between text-left px-1 py-0.5 rounded hover:bg-slate-800/80 text-[9.5px] font-mono-tabular text-slate-200 cursor-pointer"
                  >
                    <span className="truncate pr-1.5">{d.number}. {d.name}</span>
                    <span className="text-sky-300 shrink-0">{d.shortLabel}</span>
                  </button>
                ))}
              </div>
            </>
          ) : mapScope === 'metrovale' ? (
            <>
              <div className="text-[10px] font-display font-extrabold tracking-widest text-amber-300 uppercase border-b border-slate-700/70 pb-1 mb-1">
                METROVALE DISTRICTS ({METROVALE_12_DISTRICTS.length})
              </div>
              <div className="space-y-0.5">
                {METROVALE_12_DISTRICTS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    data-testid={`mv-district-btn-${d.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      setSelectedCityPlace({
                        id: d.id,
                        name: `${d.number}. ${d.name}`,
                        subtitle: `${d.speedLimitKmh} km/h zone`,
                        worldX: d.centerX,
                        worldZ: d.centerZ,
                        description: d.description,
                      });
                      setGpsDestination({ x: d.centerX, y: 8, z: d.centerZ });
                    }}
                    className="w-full flex items-center justify-between text-left px-1 py-0.5 rounded hover:bg-slate-800/80 text-[9.5px] font-mono-tabular text-slate-200 cursor-pointer"
                  >
                    <span className="truncate pr-1.5">{d.number}. {d.name}</span>
                    <span className="text-amber-300 shrink-0">{d.shortLabel}</span>
                  </button>
                ))}
              </div>
            </>
          ) : mapScope === 'sunridge' ? (
            <>
              <div className="text-[10px] font-display font-extrabold tracking-widest text-emerald-300 uppercase border-b border-slate-700/70 pb-1 mb-1">
                SUNRIDGE DISTRICTS ({SUNRIDGE_10_DISTRICTS.length})
              </div>
              <div className="space-y-0.5">
                {SUNRIDGE_10_DISTRICTS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    data-testid={`sr-district-btn-${d.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      setSelectedCityPlace({
                        id: d.id,
                        name: `${d.number}. ${d.name}`,
                        subtitle: `${d.speedLimitKmh} km/h suburban zone`,
                        worldX: d.centerX,
                        worldZ: d.centerZ,
                        description: d.description,
                      });
                      setGpsDestination({ x: d.centerX, y: 28, z: d.centerZ });
                    }}
                    className="w-full flex items-center justify-between text-left px-1 py-0.5 rounded hover:bg-slate-800/80 text-[9.5px] font-mono-tabular text-slate-200 cursor-pointer"
                  >
                    <span className="truncate pr-1.5">{d.number}. {d.name}</span>
                    <span className="text-emerald-300 shrink-0">{d.shortLabel}</span>
                  </button>
                ))}
              </div>
            </>
          ) : mapScope === 'ironridge' ? (
            <>
              <div className="text-[10px] font-display font-extrabold tracking-widest text-orange-300 uppercase border-b border-slate-700/70 pb-1 mb-1">
                IRONRIDGE DISTRICTS ({IRONRIDGE_12_DISTRICTS.length})
              </div>
              <div className="space-y-0.5">
                {IRONRIDGE_12_DISTRICTS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    data-testid={`ir-district-btn-${d.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      setSelectedCityPlace({
                        id: d.id,
                        name: `${d.number}. ${d.name}`,
                        subtitle: `${d.speedLimitKmh} km/h · ${d.noiseLevelDb} dB`,
                        worldX: d.centerX,
                        worldZ: d.centerZ,
                        description: d.description,
                      });
                      setGpsDestination({ x: d.centerX, y: 6, z: d.centerZ });
                    }}
                    className="w-full flex items-center justify-between text-left px-1 py-0.5 rounded hover:bg-slate-800/80 text-[9.5px] font-mono-tabular text-slate-200 cursor-pointer"
                  >
                    <span className="truncate pr-1.5">{d.number}. {d.name}</span>
                    <span className="text-orange-300 shrink-0">{d.shortLabel}</span>
                  </button>
                ))}
              </div>
            </>
          ) : mapScope === 'paradise' ? (
            <>
              <div className="text-[10px] font-display font-extrabold tracking-widest text-cyan-300 uppercase border-b border-slate-700/70 pb-1 mb-1">
                PARADISE BEACH DISTRICTS ({PARADISE_12_DISTRICTS.length})
              </div>
              <div className="space-y-0.5">
                {PARADISE_12_DISTRICTS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    data-testid={`pb-district-btn-${d.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      setSelectedCityPlace({
                        id: d.id,
                        name: `${d.number}. ${d.name}`,
                        subtitle: `${d.speedLimitKmh} km/h · Coastal ${d.ambientWaveDb} dB`,
                        worldX: d.centerX,
                        worldZ: d.centerZ,
                        description: d.description,
                      });
                      setGpsDestination({ x: d.centerX, y: 2.2, z: d.centerZ });
                    }}
                    className="w-full flex items-center justify-between text-left px-1 py-0.5 rounded hover:bg-slate-800/80 text-[9.5px] font-mono-tabular text-slate-200 cursor-pointer"
                  >
                    <span className="truncate pr-1.5">{d.number}. {d.name}</span>
                    <span className="text-cyan-300 shrink-0">{d.shortLabel}</span>
                  </button>
                ))}
              </div>
            </>
          ) : mapScope === 'evergreen' ? (
            <>
              <div className="text-[10px] font-display font-extrabold tracking-widest text-emerald-300 uppercase border-b border-slate-700/70 pb-1 mb-1">
                EVERGREEN FOREST DISTRICTS ({EVERGREEN_12_DISTRICTS.length})
              </div>
              <div className="space-y-0.5">
                {EVERGREEN_12_DISTRICTS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    data-testid={`ef-district-btn-${d.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      setSelectedCityPlace({
                        id: d.id,
                        name: `${d.number}. ${d.name}`,
                        subtitle: `${d.canopyDensityPct}% Canopy · ${d.speedLimitKmh} km/h`,
                        worldX: d.centerX,
                        worldZ: d.centerZ,
                        description: d.description,
                      });
                      setGpsDestination({ x: d.centerX, y: 48.0, z: d.centerZ });
                    }}
                    className="w-full flex items-center justify-between text-left px-1 py-0.5 rounded hover:bg-slate-800/80 text-[9.5px] font-mono-tabular text-slate-200 cursor-pointer"
                  >
                    <span className="truncate pr-1.5">{d.number}. {d.name}</span>
                    <span className="text-emerald-300 shrink-0">{d.shortLabel}</span>
                  </button>
                ))}
              </div>
            </>
          ) : mapScope === 'frostpeak' ? (
            <>
              <div className="text-[10px] font-display font-extrabold tracking-widest text-sky-300 uppercase border-b border-slate-700/70 pb-1 mb-1">
                FROSTPEAK MOUNTAINS DISTRICTS ({FROSTPEAK_12_DISTRICTS.length})
              </div>
              <div className="space-y-0.5">
                {FROSTPEAK_12_DISTRICTS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    data-testid={`fp-district-btn-${d.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      setSelectedCityPlace({
                        id: d.id,
                        name: `${d.number}. ${d.name}`,
                        subtitle: `${d.elevationBandLabel} · ${d.speedLimitKmh} km/h`,
                        worldX: d.centerX,
                        worldZ: d.centerZ,
                        description: d.description,
                      });
                      setGpsDestination({ x: d.centerX, y: 395.0, z: d.centerZ });
                    }}
                    className="w-full flex items-center justify-between text-left px-1 py-0.5 rounded hover:bg-slate-800/80 text-[9.5px] font-mono-tabular text-slate-200 cursor-pointer"
                  >
                    <span className="truncate pr-1.5">{d.number}. {d.name}</span>
                    <span className="text-sky-300 shrink-0">{d.shortLabel}</span>
                  </button>
                ))}
              </div>
            </>
          ) : mapScope === 'zenith' ? (
            <>
              <div className="text-[10px] font-display font-extrabold tracking-widest text-teal-300 uppercase border-b border-slate-700/70 pb-1 mb-1">
                ZENITH LAKE DISTRICTS ({ZENITH_12_DISTRICTS.length})
              </div>
              <div className="space-y-0.5">
                {ZENITH_12_DISTRICTS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    data-testid={`zl-district-btn-${d.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      setSelectedCityPlace({
                        id: d.id,
                        name: `${d.number}. ${d.name}`,
                        subtitle: `${d.elevationBandLabel} · ${d.speedLimitKmh} km/h`,
                        worldX: d.centerX,
                        worldZ: d.centerZ,
                        description: d.description,
                      });
                      setGpsDestination({ x: d.centerX, y: 25.0, z: d.centerZ });
                    }}
                    className="w-full flex items-center justify-between text-left px-1 py-0.5 rounded hover:bg-slate-800/80 text-[9.5px] font-mono-tabular text-slate-200 cursor-pointer"
                  >
                    <span className="truncate pr-1.5">{d.number}. {d.name}</span>
                    <span className="text-teal-300 shrink-0">{d.shortLabel}</span>
                  </button>
                ))}
              </div>
            </>
          ) : mapScope === 'riverview' ? (
            <>
              <div className="text-[10px] font-display font-extrabold tracking-widest text-emerald-300 uppercase border-b border-slate-700/70 pb-1 mb-1">
                RIVERVIEW TOWN DISTRICTS ({RIVERVIEW_12_DISTRICTS.length})
              </div>
              <div className="space-y-0.5">
                {RIVERVIEW_12_DISTRICTS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    data-testid={`rv-district-btn-${d.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      setSelectedCityPlace({
                        id: d.id,
                        name: `${d.number}. ${d.name}`,
                        subtitle: `${d.category} · ${d.speedLimitKmh} km/h`,
                        worldX: d.centerX,
                        worldZ: d.centerZ,
                        description: d.description,
                      });
                      setGpsDestination({ x: d.centerX, y: 12.0, z: d.centerZ });
                    }}
                    className="w-full flex items-center justify-between text-left px-1 py-0.5 rounded hover:bg-slate-800/80 text-[9.5px] font-mono-tabular text-slate-200 cursor-pointer"
                  >
                    <span className="truncate pr-1.5">{d.number}. {d.name}</span>
                    <span className="text-emerald-300 shrink-0">{d.shortLabel}</span>
                  </button>
                ))}
              </div>
            </>
          ) : mapScope === 'airport' ? (
            <>
              <div className="text-[10px] font-display font-extrabold tracking-widest text-amber-300 uppercase border-b border-slate-700/70 pb-1 mb-1">
                AIRPORT ZONES ({AIRPORT_12_DISTRICTS.length})
              </div>
              <div className="space-y-0.5">
                {AIRPORT_12_DISTRICTS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    data-testid={`ap-district-btn-${d.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      setSelectedCityPlace({
                        id: d.id,
                        name: `${d.number}. ${d.name}`,
                        subtitle: `${d.category} · ${d.speedLimitKmh} km/h`,
                        worldX: d.centerX,
                        worldZ: d.centerZ,
                        description: d.description,
                      });
                      setGpsDestination({ x: d.centerX, y: 12.0, z: d.centerZ });
                    }}
                    className="w-full flex items-center justify-between text-left px-1 py-0.5 rounded hover:bg-slate-800/80 text-[9.5px] font-mono-tabular text-slate-200 cursor-pointer"
                  >
                    <span className="truncate pr-1.5">{d.number}. {d.name}</span>
                    <span className="text-amber-300 shrink-0">{d.shortLabel}</span>
                  </button>
                ))}
              </div>
            </>
          ) : mapScope === 'westridge' ? (
            <>
              <div className="text-[10px] font-display font-extrabold tracking-widest text-orange-300 uppercase border-b border-slate-700/70 pb-1 mb-1">
                WESTRIDGE CLIFFS ({WESTRIDGE_12_DISTRICTS.length})
              </div>
              <div className="space-y-0.5">
                {WESTRIDGE_12_DISTRICTS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    data-testid={`wc-district-btn-${d.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      setSelectedCityPlace({
                        id: d.id,
                        name: `${d.number}. ${d.name}`,
                        subtitle: `${d.elevationBandLabel} · ${d.speedLimitKmh} km/h`,
                        worldX: d.centerX,
                        worldZ: d.centerZ,
                        description: d.description,
                      });
                      setGpsDestination({ x: d.centerX, y: 46.0, z: d.centerZ });
                    }}
                    className="w-full flex items-center justify-between text-left px-1 py-0.5 rounded hover:bg-slate-800/80 text-[9.5px] font-mono-tabular text-slate-200 cursor-pointer"
                  >
                    <span className="truncate pr-1.5">{d.number}. {d.name}</span>
                    <span className="text-orange-300 shrink-0">{d.shortLabel}</span>
                  </button>
                ))}
              </div>
            </>
          ) : mapScope === 'oceanview' ? (
            <>
              <div className="text-[10px] font-display font-extrabold tracking-widest text-cyan-300 uppercase border-b border-slate-700/70 pb-1 mb-1">
                OCEANVIEW BAY ({OCEANVIEW_12_DISTRICTS.length})
              </div>
              <div className="space-y-0.5">
                {OCEANVIEW_12_DISTRICTS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    data-testid={`ob-district-btn-${d.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      setSelectedCityPlace({
                        id: d.id,
                        name: `${d.number}. ${d.name}`,
                        subtitle: `${d.elevationBandLabel} · ${d.speedLimitKmh} km/h`,
                        worldX: d.centerX,
                        worldZ: d.centerZ,
                        description: d.description,
                      });
                      setGpsDestination({ x: d.centerX, y: 4.0, z: d.centerZ });
                    }}
                    className="w-full flex items-center justify-between text-left px-1 py-0.5 rounded hover:bg-slate-800/80 text-[9.5px] font-mono-tabular text-slate-200 cursor-pointer"
                  >
                    <span className="truncate pr-1.5">{d.number}. {d.name}</span>
                    <span className="text-cyan-300 shrink-0">{d.shortLabel}</span>
                  </button>
                ))}
              </div>
            </>
          ) : mapScope === 'silver_sands' ? (
            <>
              <div className="text-[10px] font-display font-extrabold tracking-widest text-sky-300 uppercase border-b border-slate-700/70 pb-1 mb-1">
                SILVER SANDS ({SILVER_SANDS_12_DISTRICTS.length})
              </div>
              <div className="space-y-0.5">
                {SILVER_SANDS_12_DISTRICTS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    data-testid={`ss-district-btn-${d.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      setSelectedCityPlace({
                        id: d.id,
                        name: `${d.number}. ${d.name}`,
                        subtitle: `${d.elevationBandLabel} · ${d.speedLimitKmh} km/h`,
                        worldX: d.centerX,
                        worldZ: d.centerZ,
                        description: d.description,
                      });
                      setGpsDestination({ x: d.centerX, y: 2.5, z: d.centerZ });
                    }}
                    className="w-full flex items-center justify-between text-left px-1 py-0.5 rounded hover:bg-slate-800/80 text-[9.5px] font-mono-tabular text-slate-200 cursor-pointer"
                  >
                    <span className="truncate pr-1.5">{d.number}. {d.name}</span>
                    <span className="text-sky-300 shrink-0">{d.shortLabel}</span>
                  </button>
                ))}
              </div>
            </>
          ) : mapScope === 'dreamland' ? (
            <>
              <div className="text-[10px] font-display font-extrabold tracking-widest text-amber-300 uppercase border-b border-slate-700/70 pb-1 mb-1">
                DREAMLAND ({DREAMLAND_12_DISTRICTS.length})
              </div>
              <div className="space-y-0.5">
                {DREAMLAND_12_DISTRICTS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    data-testid={`dl-district-btn-${d.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      setSelectedCityPlace({
                        id: d.id,
                        name: `${d.number}. ${d.name}`,
                        subtitle: `${d.elevationBandLabel} · ${d.speedLimitKmh} km/h`,
                        worldX: d.centerX,
                        worldZ: d.centerZ,
                        description: d.description,
                      });
                      setGpsDestination({ x: d.centerX, y: 12.0, z: d.centerZ });
                    }}
                    className="w-full flex items-center justify-between text-left px-1 py-0.5 rounded hover:bg-slate-800/80 text-[9.5px] font-mono-tabular text-slate-200 cursor-pointer"
                  >
                    <span className="truncate pr-1.5">{d.number}. {d.name}</span>
                    <span className="text-amber-300 shrink-0">{d.shortLabel}</span>
                  </button>
                ))}
              </div>
            </>
          ) : mapScope === 'greenfield' ? (
            <>
              <div className="text-[10px] font-display font-extrabold tracking-widest text-lime-300 uppercase border-b border-slate-700/70 pb-1 mb-1">
                GREENFIELD FARMS ({GREENFIELD_12_DISTRICTS.length})
              </div>
              <div className="space-y-0.5">
                {GREENFIELD_12_DISTRICTS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    data-testid={`gf-district-btn-${d.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      setSelectedCityPlace({
                        id: d.id,
                        name: `${d.number}. ${d.name}`,
                        subtitle: `${d.elevationBandLabel} · ${d.speedLimitKmh} km/h`,
                        worldX: d.centerX,
                        worldZ: d.centerZ,
                        description: d.description,
                      });
                      setGpsDestination({ x: d.centerX, y: 7.0, z: d.centerZ });
                    }}
                    className="w-full flex items-center justify-between text-left px-1 py-0.5 rounded hover:bg-slate-800/80 text-[9.5px] font-mono-tabular text-slate-200 cursor-pointer"
                  >
                    <span className="truncate pr-1.5">{d.number}. {d.name}</span>
                    <span className="text-lime-300 shrink-0">{d.shortLabel}</span>
                  </button>
                ))}
              </div>
            </>
          ) : mapScope === 'port_royale' ? (
            <>
              <div className="text-[10px] font-display font-extrabold tracking-widest text-sky-300 uppercase border-b border-slate-700/70 pb-1 mb-1">
                PORT ROYALE ({PORT_ROYALE_12_DISTRICTS.length})
              </div>
              <div className="space-y-0.5">
                {PORT_ROYALE_12_DISTRICTS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    data-testid={`pr-district-btn-${d.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      setSelectedCityPlace({
                        id: d.id,
                        name: `${d.number}. ${d.name}`,
                        subtitle: `${d.elevationBandLabel} · ${d.speedLimitKmh} km/h`,
                        worldX: d.centerX,
                        worldZ: d.centerZ,
                        description: d.description,
                      });
                      setGpsDestination({ x: d.centerX, y: 2.5, z: d.centerZ });
                    }}
                    className="w-full flex items-center justify-between text-left px-1 py-0.5 rounded hover:bg-slate-800/80 text-[9.5px] font-mono-tabular text-slate-200 cursor-pointer"
                  >
                    <span className="truncate pr-1.5">{d.number}. {d.name}</span>
                    <span className="text-sky-300 shrink-0">{d.shortLabel}</span>
                  </button>
                ))}
              </div>
            </>
          ) : mapScope === 'eastern_frontier' ? (
            <>
              <div className="text-[10px] font-display font-extrabold tracking-widest text-amber-300 uppercase border-b border-slate-700/70 pb-1 mb-1">
                EASTERN FRONTIER ({EASTERN_FRONTIER_12_DISTRICTS.length})
              </div>
              <div className="space-y-0.5">
                {EASTERN_FRONTIER_12_DISTRICTS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    data-testid={`efr-district-btn-${d.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      setSelectedCityPlace({
                        id: d.id,
                        name: `${d.number}. ${d.name}`,
                        subtitle: `${d.elevationBandLabel} · ${d.speedLimitKmh} km/h`,
                        worldX: d.centerX,
                        worldZ: d.centerZ,
                        description: d.description,
                      });
                      setGpsDestination({ x: d.centerX, y: 4.5, z: d.centerZ });
                    }}
                    className="w-full flex items-center justify-between text-left px-1 py-0.5 rounded hover:bg-slate-800/80 text-[9.5px] font-mono-tabular text-slate-200 cursor-pointer"
                  >
                    <span className="truncate pr-1.5">{d.number}. {d.name}</span>
                    <span className="text-amber-300 shrink-0">{d.shortLabel}</span>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="text-[10px] font-display font-extrabold tracking-widest text-slate-300 uppercase border-b border-slate-700/70 pb-1 mb-1">
                10 Island Regions ({TEN_ISLAND_ZONES.length})
              </div>
              <div className="space-y-0.5">
                {TEN_ISLAND_ZONES.map((z) => (
                  <div
                    key={z.id}
                    className="flex items-center justify-between text-[9.5px] font-mono-tabular text-slate-200"
                  >
                    <span className="truncate pr-2 text-slate-300">{z.name}</span>
                    <span className="text-sky-300 shrink-0">{z.areaKm2.toFixed(1)} km²</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Accurate Kilometre Scale Bar */}
        <div className="rounded-xl bg-[#070d1b]/92 border border-slate-700/80 px-3 py-2 shadow-lg">
          <div className="flex justify-between text-[9.5px] font-mono-tabular text-slate-200 mb-1">
            <span>0</span>
            <span>5 km</span>
            <span>10 km</span>
          </div>
          <div
            style={{ width: `${Math.max(120, Math.round(scale10KmPercent * 5.2))}px` }}
            className="h-2 flex rounded-sm overflow-hidden border border-slate-300/80 max-w-full"
          >
            <div className="w-1/2 bg-white" />
            <div className="w-1/2 bg-sky-500" />
          </div>
        </div>
      </div>

      {/* Center True 1:1 Scale World Map Viewport Stage matching 29,200 m × 29,000 m domain */}
      <div
        className={`relative w-full h-full max-w-[min(100vw,100vh)] max-h-[min(100vw,100vh)] aspect-square overflow-hidden bg-[#061c36] shadow-[0_0_80px_rgba(0,0,0,0.95)] ${
          zoom > 1 ? 'cursor-grab active:cursor-grabbing' : ''
        }`}
        onPointerDown={(e) => {
          if (zoom <= 1) return;
          dragRef.current = {
            active: true,
            startX: e.clientX,
            startY: e.clientY,
            baseX: pan.x,
            baseY: pan.y,
          };
        }}
        onPointerMove={(e) => {
          if (!dragRef.current.active) return;
          const maxShift = (zoom - 1) * 260;
          const nx = Math.max(-maxShift, Math.min(maxShift, dragRef.current.baseX + (e.clientX - dragRef.current.startX)));
          const ny = Math.max(-maxShift, Math.min(maxShift, dragRef.current.baseY + (e.clientY - dragRef.current.startY)));
          setPan({ x: nx, y: ny });
        }}
        onPointerUp={() => {
          dragRef.current.active = false;
        }}
        onPointerLeave={() => {
          dragRef.current.active = false;
        }}
        onWheel={(e) => {
          const delta = e.deltaY < 0 ? 0.2 : -0.2;
          setZoom((prev) => {
            const next = Math.max(1, Math.min(2.6, Number((prev + delta).toFixed(2))));
            if (next <= 1) setPan({ x: 0, y: 0 });
            return next;
          });
        }}
      >
        <div
          className="relative w-full h-full transition-transform duration-150 ease-out origin-center"
          style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
        >
          {/* True World-Coordinate Procedural 2,050+ km² Island Topography Canvas */}
          <canvas
            ref={canvasRef}
            width={900}
            height={894}
            data-testid="world-map-artwork"
            aria-label="URBANVERSE 2,050+ km² True World-Coordinate Island Map"
            className={`w-full h-full block ${mapScope !== 'island' ? 'hidden' : ''}`}
          />

          {/* Dedicated High-Resolution Vice Bay City District Map (exact 3D coords X:-195..145, Z:-155..185) */}
          {mapScope === 'vice_bay' && (
            <div
              data-testid="vice-bay-city-map-view"
              className="absolute inset-0 w-full h-full bg-[#092138]"
            >
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full">
                {/* Urban Peninsula Ground Slab + Sand Beachfront + Ocean Water */}
                <rect x={0} y={0} width={100} height={100} fill="#0c4a6e" />
                {(() => {
                  const landEnd = worldToViceBayPercent(52, 0).x;
                  const beachEnd = worldToViceBayPercent(62, 0).x;
                  const parkTl = worldToViceBayPercent(14, 4);
                  const parkBr = worldToViceBayPercent(32, 32);
                  const ridgeTl = worldToViceBayPercent(-140, -140);
                  const ridgeBr = worldToViceBayPercent(-62, 120);
                  const quayTl = worldToViceBayPercent(48, 96);
                  const quayBr = worldToViceBayPercent(76, 136);
                  const pierTl = worldToViceBayPercent(46, -2);
                  const pierBr = worldToViceBayPercent(76, 6);
                  const lakePos = worldToViceBayPercent(-98, -92);
                  return (
                    <>
                      <rect x={0} y={0} width={landEnd} height={100} fill="#1e293b" />
                      <rect x={landEnd} y={0} width={beachEnd - landEnd} height={100} fill="#d6b472" opacity={0.85} />
                      <rect
                        x={ridgeTl.x}
                        y={ridgeTl.y}
                        width={ridgeBr.x - ridgeTl.x}
                        height={ridgeBr.y - ridgeTl.y}
                        fill="#14532d"
                        opacity={0.45}
                      />
                      <circle cx={lakePos.x} cy={lakePos.y} r={3.8} fill="#0284c7" stroke="#38bdf8" strokeWidth={0.25} />
                      <rect
                        x={parkTl.x}
                        y={parkTl.y}
                        width={parkBr.x - parkTl.x}
                        height={parkBr.y - parkTl.y}
                        fill="#166534"
                        stroke="#22c55e"
                        strokeWidth={0.25}
                        rx={0.8}
                      />
                      <rect
                        x={quayTl.x}
                        y={quayTl.y}
                        width={quayBr.x - quayTl.x}
                        height={quayBr.y - quayTl.y}
                        fill="#475569"
                        stroke="#cbd5e1"
                        strokeWidth={0.3}
                      />
                      <rect
                        x={pierTl.x}
                        y={pierTl.y}
                        width={pierBr.x - pierTl.x}
                        height={pierBr.y - pierTl.y}
                        fill="#78350f"
                        stroke="#fbbf24"
                        strokeWidth={0.2}
                      />
                    </>
                  );
                })()}

                {/* Shaded 18 Vice Bay District Boundaries */}
                {VICE_BAY_18_DISTRICTS.map((dist) => {
                  const tl = worldToViceBayPercent(Math.max(-192, dist.minX), Math.max(-152, dist.minZ));
                  const br = worldToViceBayPercent(Math.min(142, dist.maxX), Math.min(182, dist.maxZ));
                  const w = Math.max(2, br.x - tl.x);
                  const h = Math.max(2, br.y - tl.y);
                  return (
                    <g key={dist.id}>
                      <rect
                        x={tl.x}
                        y={tl.y}
                        width={w}
                        height={h}
                        fill={dist.accentHex}
                        fillOpacity={0.07}
                        stroke={dist.accentHex}
                        strokeOpacity={0.38}
                        strokeWidth={0.22}
                        strokeDasharray="0.7 0.5"
                      />
                      <text
                        x={Math.max(3, Math.min(96, tl.x + w * 0.5))}
                        y={Math.max(4, Math.min(97, tl.y + h * 0.5))}
                        textAnchor="middle"
                        fill={dist.accentHex}
                        fillOpacity={0.82}
                        fontSize="1.65"
                        fontWeight="bold"
                      >
                        {dist.shortLabel}
                      </text>
                    </g>
                  );
                })}

                {/* Vice Bay Railway (X = 46.5) */}
                {(() => {
                  const r1 = worldToViceBayPercent(46.5, -152);
                  const r2 = worldToViceBayPercent(46.5, 182);
                  return (
                    <line
                      x1={r1.x}
                      y1={r1.y}
                      x2={r2.x}
                      y2={r2.y}
                      stroke="#f59e0b"
                      strokeWidth={0.48}
                      strokeDasharray="1.1 0.65"
                    />
                  );
                })()}

                {/* Multi-Tier Boulevards, Arterials & Bike Lanes */}
                {[-60, 0, 40.5].map((rx) => {
                  const p1 = worldToViceBayPercent(rx, rx === 40.5 ? -85 : -148);
                  const p2 = worldToViceBayPercent(rx, rx === 40.5 ? 162 : 178);
                  return (
                    <line
                      key={`vb_ns_${rx}`}
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke={rx === 0 ? '#94a3b8' : '#64748b'}
                      strokeWidth={rx === 0 ? 1.85 : rx === -60 ? 1.35 : 0.9}
                    />
                  );
                })}
                {[-105, -80, -40, 0, 40, 80, 120, 152].map((rz) => {
                  const p1 = worldToViceBayPercent(-102, rz);
                  const p2 = worldToViceBayPercent(52, rz);
                  return (
                    <line
                      key={`vb_ew_${rz}`}
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke="#64748b"
                      strokeWidth={1.15}
                    />
                  );
                })}
                {[8.8, 36.8].map((bx) => {
                  const b1 = worldToViceBayPercent(bx, -95);
                  const b2 = worldToViceBayPercent(bx, 155);
                  return (
                    <line
                      key={`vb_bike_${bx}`}
                      x1={b1.x}
                      y1={b1.y}
                      x2={b2.x}
                      y2={b2.y}
                      stroke="#10b981"
                      strokeWidth={0.35}
                    />
                  );
                })}

                {/* Active GPS Route Polyline inside Vice Bay */}
                {gpsRoute && gpsRoute.waypoints.length >= 2 && (
                  <polyline
                    fill="none"
                    stroke="#d946ef"
                    strokeWidth={0.95}
                    strokeDasharray="1.4 0.8"
                    strokeLinecap="round"
                    points={gpsRoute.waypoints
                      .map((pt) => {
                        const p = worldToViceBayPercent(pt.x, pt.z);
                        return `${p.x.toFixed(2)},${p.y.toFixed(2)}`;
                      })
                      .join(' ')}
                  />
                )}

                {/* Sightline from Walkable Coastal Promenade Overlook to Main City Attraction */}
                {selectedCityPlace?.id === VICE_BAY_MAIN_ATTRACTION.id && (() => {
                  const viewPt = worldToViceBayPercent(
                    VICE_BAY_MAIN_ATTRACTION.overlookX,
                    VICE_BAY_MAIN_ATTRACTION.overlookZ
                  );
                  const towerPt = worldToViceBayPercent(
                    VICE_BAY_MAIN_ATTRACTION.worldX,
                    VICE_BAY_MAIN_ATTRACTION.worldZ
                  );
                  return (
                    <g>
                      <line
                        x1={viewPt.x}
                        y1={viewPt.y}
                        x2={towerPt.x}
                        y2={towerPt.y}
                        stroke="#fbbf24"
                        strokeWidth={0.45}
                        strokeDasharray="1.1 0.7"
                      />
                      <circle
                        cx={viewPt.x}
                        cy={viewPt.y}
                        r={1.15}
                        fill="#fbbf24"
                        stroke="#0f172a"
                        strokeWidth={0.35}
                      />
                    </g>
                  );
                })()}
              </svg>

              {/* Interactive All-18 Vice Bay Landmark Buildings */}
              {VICE_BAY_BUILDINGS.map((b) => {
                const tl = worldToViceBayPercent(b.minX, b.minZ);
                const br = worldToViceBayPercent(b.maxX, b.maxZ);
                const cx = (tl.x + br.x) * 0.5;
                const cy = (tl.y + br.y) * 0.5;
                const door = b.walkInDoor ?? b.interiorDoor;
                const isSel = selectedCityPlace?.id === b.id;
                const badgeBg =
                  b.purpose === 'Hospital' || b.purpose === 'Fire Station'
                    ? 'bg-rose-600 border-rose-200'
                    : b.purpose === 'Police Station'
                      ? 'bg-blue-600 border-blue-200'
                      : b.purpose === 'Civic Center' || b.purpose === 'Bank & Financial'
                        ? 'bg-amber-600 border-amber-200'
                        : b.purpose === 'Technology Hub'
                          ? 'bg-cyan-600 border-cyan-200'
                          : b.purpose === 'Entertainment'
                            ? 'bg-violet-600 border-violet-200'
                            : 'bg-emerald-600 border-emerald-200';
                return (
                  <button
                    key={b.id}
                    type="button"
                    data-testid={`vb-map-bldg-${b.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      const tx = door?.x ?? (b.minX + b.maxX) * 0.5;
                      const tz = door?.z ?? (b.minZ + b.maxZ) * 0.5;
                      setSelectedCityPlace({
                        id: b.id,
                        name: b.name,
                        subtitle: `${b.purpose} · ${b.floors ?? 1}F`,
                        worldX: tx,
                        worldZ: tz,
                        description: `${b.purpose} in Vice Bay City — enterable building (${Math.round(b.maxX - b.minX)}×${Math.round(b.maxZ - b.minZ)}m).`,
                      });
                      setGpsDestination({ x: tx, y: 0, z: tz });
                    }}
                    title={`${b.name} (${b.purpose})`}
                    style={{
                      left: `${tl.x}%`,
                      top: `${tl.y}%`,
                      width: `${Math.max(2.2, br.x - tl.x)}%`,
                      height: `${Math.max(2.2, br.y - tl.y)}%`,
                    }}
                    className={`absolute rounded-sm border text-[7.5px] font-display font-bold text-white flex items-center justify-center overflow-hidden cursor-pointer transition-transform ${badgeBg} ${
                      isSel ? 'ring-2 ring-white scale-110 z-30' : 'opacity-92 hover:opacity-100 hover:z-20'
                    }`}
                  >
                    <span className="truncate px-0.5 drop-shadow">
                      {b.name.replace(/Vice Bay |& Trade Center|& Shopping Mall/g, '')}
                    </span>
                    <span className="sr-only">{`${cx},${cy}`}</span>
                  </button>
                );
              })}

              {/* Featured Main City Attraction Pin — 120 m Twin-Tower Waterfall (East Calm Lagoon) */}
              {(() => {
                const attr = VICE_BAY_MAIN_ATTRACTION;
                const ap = worldToViceBayPercent(attr.worldX, attr.worldZ);
                const isSel = selectedCityPlace?.id === attr.id;
                return (
                  <button
                    type="button"
                    data-testid="vb-map-main-attraction-waterfall"
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      setSelectedCityPlace({
                        id: attr.id,
                        name: attr.name,
                        subtitle: attr.subtitle,
                        worldX: attr.overlookX,
                        worldZ: attr.overlookZ,
                        description: attr.description,
                      });
                      setGpsDestination({
                        x: attr.overlookX,
                        y: 0,
                        z: attr.overlookZ,
                      });
                    }}
                    title={`${attr.name} — ${attr.subtitle}`}
                    style={{ left: `${ap.x}%`, top: `${ap.y}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center cursor-pointer transition-transform ${
                      isSel ? 'scale-105 z-40' : 'z-30 hover:scale-105'
                    }`}
                  >
                    <div className="absolute right-full mr-1.5 flex flex-col items-end whitespace-nowrap">
                      <div className="flex items-center gap-1 rounded-full bg-slate-950/92 border border-amber-300 px-1.5 py-0.5 shadow-xl shadow-cyan-500/30">
                        <Sparkles className="w-2.5 h-2.5 text-amber-300 shrink-0" />
                        <Waves className="w-3 h-3 text-cyan-300 shrink-0" />
                        <span className="text-[8.5px] font-display font-extrabold tracking-wide text-white">
                          {attr.shortLabel}
                        </span>
                      </div>
                      <span className="mt-0.5 rounded bg-amber-400/95 px-1 py-px text-[6.5px] font-mono-tabular font-black uppercase tracking-wider text-slate-950 shadow">
                        Main · 120 m
                      </span>
                    </div>
                    <span className="relative flex h-4 w-4 items-center justify-center rounded-full bg-cyan-400 border-2 border-amber-300 shadow-lg shadow-cyan-400/60">
                      <span className="h-1.5 w-1.5 rounded-full bg-white" />
                    </span>
                  </button>
                );
              })()}

              {/* 8 Vice Bay Transit Bus Stops */}
              {VICE_BAY_BUS_STOPS.map((stop) => {
                const sp = worldToViceBayPercent(stop.pos.x, stop.pos.z);
                return (
                  <button
                    key={stop.id}
                    type="button"
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      setSelectedCityPlace({
                        id: stop.id,
                        name: stop.name,
                        subtitle: 'Coastal Transit Bus Stop',
                        worldX: stop.pos.x,
                        worldZ: stop.pos.z,
                        description: `Board Route 101 / 102 bus loops across Vice Bay districts.`,
                      });
                      setGpsDestination({ x: stop.pos.x, y: 0, z: stop.pos.z });
                    }}
                    title={stop.name}
                    style={{ left: `${sp.x}%`, top: `${sp.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-sky-400 border border-slate-950 text-[7px] font-bold text-slate-950 flex items-center justify-center shadow cursor-pointer z-25 hover:scale-125"
                  >
                    B
                  </button>
                );
              })}

              {/* Live Player Marker on Vice Bay Map */}
              {(() => {
                const pp = worldToViceBayPercent(playerPos.x, playerPos.z);
                if (pp.x < 0 || pp.x > 100 || pp.y < 0 || pp.y > 100) return null;
                return (
                  <div
                    style={{ left: `${pp.x}%`, top: `${pp.y}%` }}
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-30"
                  >
                    <div
                      style={{ transform: `rotate(${playerHeadingDeg}deg)` }}
                      className="w-4 h-4 rounded-full bg-sky-500 border-2 border-white flex items-center justify-center shadow-lg"
                    >
                      <span className="text-[8px] text-white font-bold leading-none">▲</span>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* Dedicated High-Resolution Metrovale City 12-District Metropolitan Map (exact 3D coords X:-2630..-2170, Z:-5630..-5170) */}
          {mapScope === 'metrovale' && (
            <div
              data-testid="metrovale-city-map-view"
              className="absolute inset-0 w-full h-full bg-[#0b192c]"
            >
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full">
                {/* Metropolitan Granite Terrace Slab + Centennial Botanical Park + Marina Canal Basin */}
                <rect x={0} y={0} width={100} height={100} fill="#1e293b" />
                {(() => {
                  const parkTl = worldToMetrovalePercent(-2482, -5593);
                  const parkBr = worldToMetrovalePercent(-2317, -5517);
                  const marinaTl = worldToMetrovalePercent(-2215, -5294);
                  const marinaBr = worldToMetrovalePercent(-2175, -5216);
                  const boardwalkTl = worldToMetrovalePercent(-2225, -5292);
                  const boardwalkBr = worldToMetrovalePercent(-2215, -5216);
                  const roundCenter = worldToMetrovalePercent(-2400, -5400);
                  const underpassTl = worldToMetrovalePercent(-2415, -5323);
                  const underpassBr = worldToMetrovalePercent(-2385, -5317);
                  return (
                    <>
                      <rect
                        x={parkTl.x}
                        y={parkTl.y}
                        width={parkBr.x - parkTl.x}
                        height={parkBr.y - parkTl.y}
                        fill="#166534"
                        stroke="#22c55e"
                        strokeWidth={0.3}
                        rx={1}
                      />
                      <rect
                        x={marinaTl.x}
                        y={marinaTl.y}
                        width={marinaBr.x - marinaTl.x}
                        height={marinaBr.y - marinaTl.y}
                        fill="#0284c7"
                        stroke="#38bdf8"
                        strokeWidth={0.35}
                      />
                      <rect
                        x={boardwalkTl.x}
                        y={boardwalkTl.y}
                        width={boardwalkBr.x - boardwalkTl.x}
                        height={boardwalkBr.y - boardwalkTl.y}
                        fill="#78350f"
                        stroke="#fbbf24"
                        strokeWidth={0.2}
                      />
                      <rect
                        x={underpassTl.x}
                        y={underpassTl.y}
                        width={underpassBr.x - underpassTl.x}
                        height={underpassBr.y - underpassTl.y}
                        fill="#fb923c"
                        opacity={0.7}
                      />
                      <circle
                        cx={roundCenter.x}
                        cy={roundCenter.y}
                        r={3.8}
                        fill="#334155"
                        stroke="#fbbf24"
                        strokeWidth={0.4}
                      />
                    </>
                  );
                })()}

                {/* Shaded 12 Metrovale District Boundaries */}
                {METROVALE_12_DISTRICTS.map((dist) => {
                  const tl = worldToMetrovalePercent(dist.minX, dist.minZ);
                  const br = worldToMetrovalePercent(dist.maxX, dist.maxZ);
                  const w = Math.max(2, br.x - tl.x);
                  const h = Math.max(2, br.y - tl.y);
                  return (
                    <g key={dist.id}>
                      <rect
                        x={tl.x}
                        y={tl.y}
                        width={w}
                        height={h}
                        fill={dist.accentHex}
                        fillOpacity={0.08}
                        stroke={dist.accentHex}
                        strokeOpacity={0.42}
                        strokeWidth={0.25}
                        strokeDasharray="0.8 0.5"
                      />
                      <text
                        x={Math.max(4, Math.min(96, tl.x + w * 0.5))}
                        y={Math.max(4, Math.min(97, tl.y + h * 0.16))}
                        textAnchor="middle"
                        fill={dist.accentHex}
                        fillOpacity={0.88}
                        fontSize="1.65"
                        fontWeight="bold"
                      >
                        {dist.number}. {dist.shortLabel}
                      </text>
                    </g>
                  );
                })}

                {/* Metrovale North-South Avenues: West Financial (-2510), Sovereign Grand (-2400), East Corporate (-2290) */}
                {[-2510, -2400, -2290].map((rx) => {
                  const p1 = worldToMetrovalePercent(rx, -5610);
                  const p2 = worldToMetrovalePercent(rx, -5185);
                  return (
                    <line
                      key={`mv_ns_${rx}`}
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke={rx === -2400 ? '#cbd5e1' : '#64748b'}
                      strokeWidth={rx === -2400 ? 1.85 : 1.25}
                    />
                  );
                })}
                {/* Metrovale East-West Boulevards: North Orbital (-5500), Central Financial (-5400), Civic Blvd (-5300), South Transit (-5210) */}
                {[-5500, -5400, -5300, -5210].map((rz) => {
                  const p1 = worldToMetrovalePercent(-2610, rz);
                  const p2 = worldToMetrovalePercent(-2190, rz);
                  return (
                    <line
                      key={`mv_ew_${rz}`}
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke={rz === -5400 ? '#cbd5e1' : '#64748b'}
                      strokeWidth={rz === -5400 ? 1.7 : 1.2}
                    />
                  );
                })}
                {/* Elevated Orbital Flyover Overpass (Z = -5480) */}
                {(() => {
                  const f1 = worldToMetrovalePercent(-2485, -5480);
                  const f2 = worldToMetrovalePercent(-2315, -5480);
                  return (
                    <line
                      x1={f1.x}
                      y1={f1.y}
                      x2={f2.x}
                      y2={f2.y}
                      stroke="#38bdf8"
                      strokeWidth={0.85}
                    />
                  );
                })()}
                {/* Dedicated Emerald Cycle Lanes */}
                {[-2390.2, -2281.5].map((bx) => {
                  const b1 = worldToMetrovalePercent(bx, -5590);
                  const b2 = worldToMetrovalePercent(bx, -5200);
                  return (
                    <line
                      key={`mv_bike_map_${bx}`}
                      x1={b1.x}
                      y1={b1.y}
                      x2={b2.x}
                      y2={b2.y}
                      stroke="#10b981"
                      strokeWidth={0.38}
                    />
                  );
                })}

                {/* Active GPS Route Polyline inside Metrovale City */}
                {gpsRoute && gpsRoute.waypoints.length >= 2 && (
                  <polyline
                    fill="none"
                    stroke="#d946ef"
                    strokeWidth={0.95}
                    strokeDasharray="1.4 0.8"
                    strokeLinecap="round"
                    points={gpsRoute.waypoints
                      .map((pt) => {
                        const p = worldToMetrovalePercent(pt.x, pt.z);
                        return `${p.x.toFixed(2)},${p.y.toFixed(2)}`;
                      })
                      .join(' ')}
                  />
                )}
              </svg>

              {/* Interactive All-14 Metrovale Enterable Landmark Buildings */}
              {METROVALE_LANDMARK_BUILDINGS.map((b) => {
                const tl = worldToMetrovalePercent(b.minX, b.minZ);
                const br = worldToMetrovalePercent(b.maxX, b.maxZ);
                const door = b.walkInDoor ?? b.interiorDoor;
                const isSel = selectedCityPlace?.id === b.id;
                const badgeBg =
                  b.purpose === 'Hospital'
                    ? 'bg-rose-600 border-rose-200'
                    : b.purpose === 'Police Station'
                      ? 'bg-blue-600 border-blue-200'
                      : b.purpose === 'Bank & Financial' || b.purpose === 'Civic Center'
                        ? 'bg-amber-600 border-amber-200'
                        : b.purpose === 'Technology Hub'
                          ? 'bg-cyan-600 border-cyan-200'
                          : b.purpose === 'Entertainment'
                            ? 'bg-violet-600 border-violet-200'
                            : 'bg-emerald-600 border-emerald-200';
                return (
                  <button
                    key={b.id}
                    type="button"
                    data-testid={`mv-map-bldg-${b.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      const tx = door?.x ?? (b.minX + b.maxX) * 0.5;
                      const tz = door?.z ?? (b.minZ + b.maxZ) * 0.5;
                      setSelectedCityPlace({
                        id: b.id,
                        name: b.name,
                        subtitle: `${b.purpose} · ${b.floors ?? 1}F`,
                        worldX: tx,
                        worldZ: tz,
                        description: `${b.purpose} in Metrovale City — enterable building (${Math.round(b.maxX - b.minX)}×${Math.round(b.maxZ - b.minZ)}m).`,
                      });
                      setGpsDestination({ x: tx, y: 8, z: tz });
                    }}
                    title={`${b.name} (${b.purpose})`}
                    style={{
                      left: `${tl.x}%`,
                      top: `${tl.y}%`,
                      width: `${Math.max(3.2, br.x - tl.x)}%`,
                      height: `${Math.max(2.6, br.y - tl.y)}%`,
                    }}
                    className={`absolute rounded-sm border text-[7.5px] font-display font-bold text-white flex items-center justify-center overflow-hidden cursor-pointer transition-transform ${badgeBg} ${
                      isSel ? 'ring-2 ring-white scale-110 z-30' : 'opacity-92 hover:opacity-100 hover:z-20'
                    }`}
                  >
                    <span className="truncate px-0.5 drop-shadow">
                      {b.name.replace(/Metrovale /g, '')}
                    </span>
                  </button>
                );
              })}

              {/* 4 Metrovale Route 201 Transit Bus Stops */}
              {METROVALE_BUS_STOPS.map((stop) => {
                const sp = worldToMetrovalePercent(stop.pos.x, stop.pos.z);
                return (
                  <button
                    key={stop.id}
                    type="button"
                    data-testid={`mv-map-bus-${stop.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      setSelectedCityPlace({
                        id: stop.id,
                        name: stop.name,
                        subtitle: 'Route 201 Metrovale Bus Stop',
                        worldX: stop.pos.x,
                        worldZ: stop.pos.z,
                        description: 'Board Route 201 Metropolitan Loop bus across all 12 Metrovale districts.',
                      });
                      setGpsDestination({ x: stop.pos.x, y: 8, z: stop.pos.z });
                    }}
                    title={stop.name}
                    style={{ left: `${sp.x}%`, top: `${sp.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-amber-400 border border-slate-950 text-[7px] font-bold text-slate-950 flex items-center justify-center shadow cursor-pointer z-25 hover:scale-125"
                  >
                    B
                  </button>
                );
              })}

              {/* Live Player Marker on Metrovale Map */}
              {(() => {
                const pp = worldToMetrovalePercent(playerPos.x, playerPos.z);
                if (pp.x < 0 || pp.x > 100 || pp.y < 0 || pp.y > 100) return null;
                return (
                  <div
                    style={{ left: `${pp.x}%`, top: `${pp.y}%` }}
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-30"
                  >
                    <div
                      style={{ transform: `rotate(${playerHeadingDeg}deg)` }}
                      className="w-4 h-4 rounded-full bg-sky-500 border-2 border-white flex items-center justify-center shadow-lg"
                    >
                      <span className="text-[8px] text-white font-bold leading-none">▲</span>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* Dedicated High-Resolution Sunridge Hills 10-District Residential & Suburban Map (exact 3D coords X:-13830..-13370, Z:5170..5630) */}
          {mapScope === 'sunridge' && (
            <div
              data-testid="sunridge-hills-map-view"
              className="absolute inset-0 w-full h-full bg-[#132a1c]"
            >
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full">
                {/* Verdant Hillside Residential Lawn Plateau + Sunridge Community Park + Willow Creek + Botanical Duck Pond */}
                <rect x={0} y={0} width={100} height={100} fill="#183623" />
                {(() => {
                  const parkTl = worldToSunridgePercent(-13604, 5431);
                  const parkBr = worldToSunridgePercent(-13512, 5507);
                  const pondCenter = worldToSunridgePercent(-13554, 5482);
                  const courtTl = worldToSunridgePercent(-13594, 5466);
                  const courtBr = worldToSunridgePercent(-13574, 5494);
                  const creek1 = worldToSunridgePercent(-13492, 5175);
                  const creek2 = worldToSunridgePercent(-13492, 5625);
                  const bridgeTl = worldToSunridgePercent(-13504, 5392);
                  const bridgeBr = worldToSunridgePercent(-13480, 5408);
                  const roundCenter = worldToSunridgePercent(-13600, 5400);
                  return (
                    <>
                      <rect
                        x={parkTl.x}
                        y={parkTl.y}
                        width={parkBr.x - parkTl.x}
                        height={parkBr.y - parkTl.y}
                        fill="#15803d"
                        stroke="#4ade80"
                        strokeWidth={0.3}
                        rx={1.2}
                      />
                      <rect
                        x={courtTl.x}
                        y={courtTl.y}
                        width={courtBr.x - courtTl.x}
                        height={courtBr.y - courtTl.y}
                        fill="#1d4ed8"
                        stroke="#f8fafc"
                        strokeWidth={0.25}
                      />
                      <line
                        x1={creek1.x}
                        y1={creek1.y}
                        x2={creek2.x}
                        y2={creek2.y}
                        stroke="#0284c7"
                        strokeWidth={2.4}
                      />
                      <circle
                        cx={pondCenter.x}
                        cy={pondCenter.y}
                        r={2.8}
                        fill="#0284c7"
                        stroke="#7dd3fc"
                        strokeWidth={0.35}
                      />
                      <rect
                        x={bridgeTl.x}
                        y={bridgeTl.y}
                        width={bridgeBr.x - bridgeTl.x}
                        height={bridgeBr.y - bridgeTl.y}
                        fill="#d6d3d1"
                        stroke="#fbbf24"
                        strokeWidth={0.3}
                      />
                      <circle
                        cx={roundCenter.x}
                        cy={roundCenter.y}
                        r={3.8}
                        fill="#334155"
                        stroke="#4ade80"
                        strokeWidth={0.4}
                      />
                    </>
                  );
                })()}

                {/* Shaded 10 Sunridge Hills District Boundaries */}
                {SUNRIDGE_10_DISTRICTS.map((dist) => {
                  const tl = worldToSunridgePercent(dist.minX, dist.minZ);
                  const br = worldToSunridgePercent(dist.maxX, dist.maxZ);
                  const w = Math.max(2, br.x - tl.x);
                  const h = Math.max(2, br.y - tl.y);
                  return (
                    <g key={dist.id}>
                      <rect
                        x={tl.x}
                        y={tl.y}
                        width={w}
                        height={h}
                        fill={dist.accentHex}
                        fillOpacity={0.09}
                        stroke={dist.accentHex}
                        strokeOpacity={0.45}
                        strokeWidth={0.25}
                        strokeDasharray="0.8 0.5"
                      />
                      <text
                        x={Math.max(4, Math.min(96, tl.x + w * 0.5))}
                        y={Math.max(4, Math.min(97, tl.y + h * 0.16))}
                        textAnchor="middle"
                        fill={dist.accentHex}
                        fillOpacity={0.92}
                        fontSize="1.65"
                        fontWeight="bold"
                      >
                        {dist.number}. {dist.shortLabel}
                      </text>
                    </g>
                  );
                })}

                {/* Sunridge North-South Suburban Streets: West Maple Ave (-13665), Central Sunridge Parkway (-13600), East Oakwood Drive (-13510) */}
                {[-13665, -13600, -13510].map((rx) => {
                  const p1 = worldToSunridgePercent(rx, 5180);
                  const p2 = worldToSunridgePercent(rx, 5620);
                  return (
                    <line
                      key={`sr_ns_${rx}`}
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke={rx === -13600 ? '#cbd5e1' : '#64748b'}
                      strokeWidth={rx === -13600 ? 1.8 : 1.25}
                    />
                  );
                })}
                {/* Sunridge East-West Boulevards: North Crestview Ridge (5280), Main Sunridge Shopping & School Blvd (5400), South Countryside Lane (5515) */}
                {[5280, 5400, 5515].map((rz) => {
                  const p1 = worldToSunridgePercent(-13805, rz);
                  const p2 = worldToSunridgePercent(-13405, rz);
                  return (
                    <line
                      key={`sr_ew_${rz}`}
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke={rz === 5400 ? '#cbd5e1' : '#64748b'}
                      strokeWidth={rz === 5400 ? 1.75 : 1.2}
                    />
                  );
                })}
                {/* Dedicated Emerald Cycle Lanes */}
                {[-13591.5, -13503.2].map((bx) => {
                  const b1 = worldToSunridgePercent(bx, 5190);
                  const b2 = worldToSunridgePercent(bx, 5610);
                  return (
                    <line
                      key={`sr_bike_map_${bx}`}
                      x1={b1.x}
                      y1={b1.y}
                      x2={b2.x}
                      y2={b2.y}
                      stroke="#10b981"
                      strokeWidth={0.4}
                    />
                  );
                })}

                {/* Active GPS Route Polyline inside Sunridge Hills */}
                {gpsRoute && gpsRoute.waypoints.length >= 2 && (
                  <polyline
                    fill="none"
                    stroke="#d946ef"
                    strokeWidth={0.95}
                    strokeDasharray="1.4 0.8"
                    strokeLinecap="round"
                    points={gpsRoute.waypoints
                      .map((pt) => {
                        const p = worldToSunridgePercent(pt.x, pt.z);
                        return `${p.x.toFixed(2)},${p.y.toFixed(2)}`;
                      })
                      .join(' ')}
                  />
                )}
              </svg>

              {/* Interactive All-15 Sunridge Hills Enterable Houses, Public Facilities & Shops */}
              {SUNRIDGE_LANDMARK_BUILDINGS.map((b) => {
                const tl = worldToSunridgePercent(b.minX, b.minZ);
                const br = worldToSunridgePercent(b.maxX, b.maxZ);
                const door = b.walkInDoor ?? b.interiorDoor;
                const isSel = selectedCityPlace?.id === b.id;
                const badgeBg =
                  b.purpose === 'Hospital'
                    ? 'bg-rose-600 border-rose-200'
                    : b.purpose === 'Police Station'
                      ? 'bg-blue-600 border-blue-200'
                      : b.purpose === 'Civic Center' || b.purpose === 'School & College'
                        ? 'bg-amber-600 border-amber-200'
                        : b.purpose === 'Shopping Mall' || b.purpose === 'Restaurant & Lounge' || b.purpose === 'Auto Garage & Fuel' || b.purpose === 'Car Showroom'
                          ? 'bg-cyan-600 border-cyan-200'
                          : 'bg-emerald-600 border-emerald-200';
                return (
                  <button
                    key={b.id}
                    type="button"
                    data-testid={`sr-map-bldg-${b.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      const tx = door?.x ?? (b.minX + b.maxX) * 0.5;
                      const tz = door?.z ?? (b.minZ + b.maxZ) * 0.5;
                      setSelectedCityPlace({
                        id: b.id,
                        name: b.name,
                        subtitle: `${b.purpose} · ${b.floors ?? 1}F`,
                        worldX: tx,
                        worldZ: tz,
                        description: `${b.purpose} in Sunridge Hills — enterable building (${Math.round(b.maxX - b.minX)}×${Math.round(b.maxZ - b.minZ)}m).`,
                      });
                      setGpsDestination({ x: tx, y: 28, z: tz });
                    }}
                    title={`${b.name} (${b.purpose})`}
                    style={{
                      left: `${tl.x}%`,
                      top: `${tl.y}%`,
                      width: `${Math.max(3.2, br.x - tl.x)}%`,
                      height: `${Math.max(2.6, br.y - tl.y)}%`,
                    }}
                    className={`absolute rounded-sm border text-[7.5px] font-display font-bold text-white flex items-center justify-center overflow-hidden cursor-pointer transition-transform ${badgeBg} ${
                      isSel ? 'ring-2 ring-white scale-110 z-30' : 'opacity-92 hover:opacity-100 hover:z-20'
                    }`}
                  >
                    <span className="truncate px-0.5 drop-shadow">
                      {b.name.replace(/Sunridge /g, '')}
                    </span>
                  </button>
                );
              })}

              {/* 4 Sunridge Route 301 Transit Bus Stops */}
              {SUNRIDGE_BUS_STOPS.map((stop) => {
                const sp = worldToSunridgePercent(stop.pos.x, stop.pos.z);
                return (
                  <button
                    key={stop.id}
                    type="button"
                    data-testid={`sr-map-bus-${stop.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      setSelectedCityPlace({
                        id: stop.id,
                        name: stop.name,
                        subtitle: 'Route 301 Sunridge Bus Stop',
                        worldX: stop.pos.x,
                        worldZ: stop.pos.z,
                        description: 'Board Route 301 Suburban Community Loop bus across all 10 Sunridge Hills neighbourhoods.',
                      });
                      setGpsDestination({ x: stop.pos.x, y: 28, z: stop.pos.z });
                    }}
                    title={stop.name}
                    style={{ left: `${sp.x}%`, top: `${sp.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-emerald-400 border border-slate-950 text-[7px] font-bold text-slate-950 flex items-center justify-center shadow cursor-pointer z-25 hover:scale-125"
                  >
                    B
                  </button>
                );
              })}

              {/* Live Player Marker on Sunridge Map */}
              {(() => {
                const pp = worldToSunridgePercent(playerPos.x, playerPos.z);
                if (pp.x < 0 || pp.x > 100 || pp.y < 0 || pp.y > 100) return null;
                return (
                  <div
                    style={{ left: `${pp.x}%`, top: `${pp.y}%` }}
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-30"
                  >
                    <div
                      style={{ transform: `rotate(${playerHeadingDeg}deg)` }}
                      className="w-4 h-4 rounded-full bg-sky-500 border-2 border-white flex items-center justify-center shadow-lg"
                    >
                      <span className="text-[8px] text-white font-bold leading-none">▲</span>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* Dedicated High-Resolution Ironridge Industrial Zone 12-District Map (exact 3D coords X:-1360..-840, Z:-3550..-3030) */}
          {mapScope === 'ironridge' && (
            <div
              data-testid="ironridge-map-view"
              className="absolute inset-0 w-full h-full bg-[#111827]"
            >
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full">
                {/* Reinforced Concrete Industrial Apron + Green Buffer Perimeter + Rail Terminal Yard + Water Clarifier Basins */}
                <rect x={0} y={0} width={100} height={100} fill="#1f2937" />
                {(() => {
                  const railYardTl = worldToIronridgePercent(-1096, -3425);
                  const railYardBr = worldToIronridgePercent(-1062, -3210);
                  const clarifier1 = worldToIronridgePercent(-1305, -3235);
                  const clarifier2 = worldToIronridgePercent(-1292, -3235);
                  const greenBeltTl = worldToIronridgePercent(-1348, -3538);
                  const greenBeltBr = worldToIronridgePercent(-852, -3042);
                  return (
                    <>
                      <rect
                        x={greenBeltTl.x}
                        y={greenBeltTl.y}
                        width={greenBeltBr.x - greenBeltTl.x}
                        height={greenBeltBr.y - greenBeltTl.y}
                        fill="none"
                        stroke="#15803d"
                        strokeWidth={1.2}
                        strokeDasharray="1.8 0.8"
                        opacity={0.75}
                      />
                      <rect
                        x={railYardTl.x}
                        y={railYardTl.y}
                        width={railYardBr.x - railYardTl.x}
                        height={railYardBr.y - railYardTl.y}
                        fill="#334155"
                        stroke="#f59e0b"
                        strokeWidth={0.35}
                      />
                      <circle
                        cx={clarifier1.x}
                        cy={clarifier1.y}
                        r={1.6}
                        fill="#0284c7"
                        stroke="#7dd3fc"
                        strokeWidth={0.3}
                      />
                      <circle
                        cx={clarifier2.x}
                        cy={clarifier2.y}
                        r={1.6}
                        fill="#0284c7"
                        stroke="#7dd3fc"
                        strokeWidth={0.3}
                      />
                    </>
                  );
                })()}

                {/* Shaded 12 Ironridge Industrial District Boundaries */}
                {IRONRIDGE_12_DISTRICTS.map((dist) => {
                  const tl = worldToIronridgePercent(dist.minX, dist.minZ);
                  const br = worldToIronridgePercent(dist.maxX, dist.maxZ);
                  const w = Math.max(2, br.x - tl.x);
                  const h = Math.max(2, br.y - tl.y);
                  return (
                    <g key={dist.id}>
                      <rect
                        x={tl.x}
                        y={tl.y}
                        width={w}
                        height={h}
                        fill={dist.accentHex}
                        fillOpacity={0.09}
                        stroke={dist.accentHex}
                        strokeOpacity={0.48}
                        strokeWidth={0.25}
                        strokeDasharray="0.8 0.5"
                      />
                      <text
                        x={Math.max(4, Math.min(96, tl.x + w * 0.5))}
                        y={Math.max(2.6, Math.min(97, tl.y + 2.6))}
                        textAnchor="middle"
                        fill={dist.accentHex}
                        fillOpacity={0.98}
                        stroke="#050b16"
                        strokeWidth={0.45}
                        paintOrder="stroke"
                        fontSize="1.5"
                        fontWeight="bold"
                      >
                        {dist.number}. {dist.shortLabel}
                      </text>
                    </g>
                  );
                })}

                {/* Ironridge North-South Heavy-Vehicle Avenues: West Foundry (-1210), Central Freight Spine (-1100), East Logistics (-985) */}
                {[-1210, -1100, -985].map((rx) => {
                  const p1 = worldToIronridgePercent(rx, -3540);
                  const p2 = worldToIronridgePercent(rx, -3050);
                  return (
                    <line
                      key={`ir_ns_${rx}`}
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke={rx === -1100 ? '#cbd5e1' : '#64748b'}
                      strokeWidth={rx === -1100 ? 1.9 : 1.35}
                    />
                  );
                })}
                {/* Ironridge East-West Freight Boulevards: South Steelworks (-3415), Mid-Zone Intermodal (-3300), North Admin (-3195), North Gate (-3110) */}
                {[-3415, -3300, -3195, -3110].map((rz) => {
                  const p1 = worldToIronridgePercent(-1345, rz);
                  const p2 = worldToIronridgePercent(-855, rz);
                  return (
                    <line
                      key={`ir_ew_${rz}`}
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke={rz === -3300 ? '#cbd5e1' : '#64748b'}
                      strokeWidth={rz === -3300 ? 1.85 : 1.3}
                    />
                  );
                })}
                {/* Dual Intermodal Freight Railway Tracks (Track 1 @ X = -1088, Track 2 @ X = -1080) */}
                {[-1088, -1080].map((rx) => {
                  const r1 = worldToIronridgePercent(rx, -3545);
                  const r2 = worldToIronridgePercent(rx, -3045);
                  return (
                    <line
                      key={`ir_map_rail_${rx}`}
                      x1={r1.x}
                      y1={r1.y}
                      x2={r2.x}
                      y2={r2.y}
                      stroke="#f59e0b"
                      strokeWidth={0.55}
                      strokeDasharray="1.1 0.65"
                    />
                  );
                })}

                {/* Active GPS Route Polyline inside Ironridge Industrial Zone */}
                {gpsRoute && gpsRoute.waypoints.length >= 2 && (
                  <polyline
                    fill="none"
                    stroke="#d946ef"
                    strokeWidth={0.95}
                    strokeDasharray="1.4 0.8"
                    strokeLinecap="round"
                    points={gpsRoute.waypoints
                      .map((pt) => {
                        const p = worldToIronridgePercent(pt.x, pt.z);
                        return `${p.x.toFixed(2)},${p.y.toFixed(2)}`;
                      })
                      .join(' ')}
                  />
                )}
              </svg>

              {/* Interactive All-15 Ironridge Enterable Factories, Foundries, Warehouses & Industrial Landmarks */}
              {IRONRIDGE_LANDMARK_BUILDINGS.map((b) => {
                const tl = worldToIronridgePercent(b.minX, b.minZ);
                const br = worldToIronridgePercent(b.maxX, b.maxZ);
                const door = b.walkInDoor ?? b.interiorDoor;
                const isSel = selectedCityPlace?.id === b.id;
                const badgeBg =
                  b.id.includes('steel') || b.id.includes('heavy') || b.id.includes('alloy')
                    ? 'bg-orange-600 border-orange-200'
                    : b.id.includes('rail') || b.id.includes('logistics') || b.id.includes('warehouse')
                      ? 'bg-amber-600 border-amber-200'
                      : b.id.includes('research') || b.id.includes('electronics') || b.id.includes('auto')
                        ? 'bg-sky-600 border-sky-200'
                        : b.id.includes('water') || b.id.includes('chemical')
                          ? 'bg-emerald-600 border-emerald-200'
                          : 'bg-slate-600 border-slate-200';
                return (
                  <button
                    key={b.id}
                    type="button"
                    data-testid={`ir-map-bldg-${b.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      const tx = door?.x ?? (b.minX + b.maxX) * 0.5;
                      const tz = door?.z ?? (b.minZ + b.maxZ) * 0.5;
                      setSelectedCityPlace({
                        id: b.id,
                        name: b.name,
                        subtitle: `${b.purpose} · ${b.floors ?? 2}F`,
                        worldX: tx,
                        worldZ: tz,
                        description: `${b.purpose} in Ironridge Industrial Zone — enterable facility (${Math.round(b.maxX - b.minX)}×${Math.round(b.maxZ - b.minZ)}m) with production machinery & upper control room.`,
                      });
                      setGpsDestination({ x: tx, y: 6, z: tz });
                    }}
                    title={`${b.name} (${b.purpose})`}
                    style={{
                      left: `${tl.x}%`,
                      top: `${tl.y}%`,
                      width: `${Math.max(3.6, br.x - tl.x)}%`,
                      height: `${Math.max(2.8, br.y - tl.y)}%`,
                    }}
                    className={`absolute rounded-sm border text-[7.5px] font-display font-bold text-white flex items-center justify-center overflow-hidden cursor-pointer transition-transform ${badgeBg} ${
                      isSel ? 'ring-2 ring-white scale-110 z-30' : 'opacity-92 hover:opacity-100 hover:z-20'
                    }`}
                  >
                    <span className="truncate px-0.5 drop-shadow">
                      {b.name.replace(/Ironridge /g, '')}
                    </span>
                  </button>
                );
              })}

              {/* 4 Ironridge Route 401 Shift Shuttle Bus Stops */}
              {IRONRIDGE_BUS_STOPS.map((stop) => {
                const sp = worldToIronridgePercent(stop.pos.x, stop.pos.z);
                return (
                  <button
                    key={stop.id}
                    type="button"
                    data-testid={`ir-map-bus-${stop.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      setSelectedCityPlace({
                        id: stop.id,
                        name: stop.name,
                        subtitle: 'Route 401 Ironridge Shuttle Stop',
                        worldX: stop.pos.x,
                        worldZ: stop.pos.z,
                        description: 'Board Route 401 Industrial Shift Shuttle Loop across all 12 Ironridge districts.',
                      });
                      setGpsDestination({ x: stop.pos.x, y: 6, z: stop.pos.z });
                    }}
                    title={stop.name}
                    style={{ left: `${sp.x}%`, top: `${sp.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-amber-400 border border-slate-950 text-[7px] font-bold text-slate-950 flex items-center justify-center shadow cursor-pointer z-25 hover:scale-125"
                  >
                    B
                  </button>
                );
              })}

              {/* Live Player Marker on Ironridge Map */}
              {(() => {
                const pp = worldToIronridgePercent(playerPos.x, playerPos.z);
                if (pp.x < 0 || pp.x > 100 || pp.y < 0 || pp.y > 100) return null;
                return (
                  <div
                    style={{ left: `${pp.x}%`, top: `${pp.y}%` }}
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-30"
                  >
                    <div
                      style={{ transform: `rotate(${playerHeadingDeg}deg)` }}
                      className="w-4 h-4 rounded-full bg-sky-500 border-2 border-white flex items-center justify-center shadow-lg"
                    >
                      <span className="text-[8px] text-white font-bold leading-none">▲</span>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* PHASE 15: PARADISE BEACH 12-DISTRICT COASTAL RESORT & MARINA MAP VIEW */}
          {mapScope === 'paradise' && (
            <div
              data-testid="paradise-beach-map-view"
              className="absolute inset-0 bg-[#082f49] overflow-hidden select-none"
            >
              {/* Coastal Terrace, Golden Sand Beach, Turquoise Lagoon, Boardwalk & Marina Piers SVG */}
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
                {/* Resort Land Terrace */}
                {(() => {
                  const landTl = worldToParadisePercent(-1785, -7735);
                  const landBr = worldToParadisePercent(-1434, -7265);
                  const sandTl = worldToParadisePercent(-1434, -7735);
                  const sandBr = worldToParadisePercent(-1395, -7265);
                  const lagTl = worldToParadisePercent(-1395, -7735);
                  const lagBr = worldToParadisePercent(-1314, -7265);
                  return (
                    <>
                      <rect x={landTl.x} y={landTl.y} width={landBr.x - landTl.x} height={landBr.y - landTl.y} fill="#164e63" opacity="0.55" />
                      <rect x={sandTl.x} y={sandTl.y} width={sandBr.x - sandTl.x} height={sandBr.y - sandTl.y} fill="#f6e2b3" opacity="0.72" />
                      <rect x={lagTl.x} y={lagTl.y} width={lagBr.x - lagTl.x} height={lagBr.y - lagTl.y} fill="#06b6d4" opacity="0.62" />
                    </>
                  );
                })()}
                {/* 12 Paradise Beach District Zoning Rectangles */}
                {PARADISE_12_DISTRICTS.map((dist) => {
                  const tl = worldToParadisePercent(dist.minX, dist.minZ);
                  const br = worldToParadisePercent(dist.maxX, dist.maxZ);
                  return (
                    <g key={dist.id}>
                      <rect
                        x={tl.x}
                        y={tl.y}
                        width={br.x - tl.x}
                        height={br.y - tl.y}
                        fill={dist.accentHex}
                        fillOpacity="0.14"
                        stroke={dist.accentHex}
                        strokeWidth="0.28"
                        strokeDasharray="1 0.8"
                      />
                      <text
                        x={(tl.x + br.x) * 0.5}
                        y={tl.y + 2.5}
                        textAnchor="middle"
                        fill={dist.accentHex}
                        stroke="#050b16"
                        strokeWidth="0.45"
                        paintOrder="stroke"
                        fontSize="1.5"
                        fontWeight="800"
                      >
                        {dist.number}. {dist.shortLabel}
                      </text>
                    </g>
                  );
                })}
                {/* North-South Roads & Oceanfront Boardwalk */}
                {[
                  { x: -1660, color: '#64748b', w: 0.9 },
                  { x: -1550, color: '#94a3b8', w: 1.2 },
                  { x: -1440, color: '#d97706', w: 1.1 },
                ].map((rd) => {
                  const p1 = worldToParadisePercent(rd.x, -7730);
                  const p2 = worldToParadisePercent(rd.x, -7270);
                  return (
                    <line
                      key={`pb_map_v_${rd.x}`}
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke={rd.color}
                      strokeWidth={rd.w}
                    />
                  );
                })}
                {/* East-West Coastal Roads */}
                {[-7620, -7500, -7390, -7305].map((rz) => {
                  const p1 = worldToParadisePercent(-1780, rz);
                  const p2 = worldToParadisePercent(-1440, rz);
                  return (
                    <line
                      key={`pb_map_h_${rz}`}
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke="#94a3b8"
                      strokeWidth={rz === -7500 ? 1.1 : 0.8}
                    />
                  );
                })}
                {/* Marina & Fishing Piers extending into Turquoise Lagoon */}
                {[-7500, -7452, -7414, -7356].map((pz) => {
                  const p1 = worldToParadisePercent(-1402, pz);
                  const p2 = worldToParadisePercent(-1362, pz);
                  return (
                    <line
                      key={`pb_map_pier_${pz}`}
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke="#fbbf24"
                      strokeWidth={0.9}
                    />
                  );
                })}
              </svg>

              {/* 15 Clickable Enterable Paradise Beach Resorts, Hotels, Restaurants, Marina & Pavilions */}
              {PARADISE_LANDMARK_BUILDINGS.map((b) => {
                const tl = worldToParadisePercent(b.minX, b.minZ);
                const br = worldToParadisePercent(b.maxX, b.maxZ);
                const cx = (b.minX + b.maxX) * 0.5;
                const cz = (b.minZ + b.maxZ) * 0.5;
                const isSel = selectedCityPlace?.id === b.id;
                const badgeBg = b.id.includes('resort') || b.id.includes('hotel')
                  ? 'bg-sky-600/90 border-sky-300'
                  : b.id.includes('marina') || b.id.includes('reef')
                    ? 'bg-cyan-600/90 border-cyan-300'
                    : b.id.includes('marlin') || b.id.includes('solis') || b.id.includes('club')
                      ? 'bg-rose-600/90 border-rose-300'
                      : b.id.includes('conservation') || b.id.includes('camp')
                        ? 'bg-emerald-600/90 border-emerald-300'
                        : 'bg-amber-600/90 border-amber-300';
                return (
                  <button
                    key={b.id}
                    type="button"
                    data-testid={`pb-map-bldg-${b.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      setSelectedCityPlace({
                        id: b.id,
                        name: b.name,
                        subtitle: 'Enterable Paradise Beach Landmark · 2F',
                        worldX: b.walkInDoor?.x ?? cx,
                        worldZ: b.walkInDoor?.z ?? cz,
                        description: `Walk-in multi-room coastal landmark at Paradise Beach (${Math.round(cx)}m, ${Math.round(cz)}m).`,
                      });
                      setGpsDestination({ x: b.walkInDoor?.x ?? cx, y: 2.2, z: b.walkInDoor?.z ?? cz });
                    }}
                    style={{
                      left: `${tl.x}%`,
                      top: `${tl.y}%`,
                      width: `${Math.max(4.4, br.x - tl.x)}%`,
                      height: `${Math.max(3.6, br.y - tl.y)}%`,
                    }}
                    className={`absolute rounded-sm border text-[7.5px] font-display font-bold text-white flex items-center justify-center overflow-hidden cursor-pointer transition-transform ${badgeBg} ${
                      isSel ? 'ring-2 ring-white scale-110 z-30' : 'opacity-92 hover:opacity-100 hover:z-20'
                    }`}
                  >
                    <span className="truncate px-0.5 drop-shadow">
                      {b.name.replace(/Paradise /g, '')}
                    </span>
                  </button>
                );
              })}

              {/* 4 Paradise Beach Route 501 Coastal Resort Shuttle Stops */}
              {PARADISE_BUS_STOPS.map((stop) => {
                const sp = worldToParadisePercent(stop.pos.x, stop.pos.z);
                return (
                  <button
                    key={stop.id}
                    type="button"
                    data-testid={`pb-map-bus-${stop.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      setSelectedCityPlace({
                        id: stop.id,
                        name: stop.name,
                        subtitle: 'Route 501 Resort Shuttle Stop',
                        worldX: stop.pos.x,
                        worldZ: stop.pos.z,
                        description: 'Board Route 501 Paradise Beach Resort Shuttle Loop across all 12 coastal districts.',
                      });
                      setGpsDestination({ x: stop.pos.x, y: 2.2, z: stop.pos.z });
                    }}
                    title={stop.name}
                    style={{ left: `${sp.x}%`, top: `${sp.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-cyan-400 border border-slate-950 text-[7px] font-bold text-slate-950 flex items-center justify-center shadow cursor-pointer z-25 hover:scale-125"
                  >
                    B
                  </button>
                );
              })}

              {/* Live Player Marker on Paradise Beach Map */}
              {(() => {
                const pp = worldToParadisePercent(playerPos.x, playerPos.z);
                if (pp.x < 0 || pp.x > 100 || pp.y < 0 || pp.y > 100) return null;
                return (
                  <div
                    style={{ left: `${pp.x}%`, top: `${pp.y}%` }}
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-30"
                  >
                    <div
                      style={{ transform: `rotate(${playerHeadingDeg}deg)` }}
                      className="w-4 h-4 rounded-full bg-sky-500 border-2 border-white flex items-center justify-center shadow-lg"
                    >
                      <span className="text-[8px] text-white font-bold leading-none">▲</span>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* Phase 16: Dedicated Evergreen Forest 12-District Ecosystem, River, Lake & Trail Map View */}
          {mapScope === 'evergreen' && (
            <div
              data-testid="evergreen-forest-map-view"
              className="absolute inset-0 bg-[#0d2214]"
            >
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
                {/* Forest Basin, Wildflower Meadow, Forest River, Emerald Woodland Lake & Wetland Marsh */}
                {(() => {
                  const basinTl = worldToEvergreenPercent(-6635, -7435);
                  const basinBr = worldToEvergreenPercent(-6165, -6965);
                  const meadowTl = worldToEvergreenPercent(-6500, -7296);
                  const meadowBr = worldToEvergreenPercent(-6408, -7118);
                  const riverTl = worldToEvergreenPercent(-6354, -7425);
                  const riverBr = worldToEvergreenPercent(-6336, -6975);
                  const lakeTl = worldToEvergreenPercent(-6272, -7268);
                  const lakeBr = worldToEvergreenPercent(-6182, -7144);
                  const marshTl = worldToEvergreenPercent(-6272, -7074);
                  const marshBr = worldToEvergreenPercent(-6186, -6976);
                  return (
                    <>
                      <rect x={basinTl.x} y={basinTl.y} width={basinBr.x - basinTl.x} height={basinBr.y - basinTl.y} fill="#14532d" opacity="0.52" />
                      <rect x={meadowTl.x} y={meadowTl.y} width={meadowBr.x - meadowTl.x} height={meadowBr.y - meadowTl.y} fill="#4d7c0f" opacity="0.45" />
                      <rect x={riverTl.x} y={riverTl.y} width={riverBr.x - riverTl.x} height={riverBr.y - riverTl.y} fill="#0284c7" opacity="0.78" />
                      <rect x={lakeTl.x} y={lakeTl.y} width={lakeBr.x - lakeTl.x} height={lakeBr.y - lakeTl.y} rx="3" fill="#0d9488" opacity="0.82" />
                      <rect x={marshTl.x} y={marshTl.y} width={marshBr.x - marshTl.x} height={marshBr.y - marshTl.y} rx="2" fill="#115e59" opacity="0.65" />
                    </>
                  );
                })()}
                {/* 12 Evergreen Forest District Zoning Rectangles */}
                {EVERGREEN_12_DISTRICTS.map((dist) => {
                  const tl = worldToEvergreenPercent(dist.minX, dist.minZ);
                  const br = worldToEvergreenPercent(dist.maxX, dist.maxZ);
                  return (
                    <g key={dist.id}>
                      <rect
                        x={tl.x}
                        y={tl.y}
                        width={br.x - tl.x}
                        height={br.y - tl.y}
                        fill={dist.accentHex}
                        fillOpacity="0.14"
                        stroke={dist.accentHex}
                        strokeWidth="0.28"
                        strokeDasharray="1 0.8"
                      />
                      <text
                        x={(tl.x + br.x) * 0.5}
                        y={tl.y + 2.5}
                        textAnchor="middle"
                        fill={dist.accentHex}
                        stroke="#050b16"
                        strokeWidth="0.45"
                        paintOrder="stroke"
                        fontSize="1.5"
                        fontWeight="800"
                      >
                        {dist.number}. {dist.shortLabel}
                      </text>
                    </g>
                  );
                })}
                {/* North-South Forestry Roads */}
                {[-6510, -6400, -6290].map((rx) => {
                  const p1 = worldToEvergreenPercent(rx, -7430);
                  const p2 = worldToEvergreenPercent(rx, -6970);
                  return (
                    <line
                      key={`ef_map_v_${rx}`}
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke="#a8a29e"
                      strokeWidth={rx === -6400 ? 1.2 : 0.9}
                    />
                  );
                })}
                {/* East-West Forestry Roads & River Bridges */}
                {[-7320, -7200, -7090, -7005].map((rz) => {
                  const p1 = worldToEvergreenPercent(-6625, rz);
                  const p2 = worldToEvergreenPercent(-6175, rz);
                  return (
                    <line
                      key={`ef_map_h_${rz}`}
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke="#a8a29e"
                      strokeWidth={rz === -7200 ? 1.1 : 0.85}
                    />
                  );
                })}
              </svg>

              {/* 15 Clickable Enterable Evergreen Forest Facilities, Cabins & Research Labs */}
              {EVERGREEN_LANDMARK_BUILDINGS.map((b) => {
                const tl = worldToEvergreenPercent(b.minX, b.minZ);
                const br = worldToEvergreenPercent(b.maxX, b.maxZ);
                const cx = (b.minX + b.maxX) * 0.5;
                const cz = (b.minZ + b.maxZ) * 0.5;
                const isSel = selectedCityPlace?.id === b.id;
                const badgeBg = b.id.includes('fire') || b.id.includes('ranger')
                  ? 'bg-amber-600/90 border-amber-300'
                  : b.id.includes('research') || b.id.includes('education') || b.id.includes('botanical')
                    ? 'bg-sky-600/90 border-sky-300'
                    : b.id.includes('lake') || b.id.includes('emergency')
                      ? 'bg-teal-600/90 border-teal-300'
                      : b.id.includes('camp') || b.id.includes('lodge')
                        ? 'bg-yellow-700/90 border-yellow-300'
                        : 'bg-emerald-600/90 border-emerald-300';
                return (
                  <button
                    key={b.id}
                    type="button"
                    data-testid={`ef-map-bldg-${b.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      setSelectedCityPlace({
                        id: b.id,
                        name: b.name,
                        subtitle: 'Enterable Evergreen Forest Facility · 2F',
                        worldX: b.walkInDoor?.x ?? cx,
                        worldZ: b.walkInDoor?.z ?? cz,
                        description: `Walk-in timber & stone forest facility in Evergreen Forest (${Math.round(cx)}m, ${Math.round(cz)}m, 48 m elev).`,
                      });
                      setGpsDestination({ x: b.walkInDoor?.x ?? cx, y: 48.0, z: b.walkInDoor?.z ?? cz });
                    }}
                    style={{
                      left: `${tl.x}%`,
                      top: `${tl.y}%`,
                      width: `${Math.max(4.4, br.x - tl.x)}%`,
                      height: `${Math.max(3.6, br.y - tl.y)}%`,
                    }}
                    className={`absolute rounded-sm border text-[7.5px] font-display font-bold text-white flex items-center justify-center overflow-hidden cursor-pointer transition-transform ${badgeBg} ${
                      isSel ? 'ring-2 ring-white scale-110 z-30' : 'opacity-92 hover:opacity-100 hover:z-20'
                    }`}
                  >
                    <span className="truncate px-0.5 drop-shadow">
                      {b.name.replace(/Evergreen Forest |Evergreen /g, '')}
                    </span>
                  </button>
                );
              })}

              {/* 4 Evergreen Forest Route 601 Eco-Shuttle Stops */}
              {EVERGREEN_BUS_STOPS.map((stop) => {
                const sp = worldToEvergreenPercent(stop.pos.x, stop.pos.z);
                return (
                  <button
                    key={stop.id}
                    type="button"
                    data-testid={`ef-map-bus-${stop.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      setSelectedCityPlace({
                        id: stop.id,
                        name: stop.name,
                        subtitle: 'Route 601 Forest Eco-Shuttle Stop',
                        worldX: stop.pos.x,
                        worldZ: stop.pos.z,
                        description: 'Board Route 601 Evergreen Forest Eco-Shuttle Loop connecting Visitor Meadow, Ranger HQ, Campground & Woodland Lake.',
                      });
                      setGpsDestination({ x: stop.pos.x, y: 48.0, z: stop.pos.z });
                    }}
                    title={stop.name}
                    style={{ left: `${sp.x}%`, top: `${sp.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-emerald-400 border border-slate-950 text-[7px] font-bold text-slate-950 flex items-center justify-center shadow cursor-pointer z-25 hover:scale-125"
                  >
                    B
                  </button>
                );
              })}

              {/* Live Player Marker on Evergreen Forest Map */}
              {(() => {
                const pp = worldToEvergreenPercent(playerPos.x, playerPos.z);
                if (pp.x < 0 || pp.x > 100 || pp.y < 0 || pp.y > 100) return null;
                return (
                  <div
                    style={{ left: `${pp.x}%`, top: `${pp.y}%` }}
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-30"
                  >
                    <div
                      style={{ transform: `rotate(${playerHeadingDeg}deg)` }}
                      className="w-4 h-4 rounded-full bg-emerald-500 border-2 border-white flex items-center justify-center shadow-lg"
                    >
                      <span className="text-[8px] text-white font-bold leading-none">▲</span>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* Phase 17: Dedicated Frostpeak Mountains 12-District Alpine Summit, Glacier, Cable-Car & Village Map View */}
          {mapScope === 'frostpeak' && (
            <div
              data-testid="frostpeak-mountains-map-view"
              className="absolute inset-0 bg-[#0c1a2e]"
            >
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
                {/* Alpine Snowfield Plateau, Glacier Ice Field, Highland Meadow, Snowmelt River, Glacial Lake & Aerial Cable-Car */}
                {(() => {
                  const plateauTl = worldToFrostpeakPercent(-11635, -9135);
                  const plateauBr = worldToFrostpeakPercent(-11165, -8665);
                  const glacierTl = worldToFrostpeakPercent(-11285, -9125);
                  const glacierBr = worldToFrostpeakPercent(-11175, -8985);
                  const meadowTl = worldToFrostpeakPercent(-11280, -8782);
                  const meadowBr = worldToFrostpeakPercent(-11178, -8678);
                  const riverTl = worldToFrostpeakPercent(-11354, -9125);
                  const riverBr = worldToFrostpeakPercent(-11336, -8675);
                  const lakeTl = worldToFrostpeakPercent(-11272, -8968);
                  const lakeBr = worldToFrostpeakPercent(-11182, -8844);
                  const cableP1 = worldToFrostpeakPercent(-11459, -9076);
                  const cableP2 = worldToFrostpeakPercent(-11459, -8748);
                  return (
                    <>
                      <rect x={plateauTl.x} y={plateauTl.y} width={plateauBr.x - plateauTl.x} height={plateauBr.y - plateauTl.y} fill="#1e3a5f" opacity="0.58" />
                      <rect x={glacierTl.x} y={glacierTl.y} width={glacierBr.x - glacierTl.x} height={glacierBr.y - glacierTl.y} rx="2" fill="#7dd3fc" opacity="0.45" />
                      <rect x={meadowTl.x} y={meadowTl.y} width={meadowBr.x - meadowTl.x} height={meadowBr.y - meadowTl.y} rx="2" fill="#4d7c0f" opacity="0.42" />
                      <rect x={riverTl.x} y={riverTl.y} width={riverBr.x - riverTl.x} height={riverBr.y - riverTl.y} fill="#0284c7" opacity="0.82" />
                      <rect x={lakeTl.x} y={lakeTl.y} width={lakeBr.x - lakeTl.x} height={lakeBr.y - lakeTl.y} rx="3" fill="#0ea5e9" opacity="0.86" />
                      <line
                        x1={cableP1.x}
                        y1={cableP1.y}
                        x2={cableP2.x}
                        y2={cableP2.y}
                        stroke="#fb923c"
                        strokeWidth="0.9"
                        strokeDasharray="1.8 1.2"
                      />
                    </>
                  );
                })()}
                {/* 12 Frostpeak Mountains Alpine District Zoning Rectangles */}
                {FROSTPEAK_12_DISTRICTS.map((dist) => {
                  const tl = worldToFrostpeakPercent(dist.minX, dist.minZ);
                  const br = worldToFrostpeakPercent(dist.maxX, dist.maxZ);
                  return (
                    <g key={dist.id}>
                      <rect
                        x={tl.x}
                        y={tl.y}
                        width={br.x - tl.x}
                        height={br.y - tl.y}
                        fill={dist.accentHex}
                        fillOpacity="0.14"
                        stroke={dist.accentHex}
                        strokeWidth="0.28"
                        strokeDasharray="1 0.8"
                      />
                      <text
                        x={(tl.x + br.x) * 0.5}
                        y={tl.y + 2.5}
                        textAnchor="middle"
                        fill={dist.accentHex}
                        stroke="#050b16"
                        strokeWidth="0.45"
                        paintOrder="stroke"
                        fontSize="1.5"
                        fontWeight="800"
                      >
                        {dist.number}. {dist.shortLabel}
                      </text>
                    </g>
                  );
                })}
                {/* North-South Mountain Pass Roads */}
                {[-11510, -11400, -11290].map((rx) => {
                  const p1 = worldToFrostpeakPercent(rx, -9130);
                  const p2 = worldToFrostpeakPercent(rx, -8670);
                  return (
                    <line
                      key={`fp_map_v_${rx}`}
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke="#cbd5e1"
                      strokeWidth={rx === -11400 ? 1.2 : 0.9}
                    />
                  );
                })}
                {/* East-West Mountain Pass Roads & Stone Arch Bridges */}
                {[-9020, -8900, -8790, -8705].map((rz) => {
                  const p1 = worldToFrostpeakPercent(-11625, rz);
                  const p2 = worldToFrostpeakPercent(-11175, rz);
                  return (
                    <line
                      key={`fp_map_h_${rz}`}
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke="#cbd5e1"
                      strokeWidth={rz === -8900 ? 1.1 : 0.85}
                    />
                  );
                })}
              </svg>

              {/* 15 Clickable Enterable Frostpeak Mountains Alpine Facilities, Chalets & Observatory */}
              {FROSTPEAK_LANDMARK_BUILDINGS.map((b) => {
                const tl = worldToFrostpeakPercent(b.minX, b.minZ);
                const br = worldToFrostpeakPercent(b.maxX, b.maxZ);
                const cx = (b.minX + b.maxX) * 0.5;
                const cz = (b.minZ + b.maxZ) * 0.5;
                const isSel = selectedCityPlace?.id === b.id;
                const badgeBg = b.id.includes('observatory') || b.id.includes('glaciology') || b.id.includes('ice_core')
                  ? 'bg-sky-600/90 border-sky-200'
                  : b.id.includes('cablecar') || b.id.includes('rescue') || b.id.includes('clinic')
                    ? 'bg-orange-600/90 border-orange-200'
                    : b.id.includes('resort') || b.id.includes('tavern') || b.id.includes('village')
                      ? 'bg-amber-600/90 border-amber-200'
                      : b.id.includes('lake') || b.id.includes('refuge')
                        ? 'bg-cyan-600/90 border-cyan-200'
                        : 'bg-slate-600/90 border-slate-200';
                return (
                  <button
                    key={b.id}
                    type="button"
                    data-testid={`fp-map-bldg-${b.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      setSelectedCityPlace({
                        id: b.id,
                        name: b.name,
                        subtitle: 'Enterable Frostpeak Alpine Facility · 2F · 395m',
                        worldX: b.walkInDoor?.x ?? cx,
                        worldZ: b.walkInDoor?.z ?? cz,
                        description: `Walk-in snow-roofed stone & timber mountain landmark in Frostpeak Mountains (${Math.round(cx)}m, ${Math.round(cz)}m, 395 m elev).`,
                      });
                      setGpsDestination({ x: b.walkInDoor?.x ?? cx, y: 395.0, z: b.walkInDoor?.z ?? cz });
                    }}
                    style={{
                      left: `${tl.x}%`,
                      top: `${tl.y}%`,
                      width: `${Math.max(4.4, br.x - tl.x)}%`,
                      height: `${Math.max(3.6, br.y - tl.y)}%`,
                    }}
                    className={`absolute rounded-sm border text-[7.5px] font-display font-bold text-white flex items-center justify-center overflow-hidden cursor-pointer transition-transform ${badgeBg} ${
                      isSel ? 'ring-2 ring-white scale-110 z-30' : 'opacity-92 hover:opacity-100 hover:z-20'
                    }`}
                  >
                    <span className="truncate px-0.5 drop-shadow">
                      {b.name.replace(/Frostpeak Mountains |Frostpeak /g, '')}
                    </span>
                  </button>
                );
              })}

              {/* 4 Frostpeak Mountains Route 701 Alpine Mountain Shuttle Stops */}
              {FROSTPEAK_BUS_STOPS.map((stop) => {
                const sp = worldToFrostpeakPercent(stop.pos.x, stop.pos.z);
                return (
                  <button
                    key={stop.id}
                    type="button"
                    data-testid={`fp-map-bus-${stop.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      setSelectedCityPlace({
                        id: stop.id,
                        name: stop.name,
                        subtitle: 'Route 701 Alpine Mountain Shuttle Stop',
                        worldX: stop.pos.x,
                        worldZ: stop.pos.z,
                        description: 'Board Route 701 Frostpeak Alpine Mountain Shuttle Loop connecting Mountain Village, Rescue HQ, Lower Cable-Car & Alpine Resort.',
                      });
                      setGpsDestination({ x: stop.pos.x, y: 395.0, z: stop.pos.z });
                    }}
                    title={stop.name}
                    style={{ left: `${sp.x}%`, top: `${sp.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-sky-400 border border-slate-950 text-[7px] font-bold text-slate-950 flex items-center justify-center shadow cursor-pointer z-25 hover:scale-125"
                  >
                    B
                  </button>
                );
              })}

              {/* Live Player Marker on Frostpeak Mountains Map */}
              {(() => {
                const pp = worldToFrostpeakPercent(playerPos.x, playerPos.z);
                if (pp.x < 0 || pp.x > 100 || pp.y < 0 || pp.y > 100) return null;
                return (
                  <div
                    style={{ left: `${pp.x}%`, top: `${pp.y}%` }}
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-30"
                  >
                    <div
                      style={{ transform: `rotate(${playerHeadingDeg}deg)` }}
                      className="w-4 h-4 rounded-full bg-sky-400 border-2 border-white flex items-center justify-center shadow-lg"
                    >
                      <span className="text-[8px] text-slate-950 font-bold leading-none">▲</span>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* Phase 18: Dedicated Zenith Lake 12-District Reservoir, Marina, Hydro Dam & Scenic Ferry Map View */}
          {mapScope === 'zenith' && (
            <div
              data-testid="zenith-lake-map-view"
              className="absolute inset-0 bg-[#082032]"
            >
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
                {(() => {
                  const nCoveTl = worldToZenithPercent(-10630, -5580);
                  const nCoveBr = worldToZenithPercent(-10170, -5544);
                  const eCoveTl = worldToZenithPercent(-10202, -5415);
                  const eCoveBr = worldToZenithPercent(-10170, -5305);
                  const islandC = worldToZenithPercent(-10400, -5562);
                  const ferryP1 = worldToZenithPercent(-10430, -5483);
                  const ferryP2 = worldToZenithPercent(-10238, -5339);
                  return (
                    <>
                      <rect x={nCoveTl.x} y={nCoveTl.y} width={nCoveBr.x - nCoveTl.x} height={nCoveBr.y - nCoveTl.y} fill="#0284c7" opacity="0.88" />
                      <rect x={eCoveTl.x} y={eCoveTl.y} width={eCoveBr.x - eCoveTl.x} height={eCoveBr.y - eCoveTl.y} rx="2" fill="#0ea5e9" opacity="0.86" />
                      <ellipse cx={islandC.x} cy={islandC.y} rx="4.2" ry="1.8" fill="#22c55e" stroke="#bbf7d0" strokeWidth="0.3" />
                      <line x1={ferryP1.x} y1={ferryP1.y} x2={ferryP2.x} y2={ferryP2.y} stroke="#38bdf8" strokeWidth="0.7" strokeDasharray="1.8 1.2" />
                    </>
                  );
                })()}
                {ZENITH_12_DISTRICTS.map((dist) => {
                  const tl = worldToZenithPercent(dist.minX, dist.minZ);
                  const br = worldToZenithPercent(dist.maxX, dist.maxZ);
                  return (
                    <g key={dist.id}>
                      <rect x={tl.x} y={tl.y} width={br.x - tl.x} height={br.y - tl.y} fill={dist.accentHex} fillOpacity="0.14" stroke={dist.accentHex} strokeWidth="0.28" strokeDasharray="1 0.8" />
                      <text x={(tl.x + br.x) * 0.5} y={tl.y + 2.5} textAnchor="middle" fill={dist.accentHex} stroke="#050b16" strokeWidth="0.45" paintOrder="stroke" fontSize="1.5" fontWeight="800">
                        {dist.number}. {dist.shortLabel}
                      </text>
                    </g>
                  );
                })}
                {[-10510, -10400, -10290].map((rx) => {
                  const p1 = worldToZenithPercent(rx, -5544);
                  const p2 = worldToZenithPercent(rx, -5120);
                  return <line key={`zl_map_v_${rx}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#cbd5e1" strokeWidth={rx === -10400 ? 1.2 : 0.9} />;
                })}
                {[-5430, -5280].map((rz) => {
                  const p1 = worldToZenithPercent(-10630, rz);
                  const p2 = worldToZenithPercent(-10170, rz);
                  return <line key={`zl_map_h_${rz}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#cbd5e1" strokeWidth="1.0" />;
                })}
              </svg>
              {ZENITH_LANDMARK_BUILDINGS.map((b) => {
                const tl = worldToZenithPercent(b.minX, b.minZ);
                const br = worldToZenithPercent(b.maxX, b.maxZ);
                const isSel = selectedCityPlace?.id === b.id;
                const badgeBg = b.category === 'marina' || b.category === 'rowing'
                  ? 'bg-sky-600/90 border-sky-200'
                  : b.category === 'hydro' || b.category === 'pavilion' || b.category === 'research'
                    ? 'bg-teal-600/90 border-teal-200'
                    : b.category === 'resort' || b.category === 'market' || b.category === 'civic'
                      ? 'bg-amber-600/90 border-amber-200'
                      : 'bg-slate-600/90 border-slate-200';
                return (
                  <button
                    key={b.id}
                    type="button"
                    data-testid={`zl-map-bldg-${b.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      const dx = b.walkInDoor?.side === 'east' ? 4.5 : b.walkInDoor?.side === 'west' ? -4.5 : 0;
                      const dz = b.walkInDoor?.side === 'south' ? 4.5 : b.walkInDoor?.side === 'north' ? -4.5 : 0;
                      const tx = (b.walkInDoor?.x ?? b.x) + dx;
                      const tz = (b.walkInDoor?.z ?? b.z) + dz;
                      setSelectedCityPlace({
                        id: b.id,
                        name: b.name,
                        subtitle: `Enterable Zenith Lake Landmark · ${b.floors}F · 25m`,
                        worldX: tx,
                        worldZ: tz,
                        description: b.description,
                      });
                      setGpsDestination({ x: tx, y: 25.0, z: tz });
                    }}
                    style={{ left: `${tl.x}%`, top: `${tl.y}%`, width: `${Math.max(4.4, br.x - tl.x)}%`, height: `${Math.max(3.6, br.y - tl.y)}%` }}
                    className={`absolute rounded-sm border text-[7.5px] font-display font-bold text-white flex items-center justify-center overflow-hidden cursor-pointer transition-transform ${badgeBg} ${isSel ? 'ring-2 ring-white scale-110 z-30' : 'opacity-92 hover:opacity-100 hover:z-20'}`}
                  >
                    <span className="truncate px-0.5 drop-shadow">{b.name.replace(/Zenith Lake |Zenith /g, '')}</span>
                  </button>
                );
              })}
              {ZENITH_BUS_STOPS.map((stop) => {
                const sp = worldToZenithPercent(stop.pos.x, stop.pos.z);
                return (
                  <button
                    key={stop.id}
                    type="button"
                    data-testid={`zl-map-bus-${stop.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      setSelectedCityPlace({
                        id: stop.id,
                        name: stop.name,
                        subtitle: 'Route 801 Lakefront Shuttle Stop',
                        worldX: stop.pos.x,
                        worldZ: stop.pos.z,
                        description: 'Board Route 801 Zenith Lakefront Loop connecting Grand Marina Ferry, Rowing Bay, Rail Depot & Village Square.',
                      });
                      setGpsDestination({ x: stop.pos.x, y: 25.0, z: stop.pos.z });
                    }}
                    title={stop.name}
                    style={{ left: `${sp.x}%`, top: `${sp.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-teal-400 border border-slate-950 text-[7px] font-bold text-slate-950 flex items-center justify-center shadow cursor-pointer z-25 hover:scale-125"
                  >
                    B
                  </button>
                );
              })}
              {(() => {
                const pp = worldToZenithPercent(playerPos.x, playerPos.z);
                if (pp.x < 0 || pp.x > 100 || pp.y < 0 || pp.y > 100) return null;
                return (
                  <div style={{ left: `${pp.x}%`, top: `${pp.y}%` }} className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-30">
                    <div style={{ transform: `rotate(${playerHeadingDeg}deg)` }} className="w-4 h-4 rounded-full bg-teal-400 border-2 border-white flex items-center justify-center shadow-lg">
                      <span className="text-[8px] text-slate-950 font-bold leading-none">▲</span>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* Phase 19: Dedicated Riverview Town 12-District Riverfront, 4 Bridges & Historic Centre Map View */}
          {mapScope === 'riverview' && (
            <div
              data-testid="riverview-town-map-view"
              className="absolute inset-0 bg-[#0b231e]"
            >
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
                {(() => {
                  const rivTl = worldToRiverviewPercent(-17430, -7158);
                  const rivBr = worldToRiverviewPercent(-16970, -7114);
                  const sandC = worldToRiverviewPercent(-17255, -7136);
                  const footP1 = worldToRiverviewPercent(-17255, -7162);
                  const footP2 = worldToRiverviewPercent(-17255, -7110);
                  return (
                    <>
                      <rect x={rivTl.x} y={rivTl.y} width={rivBr.x - rivTl.x} height={rivBr.y - rivTl.y} fill="#0284c7" opacity="0.88" />
                      <ellipse cx={sandC.x} cy={sandC.y} rx="3.4" ry="1.5" fill="#84cc16" stroke="#dcfce7" strokeWidth="0.28" />
                      <line x1={footP1.x} y1={footP1.y} x2={footP2.x} y2={footP2.y} stroke="#fbbf24" strokeWidth="0.85" strokeDasharray="1.4 0.8" />
                    </>
                  );
                })()}
                {RIVERVIEW_12_DISTRICTS.map((dist) => {
                  const tl = worldToRiverviewPercent(dist.minX, dist.minZ);
                  const br = worldToRiverviewPercent(dist.maxX, dist.maxZ);
                  return (
                    <g key={dist.id}>
                      <rect x={tl.x} y={tl.y} width={br.x - tl.x} height={br.y - tl.y} fill={dist.accentHex} fillOpacity="0.14" stroke={dist.accentHex} strokeWidth="0.28" strokeDasharray="1 0.8" />
                      <text x={(tl.x + br.x) * 0.5} y={tl.y + 2.5} textAnchor="middle" fill={dist.accentHex} stroke="#050b16" strokeWidth="0.45" paintOrder="stroke" fontSize="1.5" fontWeight="800">
                        {dist.number}. {dist.shortLabel}
                      </text>
                    </g>
                  );
                })}
                {[-17310, -17200, -17090].map((rx) => {
                  const p1 = worldToRiverviewPercent(rx, -7280);
                  const p2 = worldToRiverviewPercent(rx, -6820);
                  return <line key={`rv_map_v_${rx}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#e2e8f0" strokeWidth={rx === -17200 ? 1.25 : 0.95} />;
                })}
                {[-7205, -7055, -6980].map((rz) => {
                  const p1 = worldToRiverviewPercent(-17430, rz);
                  const p2 = worldToRiverviewPercent(-16970, rz);
                  return <line key={`rv_map_h_${rz}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#cbd5e1" strokeWidth={rz === -7055 ? 1.15 : 0.9} />;
                })}
              </svg>
              {RIVERVIEW_LANDMARK_BUILDINGS.map((b) => {
                const tl = worldToRiverviewPercent(b.minX, b.minZ);
                const br = worldToRiverviewPercent(b.maxX, b.maxZ);
                const isSel = selectedCityPlace?.id === b.id;
                const badgeBg = b.category === 'civic' || b.category === 'healthcare'
                  ? 'bg-orange-600/90 border-orange-200'
                  : b.category === 'education' || b.category === 'tourism'
                    ? 'bg-violet-600/90 border-violet-200'
                    : b.category === 'commercial' || b.category === 'dining'
                      ? 'bg-amber-600/90 border-amber-200'
                      : 'bg-emerald-600/90 border-emerald-200';
                return (
                  <button
                    key={b.id}
                    type="button"
                    data-testid={`rv-map-bldg-${b.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      const dx = b.walkInDoor?.side === 'east' ? 4.5 : b.walkInDoor?.side === 'west' ? -4.5 : 0;
                      const dz = b.walkInDoor?.side === 'south' ? 4.5 : b.walkInDoor?.side === 'north' ? -4.5 : 0;
                      const tx = (b.walkInDoor?.x ?? b.x) + dx;
                      const tz = (b.walkInDoor?.z ?? b.z) + dz;
                      setSelectedCityPlace({
                        id: b.id,
                        name: b.name,
                        subtitle: `Enterable Riverview Landmark · ${b.floors}F · 12m`,
                        worldX: tx,
                        worldZ: tz,
                        description: b.description,
                      });
                      setGpsDestination({ x: tx, y: 12.0, z: tz });
                    }}
                    style={{ left: `${tl.x}%`, top: `${tl.y}%`, width: `${Math.max(4.4, br.x - tl.x)}%`, height: `${Math.max(3.6, br.y - tl.y)}%` }}
                    className={`absolute rounded-sm border text-[7.5px] font-display font-bold text-white flex items-center justify-center overflow-hidden cursor-pointer transition-transform ${badgeBg} ${isSel ? 'ring-2 ring-white scale-110 z-30' : 'opacity-92 hover:opacity-100 hover:z-20'}`}
                  >
                    <span className="truncate px-0.5 drop-shadow">{b.name.replace(/Riverview Town |Riverview /g, '')}</span>
                  </button>
                );
              })}
              {RIVERVIEW_BUS_STOPS.map((stop) => {
                const sp = worldToRiverviewPercent(stop.pos.x, stop.pos.z);
                return (
                  <button
                    key={stop.id}
                    type="button"
                    data-testid={`rv-map-bus-${stop.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      setSelectedCityPlace({
                        id: stop.id,
                        name: stop.name,
                        subtitle: 'Route 901 Riverview Town Loop Stop',
                        worldX: stop.pos.x,
                        worldZ: stop.pos.z,
                        description: 'Board Route 901 Riverview Shuttle connecting Town Square, North Bank Bridge, College Campus & Hospital.',
                      });
                      setGpsDestination({ x: stop.pos.x, y: 12.0, z: stop.pos.z });
                    }}
                    title={stop.name}
                    style={{ left: `${sp.x}%`, top: `${sp.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-emerald-400 border border-slate-950 text-[7px] font-bold text-slate-950 flex items-center justify-center shadow cursor-pointer z-25 hover:scale-125"
                  >
                    B
                  </button>
                );
              })}
              {(() => {
                const pp = worldToRiverviewPercent(playerPos.x, playerPos.z);
                if (pp.x < 0 || pp.x > 100 || pp.y < 0 || pp.y > 100) return null;
                return (
                  <div style={{ left: `${pp.x}%`, top: `${pp.y}%` }} className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-30">
                    <div style={{ transform: `rotate(${playerHeadingDeg}deg)` }} className="w-4 h-4 rounded-full bg-emerald-400 border-2 border-white flex items-center justify-center shadow-lg">
                      <span className="text-[8px] text-slate-950 font-bold leading-none">▲</span>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* Phase 20: Dedicated UrbanVerse International Airport Dual Runways, Terminals & Hangars Map View */}
          {mapScope === 'airport' && (
            <div
              data-testid="airport-map-view"
              className="absolute inset-0 bg-[#101827]"
            >
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
                {(() => {
                  const rwyNTl = worldToAirportPercent(-17820, -2658);
                  const rwyNBr = worldToAirportPercent(-16980, -2614);
                  const twyTl = worldToAirportPercent(-17800, -2576);
                  const twyBr = worldToAirportPercent(-17000, -2556);
                  const rwySTl = worldToAirportPercent(-17710, -2160);
                  const rwySBr = worldToAirportPercent(-17090, -2124);
                  return (
                    <>
                      <rect x={rwyNTl.x} y={rwyNTl.y} width={rwyNBr.x - rwyNTl.x} height={rwyNBr.y - rwyNTl.y} fill="#1e293b" stroke="#f8fafc" strokeWidth="0.45" />
                      <line x1={rwyNTl.x + 2} y1={(rwyNTl.y + rwyNBr.y) * 0.5} x2={rwyNBr.x - 2} y2={(rwyNTl.y + rwyNBr.y) * 0.5} stroke="#f8fafc" strokeWidth="0.35" strokeDasharray="2 1.5" />
                      <text x={rwyNTl.x + 4} y={(rwyNTl.y + rwyNBr.y) * 0.5 + 0.8} fill="#f8fafc" fontSize="1.6" fontWeight="800">09L</text>
                      <text x={rwyNBr.x - 7} y={(rwyNTl.y + rwyNBr.y) * 0.5 + 0.8} fill="#f8fafc" fontSize="1.6" fontWeight="800">27R</text>
                      <rect x={twyTl.x} y={twyTl.y} width={twyBr.x - twyTl.x} height={twyBr.y - twyTl.y} fill="#334155" stroke="#facc15" strokeWidth="0.3" />
                      <rect x={rwySTl.x} y={rwySTl.y} width={rwySBr.x - rwySTl.x} height={rwySBr.y - rwySTl.y} fill="#1e293b" stroke="#f8fafc" strokeWidth="0.45" />
                      <line x1={rwySTl.x + 2} y1={(rwySTl.y + rwySBr.y) * 0.5} x2={rwySBr.x - 2} y2={(rwySTl.y + rwySBr.y) * 0.5} stroke="#f8fafc" strokeWidth="0.3" strokeDasharray="2 1.5" />
                      <text x={rwySTl.x + 3} y={(rwySTl.y + rwySBr.y) * 0.5 + 0.8} fill="#f8fafc" fontSize="1.5" fontWeight="800">09R</text>
                      <text x={rwySBr.x - 6} y={(rwySTl.y + rwySBr.y) * 0.5 + 0.8} fill="#f8fafc" fontSize="1.5" fontWeight="800">27L</text>
                    </>
                  );
                })()}
                {AIRPORT_12_DISTRICTS.map((dist) => {
                  const tl = worldToAirportPercent(dist.minX, dist.minZ);
                  const br = worldToAirportPercent(dist.maxX, dist.maxZ);
                  return (
                    <g key={dist.id}>
                      <rect x={tl.x} y={tl.y} width={br.x - tl.x} height={br.y - tl.y} fill={dist.accentHex} fillOpacity="0.12" stroke={dist.accentHex} strokeWidth="0.25" strokeDasharray="1 0.8" />
                      <text x={(tl.x + br.x) * 0.5} y={tl.y + 2.4} textAnchor="middle" fill={dist.accentHex} stroke="#050b16" strokeWidth="0.4" paintOrder="stroke" fontSize="1.4" fontWeight="800">
                        {dist.number}. {dist.shortLabel}
                      </text>
                    </g>
                  );
                })}
                {[-17620, -17400, -17180].map((rx) => {
                  const p1 = worldToAirportPercent(rx, -2420);
                  const p2 = worldToAirportPercent(rx, -2180);
                  return <line key={`ap_map_v_${rx}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#94a3b8" strokeWidth="0.85" />;
                })}
                {[-2332, -2220].map((rz) => {
                  const p1 = worldToAirportPercent(-17820, rz);
                  const p2 = worldToAirportPercent(-16980, rz);
                  return <line key={`ap_map_h_${rz}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#cbd5e1" strokeWidth={rz === -2332 ? 1.15 : 0.85} />;
                })}
              </svg>
              {AIRPORT_LANDMARK_BUILDINGS.map((b) => {
                const tl = worldToAirportPercent(b.minX, b.minZ);
                const br = worldToAirportPercent(b.maxX, b.maxZ);
                const isSel = selectedCityPlace?.id === b.id;
                const badgeBg = b.category === 'terminal'
                  ? 'bg-sky-600/90 border-sky-200'
                  : b.category === 'atc' || b.category === 'emergency'
                    ? 'bg-orange-600/90 border-orange-200'
                    : b.category === 'cargo' || b.category === 'hangar' || b.category === 'fuel'
                      ? 'bg-amber-600/90 border-amber-200'
                      : 'bg-slate-600/90 border-slate-200';
                return (
                  <button
                    key={b.id}
                    type="button"
                    data-testid={`ap-map-bldg-${b.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      const dx = b.walkInDoor?.side === 'east' ? 5.0 : b.walkInDoor?.side === 'west' ? -5.0 : 0;
                      const dz = b.walkInDoor?.side === 'south' ? 5.0 : b.walkInDoor?.side === 'north' ? -5.0 : 0;
                      const tx = (b.walkInDoor?.x ?? b.x) + dx;
                      const tz = (b.walkInDoor?.z ?? b.z) + dz;
                      setSelectedCityPlace({
                        id: b.id,
                        name: b.name,
                        subtitle: `Enterable Airport Facility · ${b.floors}F · 12m`,
                        worldX: tx,
                        worldZ: tz,
                        description: b.description,
                      });
                      setGpsDestination({ x: tx, y: 12.0, z: tz });
                    }}
                    style={{ left: `${tl.x}%`, top: `${tl.y}%`, width: `${Math.max(4.6, br.x - tl.x)}%`, height: `${Math.max(3.6, br.y - tl.y)}%` }}
                    className={`absolute rounded-sm border text-[7.5px] font-display font-bold text-white flex items-center justify-center overflow-hidden cursor-pointer transition-transform ${badgeBg} ${isSel ? 'ring-2 ring-white scale-110 z-30' : 'opacity-92 hover:opacity-100 hover:z-20'}`}
                  >
                    <span className="truncate px-0.5 drop-shadow">{b.name.replace(/UrbanVerse International |UrbanVerse Airport |Airport /g, '')}</span>
                  </button>
                );
              })}
              {AIRPORT_BUS_STOPS.map((stop) => {
                const sp = worldToAirportPercent(stop.pos.x, stop.pos.z);
                return (
                  <button
                    key={stop.id}
                    type="button"
                    data-testid={`ap-map-bus-${stop.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      setSelectedCityPlace({
                        id: stop.id,
                        name: stop.name,
                        subtitle: 'Route 1001 Airport Terminal Shuttle Stop',
                        worldX: stop.pos.x,
                        worldZ: stop.pos.z,
                        description: 'Board Route 1001 Airport Loop connecting International & Domestic Curbs, Transit Plaza & West Parking.',
                      });
                      setGpsDestination({ x: stop.pos.x, y: 12.0, z: stop.pos.z });
                    }}
                    title={stop.name}
                    style={{ left: `${sp.x}%`, top: `${sp.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-amber-400 border border-slate-950 text-[7px] font-bold text-slate-950 flex items-center justify-center shadow cursor-pointer z-25 hover:scale-125"
                  >
                    B
                  </button>
                );
              })}
              {(() => {
                const pp = worldToAirportPercent(playerPos.x, playerPos.z);
                if (pp.x < 0 || pp.x > 100 || pp.y < 0 || pp.y > 100) return null;
                return (
                  <div style={{ left: `${pp.x}%`, top: `${pp.y}%` }} className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-30">
                    <div style={{ transform: `rotate(${playerHeadingDeg}deg)` }} className="w-4 h-4 rounded-full bg-amber-400 border-2 border-white flex items-center justify-center shadow-lg">
                      <span className="text-[8px] text-slate-950 font-bold leading-none">▲</span>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* Phase 21: Dedicated Westridge Cliffs 12-District Coastal Cliff Rim, Pacific Skywalk, Basalt Sea Arch & Lighthouse Map View */}
          {mapScope === 'westridge' && (
            <div
              data-testid="westridge-cliffs-map-view"
              className="absolute inset-0 bg-[#1a1612]"
            >
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
                {(() => {
                  const oceanTl = worldToWestridgePercent(-21650, -1050);
                  const oceanBr = worldToWestridgePercent(-21534, -550);
                  const coveTl = worldToWestridgePercent(-21592, -895);
                  const coveBr = worldToWestridgePercent(-21534, -775);
                  const skywalkC = worldToWestridgePercent(-21545, -905);
                  const archC = worldToWestridgePercent(-21562, -790);
                  return (
                    <>
                      <rect x={oceanTl.x} y={oceanTl.y} width={oceanBr.x - oceanTl.x} height={oceanBr.y - oceanTl.y} fill="#0284c7" opacity="0.88" />
                      <rect x={coveTl.x} y={coveTl.y} width={coveBr.x - coveTl.x} height={coveBr.y - coveTl.y} fill="#fde68a" opacity="0.82" rx="1.5" />
                      <circle cx={skywalkC.x} cy={skywalkC.y} r="2.6" fill="none" stroke="#38bdf8" strokeWidth="0.6" />
                      <circle cx={archC.x} cy={archC.y} r="2.4" fill="#78716c" stroke="#fef08a" strokeWidth="0.45" />
                    </>
                  );
                })()}
                {WESTRIDGE_12_DISTRICTS.map((dist) => {
                  const tl = worldToWestridgePercent(dist.minX, dist.minZ);
                  const br = worldToWestridgePercent(dist.maxX, dist.maxZ);
                  return (
                    <g key={dist.id}>
                      <rect x={tl.x} y={tl.y} width={br.x - tl.x} height={br.y - tl.y} fill={dist.accentHex} fillOpacity="0.14" stroke={dist.accentHex} strokeWidth="0.28" strokeDasharray="1 0.8" />
                      <text x={(tl.x + br.x) * 0.5} y={tl.y + 2.5} textAnchor="middle" fill={dist.accentHex} stroke="#050b16" strokeWidth="0.45" paintOrder="stroke" fontSize="1.5" fontWeight="800">
                        {dist.number}. {dist.shortLabel}
                      </text>
                    </g>
                  );
                })}
                {[-21495, -21400, -21290].map((rx) => {
                  const p1 = worldToWestridgePercent(rx, -1025);
                  const p2 = worldToWestridgePercent(rx, -575);
                  return <line key={`wc_map_v_${rx}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#cbd5e1" strokeWidth={rx === -21400 ? 1.2 : 0.9} />;
                })}
                {[-920, -800, -680].map((rz) => {
                  const p1 = worldToWestridgePercent(-21530, rz);
                  const p2 = worldToWestridgePercent(-21175, rz);
                  return <line key={`wc_map_h_${rz}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#cbd5e1" strokeWidth={rz === -800 ? 1.15 : 0.85} />;
                })}
              </svg>
              {WESTRIDGE_LANDMARK_BUILDINGS.map((b) => {
                const tl = worldToWestridgePercent(b.minX, b.minZ);
                const br = worldToWestridgePercent(b.maxX, b.maxZ);
                const cx = (b.minX + b.maxX) * 0.5;
                const cz = (b.minZ + b.maxZ) * 0.5;
                const isSel = selectedCityPlace?.id === b.id;
                const badgeBg = b.id.includes('lighthouse') || b.id.includes('rescue')
                  ? 'bg-rose-600/90 border-rose-200'
                  : b.id.includes('observatory') || b.id.includes('geology') || b.id.includes('skywalk')
                    ? 'bg-sky-600/90 border-sky-200'
                    : b.id.includes('bistro') || b.id.includes('lodge') || b.id.includes('inn')
                      ? 'bg-amber-600/90 border-amber-200'
                      : 'bg-slate-600/90 border-slate-200';
                return (
                  <button
                    key={b.id}
                    type="button"
                    data-testid={`wc-map-bldg-${b.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      const tx = b.walkInDoor?.x ?? cx;
                      const tz = b.walkInDoor?.z ?? cz;
                      setSelectedCityPlace({
                        id: b.id,
                        name: b.name,
                        subtitle: 'Enterable Westridge Cliffs Landmark · 46m',
                        worldX: tx,
                        worldZ: tz,
                        description: `Walk-in coastal cliff landmark in Westridge Cliffs (${Math.round(tx)}m, ${Math.round(tz)}m, 46 m elev).`,
                      });
                      setGpsDestination({ x: tx, y: 46.0, z: tz });
                    }}
                    style={{ left: `${tl.x}%`, top: `${tl.y}%`, width: `${Math.max(4.4, br.x - tl.x)}%`, height: `${Math.max(3.6, br.y - tl.y)}%` }}
                    className={`absolute rounded-sm border text-[7.5px] font-display font-bold text-white flex items-center justify-center overflow-hidden cursor-pointer transition-transform ${badgeBg} ${isSel ? 'ring-2 ring-white scale-110 z-30' : 'opacity-92 hover:opacity-100 hover:z-20'}`}
                  >
                    <span className="truncate px-0.5 drop-shadow">{b.name.replace(/Westridge Cliffs |Westridge /g, '')}</span>
                  </button>
                );
              })}
              {WESTRIDGE_BUS_STOPS.map((stop) => {
                const sp = worldToWestridgePercent(stop.pos.x, stop.pos.z);
                return (
                  <button
                    key={stop.id}
                    type="button"
                    data-testid={`wc-map-bus-${stop.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      setSelectedCityPlace({
                        id: stop.id,
                        name: stop.name,
                        subtitle: 'Route 1101 Westridge Coastal Rim Shuttle Stop',
                        worldX: stop.pos.x,
                        worldZ: stop.pos.z,
                        description: 'Board Route 1101 Westridge Cliffs Shuttle connecting Lighthouse Point, Pacific Skywalk, Visitor Lodge & Cliffside Villas.',
                      });
                      setGpsDestination({ x: stop.pos.x, y: 46.0, z: stop.pos.z });
                    }}
                    title={stop.name}
                    style={{ left: `${sp.x}%`, top: `${sp.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-orange-400 border border-slate-950 text-[7px] font-bold text-slate-950 flex items-center justify-center shadow cursor-pointer z-25 hover:scale-125"
                  >
                    B
                  </button>
                );
              })}
              {(() => {
                const pp = worldToWestridgePercent(playerPos.x, playerPos.z);
                if (pp.x < 0 || pp.x > 100 || pp.y < 0 || pp.y > 100) return null;
                return (
                  <div style={{ left: `${pp.x}%`, top: `${pp.y}%` }} className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-30">
                    <div style={{ transform: `rotate(${playerHeadingDeg}deg)` }} className="w-4 h-4 rounded-full bg-orange-400 border-2 border-white flex items-center justify-center shadow-lg">
                      <span className="text-[8px] text-slate-950 font-bold leading-none">▲</span>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* Phase 22: Dedicated Oceanview Bay 12-District Harbour, Pelican Isle, Marina Piers & Boardwalk Map View */}
          {mapScope === 'oceanview' && (
            <div
              data-testid="oceanview-bay-map-view"
              className="absolute inset-0 bg-[#072030]"
            >
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
                {(() => {
                  const bayTl = worldToOceanviewPercent(-19450, 4950);
                  const bayBr = worldToOceanviewPercent(-19312, 5450);
                  const isleC = worldToOceanviewPercent(-19392, 5195);
                  return (
                    <>
                      <rect x={bayTl.x} y={bayTl.y} width={bayBr.x - bayTl.x} height={bayBr.y - bayTl.y} fill="#0284c7" opacity="0.88" />
                      <ellipse cx={isleC.x} cy={isleC.y} rx="3.2" ry="3.8" fill="#22c55e" stroke="#fef08a" strokeWidth="0.35" />
                    </>
                  );
                })()}
                {[5025, 5068, 5112, 5350].map((pz) => {
                  const p1 = worldToOceanviewPercent(-19306, pz);
                  const p2 = worldToOceanviewPercent(-19352, pz);
                  return <line key={`ob_map_pier_${pz}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#d97706" strokeWidth="0.9" />;
                })}
                {OCEANVIEW_12_DISTRICTS.map((dist) => {
                  const tl = worldToOceanviewPercent(dist.minX, dist.minZ);
                  const br = worldToOceanviewPercent(dist.maxX, dist.maxZ);
                  return (
                    <g key={dist.id}>
                      <rect x={tl.x} y={tl.y} width={br.x - tl.x} height={br.y - tl.y} fill={dist.accentHex} fillOpacity="0.14" stroke={dist.accentHex} strokeWidth="0.28" strokeDasharray="1 0.8" />
                      <text x={(tl.x + br.x) * 0.5} y={tl.y + 2.5} textAnchor="middle" fill={dist.accentHex} stroke="#050b16" strokeWidth="0.45" paintOrder="stroke" fontSize="1.5" fontWeight="800">
                        {dist.number}. {dist.shortLabel}
                      </text>
                    </g>
                  );
                })}
                {[-19296, -19280, -19185, -19080].map((rx) => {
                  const p1 = worldToOceanviewPercent(rx, 4975);
                  const p2 = worldToOceanviewPercent(rx, 5425);
                  return <line key={`ob_map_v_${rx}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={rx === -19296 ? '#d97706' : '#cbd5e1'} strokeWidth={rx === -19280 ? 1.2 : 0.9} />;
                })}
                {[5080, 5200, 5320].map((rz) => {
                  const p1 = worldToOceanviewPercent(-19296, rz);
                  const p2 = worldToOceanviewPercent(-18975, rz);
                  return <line key={`ob_map_h_${rz}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#cbd5e1" strokeWidth={rz === 5200 ? 1.15 : 0.85} />;
                })}
              </svg>
              {OCEANVIEW_LANDMARK_BUILDINGS.map((b) => {
                const tl = worldToOceanviewPercent(b.minX, b.minZ);
                const br = worldToOceanviewPercent(b.maxX, b.maxZ);
                const cx = (b.minX + b.maxX) * 0.5;
                const cz = (b.minZ + b.maxZ) * 0.5;
                const isSel = selectedCityPlace?.id === b.id;
                const badgeBg = b.id.includes('yacht') || b.id.includes('harbor') || b.id.includes('aquarium')
                  ? 'bg-cyan-600/90 border-cyan-200'
                  : b.id.includes('hotel') || b.id.includes('seafood') || b.id.includes('bistro')
                    ? 'bg-amber-600/90 border-amber-200'
                    : b.id.includes('clinic') || b.id.includes('guard')
                      ? 'bg-rose-600/90 border-rose-200'
                      : 'bg-slate-600/90 border-slate-200';
                return (
                  <button
                    key={b.id}
                    type="button"
                    data-testid={`ob-map-bldg-${b.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      const tx = b.walkInDoor?.x ?? cx;
                      const tz = b.walkInDoor?.z ?? cz;
                      setSelectedCityPlace({
                        id: b.id,
                        name: b.name,
                        subtitle: 'Enterable Oceanview Bay Landmark · 4m',
                        worldX: tx,
                        worldZ: tz,
                        description: `Walk-in coastal bayfront landmark in Oceanview Bay (${Math.round(tx)}m, ${Math.round(tz)}m, 4 m elev).`,
                      });
                      setGpsDestination({ x: tx, y: 4.0, z: tz });
                    }}
                    style={{ left: `${tl.x}%`, top: `${tl.y}%`, width: `${Math.max(4.4, br.x - tl.x)}%`, height: `${Math.max(3.6, br.y - tl.y)}%` }}
                    className={`absolute rounded-sm border text-[7.5px] font-display font-bold text-white flex items-center justify-center overflow-hidden cursor-pointer transition-transform ${badgeBg} ${isSel ? 'ring-2 ring-white scale-110 z-30' : 'opacity-92 hover:opacity-100 hover:z-20'}`}
                  >
                    <span className="truncate px-0.5 drop-shadow">{b.name.replace(/Oceanview Bay |Oceanview /g, '')}</span>
                  </button>
                );
              })}
              {OCEANVIEW_BUS_STOPS.map((stop) => {
                const sp = worldToOceanviewPercent(stop.pos.x, stop.pos.z);
                return (
                  <button
                    key={stop.id}
                    type="button"
                    data-testid={`ob-map-bus-${stop.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      setSelectedCityPlace({
                        id: stop.id,
                        name: stop.name,
                        subtitle: 'Route 1201 Oceanview Bayfront Shuttle Stop',
                        worldX: stop.pos.x,
                        worldZ: stop.pos.z,
                        description: 'Board Route 1201 Oceanview Bay Shuttle connecting Marina Yacht Club, Bayfront Plaza, Aquarium & South Dining Pier.',
                      });
                      setGpsDestination({ x: stop.pos.x, y: 4.0, z: stop.pos.z });
                    }}
                    title={stop.name}
                    style={{ left: `${sp.x}%`, top: `${sp.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-cyan-400 border border-slate-950 text-[7px] font-bold text-slate-950 flex items-center justify-center shadow cursor-pointer z-25 hover:scale-125"
                  >
                    B
                  </button>
                );
              })}
              {(() => {
                const pp = worldToOceanviewPercent(playerPos.x, playerPos.z);
                if (pp.x < 0 || pp.x > 100 || pp.y < 0 || pp.y > 100) return null;
                return (
                  <div style={{ left: `${pp.x}%`, top: `${pp.y}%` }} className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-30">
                    <div style={{ transform: `rotate(${playerHeadingDeg}deg)` }} className="w-4 h-4 rounded-full bg-cyan-400 border-2 border-white flex items-center justify-center shadow-lg">
                      <span className="text-[8px] text-slate-950 font-bold leading-none">▲</span>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* Phase 23: Dedicated Silver Sands Beach 12-District White-Sand Shoreline, 140m Ocean Pier & Resort Strip Map View */}
          {mapScope === 'silver_sands' && (
            <div
              data-testid="silver-sands-map-view"
              className="absolute inset-0 bg-[#0a2232]"
            >
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
                {(() => {
                  const sandTl = worldToSilverSandsPercent(-10450, 9590);
                  const sandBr = worldToSilverSandsPercent(-9950, 9672);
                  const surfTl = worldToSilverSandsPercent(-10450, 9672);
                  const surfBr = worldToSilverSandsPercent(-9950, 9850);
                  const pier1 = worldToSilverSandsPercent(-10200, 9675);
                  const pier2 = worldToSilverSandsPercent(-10200, 9820);
                  return (
                    <>
                      <rect x={sandTl.x} y={sandTl.y} width={sandBr.x - sandTl.x} height={sandBr.y - sandTl.y} fill="#fef3c7" opacity="0.86" />
                      <rect x={surfTl.x} y={surfTl.y} width={surfBr.x - surfTl.x} height={surfBr.y - surfTl.y} fill="#06b6d4" opacity="0.88" />
                      <line x1={pier1.x} y1={pier1.y} x2={pier2.x} y2={pier2.y} stroke="#d97706" strokeWidth="1.6" />
                      <circle cx={pier2.x} cy={pier2.y} r="2.2" fill="#f59e0b" stroke="#ffffff" strokeWidth="0.35" />
                    </>
                  );
                })()}
                {SILVER_SANDS_12_DISTRICTS.map((dist) => {
                  const tl = worldToSilverSandsPercent(dist.minX, dist.minZ);
                  const br = worldToSilverSandsPercent(dist.maxX, dist.maxZ);
                  return (
                    <g key={dist.id}>
                      <rect x={tl.x} y={tl.y} width={br.x - tl.x} height={br.y - tl.y} fill={dist.accentHex} fillOpacity="0.14" stroke={dist.accentHex} strokeWidth="0.28" strokeDasharray="1 0.8" />
                      <text x={(tl.x + br.x) * 0.5} y={tl.y + 2.5} textAnchor="middle" fill={dist.accentHex} stroke="#050b16" strokeWidth="0.45" paintOrder="stroke" fontSize="1.5" fontWeight="800">
                        {dist.number}. {dist.shortLabel}
                      </text>
                    </g>
                  );
                })}
                {[9460, 9525, 9568, 9584].map((rz) => {
                  const p1 = worldToSilverSandsPercent(-10425, rz);
                  const p2 = worldToSilverSandsPercent(-9975, rz);
                  return <line key={`ss_map_h_${rz}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={rz === 9584 ? '#d97706' : '#cbd5e1'} strokeWidth={rz === 9568 ? 1.2 : 0.9} />;
                })}
                {[-10320, -10200, -10080].map((rx) => {
                  const p1 = worldToSilverSandsPercent(rx, 9375);
                  const p2 = worldToSilverSandsPercent(rx, 9584);
                  return <line key={`ss_map_v_${rx}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#cbd5e1" strokeWidth={rx === -10200 ? 1.15 : 0.85} />;
                })}
              </svg>
              {SILVER_SANDS_LANDMARK_BUILDINGS.map((b) => {
                const tl = worldToSilverSandsPercent(b.minX, b.minZ);
                const br = worldToSilverSandsPercent(b.maxX, b.maxZ);
                const cx = (b.minX + b.maxX) * 0.5;
                const cz = (b.minZ + b.maxZ) * 0.5;
                const isSel = selectedCityPlace?.id === b.id;
                const badgeBg = b.id.includes('resort') || b.id.includes('hotel') || b.id.includes('villa')
                  ? 'bg-sky-600/90 border-sky-200'
                  : b.id.includes('lifeguard') || b.id.includes('clinic')
                    ? 'bg-rose-600/90 border-rose-200'
                    : b.id.includes('grill') || b.id.includes('club') || b.id.includes('surf')
                      ? 'bg-amber-600/90 border-amber-200'
                      : 'bg-slate-600/90 border-slate-200';
                return (
                  <button
                    key={b.id}
                    type="button"
                    data-testid={`ss-map-bldg-${b.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      const tx = b.walkInDoor?.x ?? cx;
                      const tz = b.walkInDoor?.z ?? cz;
                      setSelectedCityPlace({
                        id: b.id,
                        name: b.name,
                        subtitle: 'Enterable Silver Sands Landmark · 2.5m',
                        worldX: tx,
                        worldZ: tz,
                        description: `Walk-in beachfront resort landmark in Silver Sands Beach (${Math.round(tx)}m, ${Math.round(tz)}m, 2.5 m elev).`,
                      });
                      setGpsDestination({ x: tx, y: 2.5, z: tz });
                    }}
                    style={{ left: `${tl.x}%`, top: `${tl.y}%`, width: `${Math.max(4.4, br.x - tl.x)}%`, height: `${Math.max(3.6, br.y - tl.y)}%` }}
                    className={`absolute rounded-sm border text-[7.5px] font-display font-bold text-white flex items-center justify-center overflow-hidden cursor-pointer transition-transform ${badgeBg} ${isSel ? 'ring-2 ring-white scale-110 z-30' : 'opacity-92 hover:opacity-100 hover:z-20'}`}
                  >
                    <span className="truncate px-0.5 drop-shadow">{b.name.replace(/Silver Sands Beach |Silver Sands /g, '')}</span>
                  </button>
                );
              })}
              {SILVER_SANDS_BUS_STOPS.map((stop) => {
                const sp = worldToSilverSandsPercent(stop.pos.x, stop.pos.z);
                return (
                  <button
                    key={stop.id}
                    type="button"
                    data-testid={`ss-map-bus-${stop.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      setSelectedCityPlace({
                        id: stop.id,
                        name: stop.name,
                        subtitle: 'Route 1301 Silver Sands Beach Shuttle Stop',
                        worldX: stop.pos.x,
                        worldZ: stop.pos.z,
                        description: 'Board Route 1301 Silver Sands Shuttle connecting Ocean Pier Plaza, Grand Resort Strip, Lifeguard HQ & Dune Park.',
                      });
                      setGpsDestination({ x: stop.pos.x, y: 2.5, z: stop.pos.z });
                    }}
                    title={stop.name}
                    style={{ left: `${sp.x}%`, top: `${sp.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-sky-400 border border-slate-950 text-[7px] font-bold text-slate-950 flex items-center justify-center shadow cursor-pointer z-25 hover:scale-125"
                  >
                    B
                  </button>
                );
              })}
              {(() => {
                const pp = worldToSilverSandsPercent(playerPos.x, playerPos.z);
                if (pp.x < 0 || pp.x > 100 || pp.y < 0 || pp.y > 100) return null;
                return (
                  <div style={{ left: `${pp.x}%`, top: `${pp.y}%` }} className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-30">
                    <div style={{ transform: `rotate(${playerHeadingDeg}deg)` }} className="w-4 h-4 rounded-full bg-sky-400 border-2 border-white flex items-center justify-center shadow-lg">
                      <span className="text-[8px] text-slate-950 font-bold leading-none">▲</span>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* Phase 24: Dedicated Dreamland Entertainment 12-District Park, Observation Wheel, Coaster, Water Park & Route 1401 Tram Map */}
          {mapScope === 'dreamland' && (
            <div
              data-testid="dreamland-map-view"
              className="absolute inset-0 bg-[#120d26]"
            >
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
                {DREAMLAND_WATER_ZONES.map((wz) => {
                  const tl = worldToDreamlandPercent(wz.minX, wz.minZ);
                  const br = worldToDreamlandPercent(wz.maxX, wz.maxZ);
                  return (
                    <rect
                      key={wz.id}
                      x={tl.x}
                      y={tl.y}
                      width={br.x - tl.x}
                      height={br.y - tl.y}
                      fill="#06b6d4"
                      opacity="0.82"
                      rx="1.5"
                    />
                  );
                })}
                {DREAMLAND_12_DISTRICTS.map((dist) => {
                  const tl = worldToDreamlandPercent(dist.minX, dist.minZ);
                  const br = worldToDreamlandPercent(dist.maxX, dist.maxZ);
                  return (
                    <g key={dist.id}>
                      <rect x={tl.x} y={tl.y} width={br.x - tl.x} height={br.y - tl.y} fill={dist.accentHex} fillOpacity="0.14" stroke={dist.accentHex} strokeWidth="0.28" strokeDasharray="1 0.8" />
                      <text x={(tl.x + br.x) * 0.5} y={tl.y + 2.5} textAnchor="middle" fill={dist.accentHex} stroke="#050b16" strokeWidth="0.45" paintOrder="stroke" fontSize="1.45" fontWeight="800">
                        {dist.number}. {dist.shortLabel}
                      </text>
                    </g>
                  );
                })}
                {[4520, 4600, 4680].map((rz) => {
                  const p1 = worldToDreamlandPercent(-6830, rz);
                  const p2 = worldToDreamlandPercent(-6370, rz);
                  return <line key={`dl_map_h_${rz}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#fbbf24" strokeWidth={rz === 4600 ? 1.15 : 0.85} opacity="0.85" />;
                })}
                {[-6715, -6600, -6485].map((rx) => {
                  const p1 = worldToDreamlandPercent(rx, 4370);
                  const p2 = worldToDreamlandPercent(rx, 4830);
                  return <line key={`dl_map_v_${rx}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#fbbf24" strokeWidth={rx === -6600 ? 1.15 : 0.85} opacity="0.85" />;
                })}
                {(() => {
                  const wheelPos = worldToDreamlandPercent(-6658, 4600);
                  const coasterPos = worldToDreamlandPercent(-6542, 4600);
                  return (
                    <>
                      <circle cx={wheelPos.x} cy={wheelPos.y} r="3.2" fill="none" stroke="#f43f5e" strokeWidth="0.5" strokeDasharray="1 0.5" />
                      <circle cx={coasterPos.x} cy={coasterPos.y} r="3.4" fill="none" stroke="#f97316" strokeWidth="0.55" />
                    </>
                  );
                })()}
              </svg>
              {DREAMLAND_LANDMARK_BUILDINGS.map((b) => {
                const tl = worldToDreamlandPercent(b.minX, b.minZ);
                const br = worldToDreamlandPercent(b.maxX, b.maxZ);
                const cx = (b.minX + b.maxX) * 0.5;
                const cz = (b.minZ + b.maxZ) * 0.5;
                const isSel = selectedCityPlace?.id === b.id;
                const badgeBg = b.id.includes('hotel') || b.id.includes('cinema') || b.id.includes('theatre') || b.id.includes('arena')
                  ? 'bg-rose-600/90 border-rose-200'
                  : b.id.includes('water') || b.id.includes('arcade') || b.id.includes('emporium')
                    ? 'bg-purple-600/90 border-purple-200'
                    : b.id.includes('first_aid') || b.id.includes('security')
                      ? 'bg-cyan-600/90 border-cyan-200'
                      : 'bg-amber-600/90 border-amber-200';
                return (
                  <button
                    key={b.id}
                    type="button"
                    data-testid={`dl-map-bldg-${b.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      const tx = b.walkInDoor?.x ?? cx;
                      const tz = b.walkInDoor?.z ?? cz;
                      setSelectedCityPlace({
                        id: b.id,
                        name: b.name,
                        subtitle: 'Enterable Dreamland Venue · 12.0m',
                        worldX: tx,
                        worldZ: tz,
                        description: `Walk-in entertainment landmark at Dreamland Entertainment (${Math.round(tx)}m, ${Math.round(tz)}m, 12.0 m elev).`,
                      });
                      setGpsDestination({ x: tx, y: 12.0, z: tz });
                    }}
                    style={{ left: `${tl.x}%`, top: `${tl.y}%`, width: `${Math.max(4.4, br.x - tl.x)}%`, height: `${Math.max(3.6, br.y - tl.y)}%` }}
                    className={`absolute rounded-sm border text-[7.5px] font-display font-bold text-white flex items-center justify-center overflow-hidden cursor-pointer transition-transform ${badgeBg} ${isSel ? 'ring-2 ring-white scale-110 z-30' : 'opacity-92 hover:opacity-100 hover:z-20'}`}
                  >
                    <span className="truncate px-0.5 drop-shadow">{b.name.replace(/Dreamland |Grand |Starlight /g, '')}</span>
                  </button>
                );
              })}
              {DREAMLAND_BUS_STOPS.map((stop) => {
                const sp = worldToDreamlandPercent(stop.pos.x, stop.pos.z);
                return (
                  <button
                    key={stop.id}
                    type="button"
                    data-testid={`dl-map-bus-${stop.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      setSelectedCityPlace({
                        id: stop.id,
                        name: stop.name,
                        subtitle: 'Route 1401 Dreamland Park Tram Stop',
                        worldX: stop.pos.x,
                        worldZ: stop.pos.z,
                        description: 'Board Route 1401 Dreamland Tram Loop serving Rail Plaza, Palace Hotel, Aquaria Water Park & Roller Coaster Gate.',
                      });
                      setGpsDestination({ x: stop.pos.x, y: 12.0, z: stop.pos.z });
                    }}
                    title={stop.name}
                    style={{ left: `${sp.x}%`, top: `${sp.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-rose-400 border border-slate-950 text-[7px] font-bold text-slate-950 flex items-center justify-center shadow cursor-pointer z-25 hover:scale-125"
                  >
                    T
                  </button>
                );
              })}
              {(() => {
                const pp = worldToDreamlandPercent(playerPos.x, playerPos.z);
                if (pp.x < 0 || pp.x > 100 || pp.y < 0 || pp.y > 100) return null;
                return (
                  <div style={{ left: `${pp.x}%`, top: `${pp.y}%` }} className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-30">
                    <div style={{ transform: `rotate(${playerHeadingDeg}deg)` }} className="w-4 h-4 rounded-full bg-amber-400 border-2 border-white flex items-center justify-center shadow-lg">
                      <span className="text-[8px] text-slate-950 font-bold leading-none">▲</span>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* Phase 25: Dedicated Greenfield Farms 12-District Crops, Orchards, Rice Paddies, Pond & Route 1501 Rural Map */}
          {mapScope === 'greenfield' && (
            <div
              data-testid="greenfield-map-view"
              className="absolute inset-0 bg-[#0d1f12]"
            >
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
                {GREENFIELD_FARM_FIELDS.map((field) => {
                  const tl = worldToGreenfieldPercent(field.minX, field.minZ);
                  const br = worldToGreenfieldPercent(field.maxX, field.maxZ);
                  const color =
                    field.cropType === 'wheat'
                      ? '#eab308'
                      : field.cropType === 'corn'
                        ? '#84cc16'
                        : field.cropType === 'rice'
                          ? '#06b6d4'
                          : field.cropType === 'flowers'
                            ? '#f472b6'
                            : field.cropType === 'orchard'
                              ? '#16a34a'
                              : '#65a30d';
                  return (
                    <rect
                      key={field.id}
                      x={tl.x}
                      y={tl.y}
                      width={br.x - tl.x}
                      height={br.y - tl.y}
                      fill={color}
                      opacity="0.34"
                      rx="1"
                    />
                  );
                })}
                {GREENFIELD_WATER_ZONES.map((wz) => {
                  const tl = worldToGreenfieldPercent(wz.minX, wz.minZ);
                  const br = worldToGreenfieldPercent(wz.maxX, wz.maxZ);
                  return (
                    <rect
                      key={wz.id}
                      x={tl.x}
                      y={tl.y}
                      width={br.x - tl.x}
                      height={br.y - tl.y}
                      fill="#0ea5e9"
                      opacity="0.82"
                      rx="1"
                    />
                  );
                })}
                {GREENFIELD_12_DISTRICTS.map((dist) => {
                  const tl = worldToGreenfieldPercent(dist.minX, dist.minZ);
                  const br = worldToGreenfieldPercent(dist.maxX, dist.maxZ);
                  return (
                    <g key={dist.id}>
                      <rect x={tl.x} y={tl.y} width={br.x - tl.x} height={br.y - tl.y} fill={dist.accentHex} fillOpacity="0.10" stroke={dist.accentHex} strokeWidth="0.28" strokeDasharray="1 0.8" />
                      <text x={(tl.x + br.x) * 0.5} y={tl.y + 2.5} textAnchor="middle" fill={dist.accentHex} stroke="#050b16" strokeWidth="0.45" paintOrder="stroke" fontSize="1.45" fontWeight="800">
                        {dist.number}. {dist.shortLabel}
                      </text>
                    </g>
                  );
                })}
                {[6515, 6600, 6685].map((rz) => {
                  const p1 = worldToGreenfieldPercent(-3850, rz);
                  const p2 = worldToGreenfieldPercent(-3350, rz);
                  return <line key={`gf_map_h_${rz}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#d6d3d1" strokeWidth={rz === 6600 ? 1.15 : 0.85} />;
                })}
                {[-3725, -3600, -3475].map((rx) => {
                  const p1 = worldToGreenfieldPercent(rx, 6350);
                  const p2 = worldToGreenfieldPercent(rx, 6850);
                  return <line key={`gf_map_v_${rx}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#d6d3d1" strokeWidth={rx === -3600 ? 1.15 : 0.85} />;
                })}
              </svg>
              {GREENFIELD_LANDMARK_BUILDINGS.map((b) => {
                const tl = worldToGreenfieldPercent(b.minX, b.minZ);
                const br = worldToGreenfieldPercent(b.maxX, b.maxZ);
                const cx = (b.minX + b.maxX) * 0.5;
                const cz = (b.minZ + b.maxZ) * 0.5;
                const isSel = selectedCityPlace?.id === b.id;
                const badgeBg = b.id.includes('barn') || b.id.includes('dairy') || b.id.includes('silo')
                  ? 'bg-red-600/90 border-red-200'
                  : b.id.includes('market') || b.id.includes('coop') || b.id.includes('packhouse')
                    ? 'bg-emerald-600/90 border-emerald-200'
                    : b.id.includes('greenhouse') || b.id.includes('lab')
                      ? 'bg-sky-600/90 border-sky-200'
                      : 'bg-amber-600/90 border-amber-200';
                return (
                  <button
                    key={b.id}
                    type="button"
                    data-testid={`gf-map-bldg-${b.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      const tx = b.walkInDoor?.x ?? cx;
                      const tz = b.walkInDoor?.z ?? cz;
                      setSelectedCityPlace({
                        id: b.id,
                        name: b.name,
                        subtitle: 'Enterable Greenfield Farm Facility · 7.0m',
                        worldX: tx,
                        worldZ: tz,
                        description: `Walk-in farmstead or agricultural facility in Greenfield Farms (${Math.round(tx)}m, ${Math.round(tz)}m, 7.0 m elev).`,
                      });
                      setGpsDestination({ x: tx, y: 7.0, z: tz });
                    }}
                    style={{ left: `${tl.x}%`, top: `${tl.y}%`, width: `${Math.max(4.4, br.x - tl.x)}%`, height: `${Math.max(3.6, br.y - tl.y)}%` }}
                    className={`absolute rounded-sm border text-[7.5px] font-display font-bold text-white flex items-center justify-center overflow-hidden cursor-pointer transition-transform ${badgeBg} ${isSel ? 'ring-2 ring-white scale-110 z-30' : 'opacity-92 hover:opacity-100 hover:z-20'}`}
                  >
                    <span className="truncate px-0.5 drop-shadow">{b.name.replace(/Greenfield |Farms |Farm /g, '')}</span>
                  </button>
                );
              })}
              {GREENFIELD_BUS_STOPS.map((stop) => {
                const sp = worldToGreenfieldPercent(stop.pos.x, stop.pos.z);
                return (
                  <button
                    key={stop.id}
                    type="button"
                    data-testid={`gf-map-bus-${stop.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      setSelectedCityPlace({
                        id: stop.id,
                        name: stop.name,
                        subtitle: 'Route 1501 Greenfield Cooperative Bus Stop',
                        worldX: stop.pos.x,
                        worldZ: stop.pos.z,
                        description: 'Board Route 1501 Greenfield Farms Bus connecting Country Market, Grain Silos, Rice Paddies & Worker Village.',
                      });
                      setGpsDestination({ x: stop.pos.x, y: 7.0, z: stop.pos.z });
                    }}
                    title={stop.name}
                    style={{ left: `${sp.x}%`, top: `${sp.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-lime-400 border border-slate-950 text-[7px] font-bold text-slate-950 flex items-center justify-center shadow cursor-pointer z-25 hover:scale-125"
                  >
                    B
                  </button>
                );
              })}
              {(() => {
                const pp = worldToGreenfieldPercent(playerPos.x, playerPos.z);
                if (pp.x < 0 || pp.x > 100 || pp.y < 0 || pp.y > 100) return null;
                return (
                  <div style={{ left: `${pp.x}%`, top: `${pp.y}%` }} className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-30">
                    <div style={{ transform: `rotate(${playerHeadingDeg}deg)` }} className="w-4 h-4 rounded-full bg-lime-400 border-2 border-white flex items-center justify-center shadow-lg">
                      <span className="text-[8px] text-slate-950 font-bold leading-none">▲</span>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* Phase 26: Dedicated Port Royale Harbor 12-District Seaport, Harbor Basin, 3 Piers, Freight Rail, STS Cranes & Route 1601 Map */}
          {mapScope === 'port_royale' && (
            <div
              data-testid="port-royale-map-view"
              className="absolute inset-0 bg-[#08192c]"
            >
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
                {PORT_ROYALE_WATER_ZONES.map((wz) => {
                  const tl = worldToPortRoyalePercent(wz.minX, wz.minZ);
                  const br = worldToPortRoyalePercent(wz.maxX, wz.maxZ);
                  return (
                    <rect
                      key={wz.id}
                      x={tl.x}
                      y={tl.y}
                      width={br.x - tl.x}
                      height={br.y - tl.y}
                      fill="#0284c7"
                      opacity="0.86"
                    />
                  );
                })}
                {[-290, -162, 88].map((px) => {
                  const p1 = worldToPortRoyalePercent(px, 7535);
                  const p2 = worldToPortRoyalePercent(px, 7690);
                  return <line key={`pr_map_pier_${px}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#94a3b8" strokeWidth="2.4" />;
                })}
                {PORT_ROYALE_12_DISTRICTS.map((dist) => {
                  const tl = worldToPortRoyalePercent(dist.minX, dist.minZ);
                  const br = worldToPortRoyalePercent(dist.maxX, dist.maxZ);
                  return (
                    <g key={dist.id}>
                      <rect x={tl.x} y={tl.y} width={br.x - tl.x} height={br.y - tl.y} fill={dist.accentHex} fillOpacity="0.14" stroke={dist.accentHex} strokeWidth="0.28" strokeDasharray="1 0.8" />
                      <text x={(tl.x + br.x) * 0.5} y={tl.y + 2.5} textAnchor="middle" fill={dist.accentHex} stroke="#050b16" strokeWidth="0.45" paintOrder="stroke" fontSize="1.45" fontWeight="800">
                        {dist.number}. {dist.shortLabel}
                      </text>
                    </g>
                  );
                })}
                {[7350, 7400, 7525].map((rz) => {
                  const p1 = worldToPortRoyalePercent(-350, rz);
                  const p2 = worldToPortRoyalePercent(150, rz);
                  return <line key={`pr_map_h_${rz}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#cbd5e1" strokeWidth={rz === 7400 ? 1.15 : 0.85} />;
                })}
                {[-225, -100, 25].map((rx) => {
                  const p1 = worldToPortRoyalePercent(rx, 7180);
                  const p2 = worldToPortRoyalePercent(rx, 7535);
                  return <line key={`pr_map_v_${rx}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#cbd5e1" strokeWidth={rx === -100 ? 1.15 : 0.85} />;
                })}
                {(() => {
                  const r1 = worldToPortRoyalePercent(-113, 7160);
                  const r2 = worldToPortRoyalePercent(-113, 7345);
                  const showPt = worldToPortRoyalePercent(-80, 7400);
                  return (
                    <>
                      <line x1={r1.x} y1={r1.y} x2={r2.x} y2={r2.y} stroke="#f59e0b" strokeWidth="0.9" strokeDasharray="1.2 0.7" />
                      <circle cx={showPt.x} cy={showPt.y} r="1.4" fill="#22d3ee" stroke="#ffffff" strokeWidth="0.35" />
                    </>
                  );
                })()}
              </svg>
              {PORT_ROYALE_LANDMARK_BUILDINGS.map((b) => {
                const tl = worldToPortRoyalePercent(b.minX, b.minZ);
                const br = worldToPortRoyalePercent(b.maxX, b.maxZ);
                const cx = (b.minX + b.maxX) * 0.5;
                const cz = (b.minZ + b.maxZ) * 0.5;
                const isSel = selectedCityPlace?.id === b.id;
                const badgeBg = b.id.includes('ferry') || b.id.includes('harbor_master') || b.id.includes('pilot')
                  ? 'bg-sky-600/90 border-sky-200'
                  : b.id.includes('warehouse') || b.id.includes('cold') || b.id.includes('silo')
                    ? 'bg-amber-600/90 border-amber-200'
                    : b.id.includes('gate') || b.id.includes('customs') || b.id.includes('clinic')
                      ? 'bg-red-600/90 border-red-200'
                      : 'bg-slate-600/90 border-slate-200';
                return (
                  <button
                    key={b.id}
                    type="button"
                    data-testid={`pr-map-bldg-${b.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      const tx = b.walkInDoor?.x ?? cx;
                      const tz = b.walkInDoor?.z ?? cz;
                      setSelectedCityPlace({
                        id: b.id,
                        name: b.name,
                        subtitle: 'Enterable Port Royale Facility · 2.5m',
                        worldX: tx,
                        worldZ: tz,
                        description: `Walk-in commercial port or terminal facility at Port Royale Harbor (${Math.round(tx)}m, ${Math.round(tz)}m, 2.5 m elev).`,
                      });
                      setGpsDestination({ x: tx, y: 2.5, z: tz });
                    }}
                    style={{ left: `${tl.x}%`, top: `${tl.y}%`, width: `${Math.max(4.4, br.x - tl.x)}%`, height: `${Math.max(3.6, br.y - tl.y)}%` }}
                    className={`absolute rounded-sm border text-[7.5px] font-display font-bold text-white flex items-center justify-center overflow-hidden cursor-pointer transition-transform ${badgeBg} ${isSel ? 'ring-2 ring-white scale-110 z-30' : 'opacity-92 hover:opacity-100 hover:z-20'}`}
                  >
                    <span className="truncate px-0.5 drop-shadow">{b.name.replace(/Port Royale |Harbor |Harbour /g, '')}</span>
                  </button>
                );
              })}
              {PORT_ROYALE_BUS_STOPS.map((stop) => {
                const sp = worldToPortRoyalePercent(stop.pos.x, stop.pos.z);
                return (
                  <button
                    key={stop.id}
                    type="button"
                    data-testid={`pr-map-bus-${stop.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      setSelectedCityPlace({
                        id: stop.id,
                        name: stop.name,
                        subtitle: 'Route 1601 Port Royale Express Bus Stop',
                        worldX: stop.pos.x,
                        worldZ: stop.pos.z,
                        description: 'Board Route 1601 Port Royale Harbour Bus serving Port Authority, Ferry Terminal, Container Quays & Freight Rail.',
                      });
                      setGpsDestination({ x: stop.pos.x, y: 2.5, z: stop.pos.z });
                    }}
                    title={stop.name}
                    style={{ left: `${sp.x}%`, top: `${sp.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-sky-400 border border-slate-950 text-[7px] font-bold text-slate-950 flex items-center justify-center shadow cursor-pointer z-25 hover:scale-125"
                  >
                    B
                  </button>
                );
              })}
              {(() => {
                const pp = worldToPortRoyalePercent(playerPos.x, playerPos.z);
                if (pp.x < 0 || pp.x > 100 || pp.y < 0 || pp.y > 100) return null;
                return (
                  <div style={{ left: `${pp.x}%`, top: `${pp.y}%` }} className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-30">
                    <div style={{ transform: `rotate(${playerHeadingDeg}deg)` }} className="w-4 h-4 rounded-full bg-sky-400 border-2 border-white flex items-center justify-center shadow-lg">
                      <span className="text-[8px] text-slate-950 font-bold leading-none">▲</span>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* Phase 27: Dedicated Eastern Frontier 12-District Region, Stream & Pond, Sawmill, Main Street & Route 1701 Map */}
          {mapScope === 'eastern_frontier' && (
            <div
              data-testid="eastern-frontier-map-view"
              className="absolute inset-0 bg-[#102218]"
            >
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
                {EASTERN_FRONTIER_WATER_ZONES.map((wz) => {
                  const tl = worldToEasternFrontierPercent(wz.minX, wz.minZ);
                  const br = worldToEasternFrontierPercent(wz.maxX, wz.maxZ);
                  return (
                    <rect
                      key={wz.id}
                      x={tl.x}
                      y={tl.y}
                      width={br.x - tl.x}
                      height={br.y - tl.y}
                      fill="#0284c7"
                      opacity="0.86"
                      rx={wz.id.includes('pond') ? 2.5 : 0.8}
                    />
                  );
                })}
                {EASTERN_FRONTIER_12_DISTRICTS.map((dist) => {
                  const tl = worldToEasternFrontierPercent(dist.minX, dist.minZ);
                  const br = worldToEasternFrontierPercent(dist.maxX, dist.maxZ);
                  return (
                    <g key={dist.id}>
                      <rect x={tl.x} y={tl.y} width={br.x - tl.x} height={br.y - tl.y} fill={dist.accentHex} fillOpacity="0.14" stroke={dist.accentHex} strokeWidth="0.28" strokeDasharray="1 0.8" />
                      <text x={(tl.x + br.x) * 0.5} y={tl.y + 2.5} textAnchor="middle" fill={dist.accentHex} stroke="#050b16" strokeWidth="0.45" paintOrder="stroke" fontSize="1.45" fontWeight="800">
                        {dist.number}. {dist.shortLabel}
                      </text>
                    </g>
                  );
                })}
                {EASTERN_FRONTIER_ROAD_CORRIDORS.ewZs.map((rz) => {
                  const p1 = worldToEasternFrontierPercent(170, rz);
                  const p2 = worldToEasternFrontierPercent(670, rz);
                  return <line key={`efr_map_h_${rz}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#cbd5e1" strokeWidth={rz === 3600 ? 1.15 : 0.85} />;
                })}
                {EASTERN_FRONTIER_ROAD_CORRIDORS.nsXs.map((rx) => {
                  const p1 = worldToEasternFrontierPercent(rx, 3360);
                  const p2 = worldToEasternFrontierPercent(rx, 3840);
                  return <line key={`efr_map_v_${rx}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#cbd5e1" strokeWidth={rx === 420 ? 1.15 : 0.85} />;
                })}
              </svg>
              {EASTERN_FRONTIER_LANDMARK_BUILDINGS.map((b) => {
                const tl = worldToEasternFrontierPercent(b.minX, b.minZ);
                const br = worldToEasternFrontierPercent(b.maxX, b.maxZ);
                const cx = (b.minX + b.maxX) * 0.5;
                const cz = (b.minZ + b.maxZ) * 0.5;
                const isSel = selectedCityPlace?.id === b.id;
                const badgeBg = b.id.includes('clinic') || b.id.includes('service')
                  ? 'bg-red-600/90 border-red-200'
                  : b.id.includes('store') || b.id.includes('diner') || b.id.includes('hardware')
                    ? 'bg-orange-600/90 border-orange-200'
                    : b.id.includes('civic') || b.id.includes('school') || b.id.includes('inn')
                      ? 'bg-sky-600/90 border-sky-200'
                      : b.id.includes('sawmill') || b.id.includes('farm') || b.id.includes('watermill')
                        ? 'bg-amber-700/90 border-amber-200'
                        : 'bg-emerald-700/90 border-emerald-200';
                return (
                  <button
                    key={b.id}
                    type="button"
                    data-testid={`efr-map-bldg-${b.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      const tx = b.walkInDoor?.x ?? cx;
                      const tz = b.walkInDoor?.z ?? cz;
                      setSelectedCityPlace({
                        id: b.id,
                        name: b.name,
                        subtitle: 'Enterable Eastern Frontier Building · 4.5m',
                        worldX: tx,
                        worldZ: tz,
                        description: `Walk-in frontier facility in Eastern Frontier (${Math.round(tx)}m, ${Math.round(tz)}m, 4.5 m elev).`,
                      });
                      setGpsDestination({ x: tx, y: 4.5, z: tz });
                    }}
                    style={{ left: `${tl.x}%`, top: `${tl.y}%`, width: `${Math.max(4.4, br.x - tl.x)}%`, height: `${Math.max(3.6, br.y - tl.y)}%` }}
                    className={`absolute rounded-sm border text-[7.5px] font-display font-bold text-white flex items-center justify-center overflow-hidden cursor-pointer transition-transform ${badgeBg} ${isSel ? 'ring-2 ring-white scale-110 z-30' : 'opacity-92 hover:opacity-100 hover:z-20'}`}
                  >
                    <span className="truncate px-0.5 drop-shadow">{b.name.replace(/Eastern Frontier |Frontier |Eastern Cape /g, '')}</span>
                  </button>
                );
              })}
              {EASTERN_FRONTIER_BUS_STOPS.map((stop) => {
                const sp = worldToEasternFrontierPercent(stop.pos.x, stop.pos.z);
                return (
                  <button
                    key={stop.id}
                    type="button"
                    data-testid={`efr-map-bus-${stop.id}`}
                    onClick={() => {
                      setSelectedPropertyId(null);
                      setSelectedShowroomId(null);
                      setSelectedCityPlace({
                        id: stop.id,
                        name: stop.name,
                        subtitle: 'Route 1701 Eastern Frontier Shuttle Bus Stop',
                        worldX: stop.pos.x,
                        worldZ: stop.pos.z,
                        description: 'Board Route 1701 Cape Shuttle linking Farmstead Crossing, Commercial Main Street, Civic Square & Service Plaza.',
                      });
                      setGpsDestination({ x: stop.pos.x, y: 4.5, z: stop.pos.z });
                    }}
                    title={stop.name}
                    style={{ left: `${sp.x}%`, top: `${sp.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-sky-400 border border-slate-950 text-[7px] font-bold text-slate-950 flex items-center justify-center shadow cursor-pointer z-25 hover:scale-125"
                  >
                    B
                  </button>
                );
              })}
              {(() => {
                const pp = worldToEasternFrontierPercent(playerPos.x, playerPos.z);
                if (pp.x < 0 || pp.x > 100 || pp.y < 0 || pp.y > 100) return null;
                return (
                  <div style={{ left: `${pp.x}%`, top: `${pp.y}%` }} className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-30">
                    <div style={{ transform: `rotate(${playerHeadingDeg}deg)` }} className="w-4 h-4 rounded-full bg-amber-400 border-2 border-white flex items-center justify-center shadow-lg">
                      <span className="text-[8px] text-slate-950 font-bold leading-none">▲</span>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* Kilometre Coordinate Grid, 2,050+ km² Highway/Bridge/Tunnel Network & GPS Route */}
          {mapScope === 'island' && (
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 w-full h-full"
          >
            {[-55000, -45000, -35000, -25000, -15000, -5000, 0].map((gx) => {
              const p = worldToMapPercent(gx, 0);
              return (
                <line
                  key={`grid_x_${gx}`}
                  x1={p.x}
                  y1={0}
                  x2={p.x}
                  y2={100}
                  stroke="rgba(148, 163, 184, 0.14)"
                  strokeWidth="0.12"
                />
              );
            })}
            {[-30000, -20000, -10000, 0, 10000, 20000, 30000].map((gz) => {
              const p = worldToMapPercent(0, gz);
              return (
                <line
                  key={`grid_z_${gz}`}
                  x1={0}
                  y1={p.y}
                  x2={100}
                  y2={p.y}
                  stroke="rgba(148, 163, 184, 0.14)"
                  strokeWidth="0.12"
                />
              );
            })}

            {/* Phase 31 Toggleable Island Railway & Metro Network */}
            {showRailLayer &&
              vectorRailRoutes.map((rail) => (
                <g key={rail.id}>
                  <polyline
                    fill="none"
                    stroke="#0f172a"
                    strokeWidth="0.54"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={rail.points}
                  />
                  <polyline
                    fill="none"
                    stroke={rail.colorHex}
                    strokeWidth={rail.isMetro ? '0.36' : '0.30'}
                    strokeDasharray={rail.isMetro ? '0.45 0.35' : '0.9 0.65'}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={rail.points}
                  />
                </g>
              ))}

            {/* Phase 33 Toggleable Marine Shipping & Passenger Ferry Lanes */}
            {showMarineLayer &&
              vectorMarineRoutes.map((mr) => (
                <polyline
                  key={mr.id}
                  fill="none"
                  stroke={
                    mr.kind === 'passenger_ferry'
                      ? '#22d3ee'
                      : mr.kind === 'commercial_shipping'
                        ? '#38bdf8'
                        : '#06b6d4'
                  }
                  strokeWidth={mr.kind === 'passenger_ferry' ? '0.30' : '0.22'}
                  strokeDasharray={mr.kind === 'passenger_ferry' ? '0.8 0.5' : '1.2 0.8'}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.82"
                  points={mr.points}
                />
              ))}

            {/* Phase 32 Toggleable Aviation Flight Corridors & Airport Runways */}
            {showAviationLayer &&
              vectorFlightRoutes.map((flt) => (
                <polyline
                  key={flt.id}
                  fill="none"
                  stroke={flt.kind === 'helicopter' ? '#f43f5e' : flt.kind === 'cargo' ? '#f59e0b' : '#a855f7'}
                  strokeWidth="0.24"
                  strokeDasharray="0.7 0.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.78"
                  points={flt.points}
                />
              ))}

            {/* Phase 34 Toggleable Intercity Public Bus & Coach Corridors */}
            {showBusLayer &&
              vectorPublicBusRoutes.map((br) => (
                <polyline
                  key={br.id}
                  fill="none"
                  stroke={br.colorHex}
                  strokeWidth="0.34"
                  strokeDasharray="0.95 0.45"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.88"
                  points={br.points}
                />
              ))}

            {/* Road Network Casing & Typed Surface (All 16 Road Categories) */}
            {vectorRoadSegments.map((seg) => {
              const spec = getRoadCategorySpec(seg.roadType);
              const strokeColor = spec.mapHex;
              const strokeW =
                seg.roadType === 'highway'
                  ? '0.40'
                  : seg.isBridge
                    ? '0.38'
                    : seg.roadType === 'main' || seg.roadType === 'airport' || seg.roadType === 'industrial' || seg.roadType === 'port'
                      ? '0.30'
                      : seg.roadType === 'rural' || seg.roadType === 'farm' || seg.roadType === 'forest' || seg.roadType === 'dirt_gravel'
                        ? '0.22'
                        : seg.roadType === 'pedestrian'
                          ? '0.18'
                          : '0.26';
              const casingW =
                seg.roadType === 'highway' ? '0.68' : seg.roadType === 'pedestrian' ? '0.34' : '0.52';
              const dashArray = seg.isTunnel
                ? '0.7 0.45'
                : seg.roadType === 'dirt_gravel' || seg.roadType === 'pedestrian'
                  ? '0.45 0.35'
                  : undefined;
              return (
                <g key={seg.key}>
                  <line
                    x1={seg.x1}
                    y1={seg.y1}
                    x2={seg.x2}
                    y2={seg.y2}
                    stroke="#0f172a"
                    strokeWidth={casingW}
                    strokeLinecap="round"
                  />
                  <line
                    x1={seg.x1}
                    y1={seg.y1}
                    x2={seg.x2}
                    y2={seg.y2}
                    stroke={strokeColor}
                    strokeWidth={strokeW}
                    strokeDasharray={dashArray}
                    strokeLinecap="round"
                  />
                </g>
              );
            })}

            {/* Road-Following Active GPS Route Polyline */}
            {gpsRoute && gpsRoute.waypoints.length >= 2 && (
              <polyline
                fill="none"
                stroke="#d946ef"
                strokeWidth="0.68"
                strokeDasharray="1.1 0.65"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={gpsRoute.waypoints
                  .map((pt) => {
                    const p = worldToMapPercent(pt.x, pt.z);
                    return `${p.x.toFixed(2)},${p.y.toFixed(2)}`;
                  })
                  .join(' ')}
              />
            )}
          </svg>
          )}

          {/* Interactive 17 Settlement Hotspots in Exact World Coordinates */}
          {mapScope === 'island' && URBANVERSE_MAP_HOTSPOTS.map((spot) => {
            const isSelected = !selectedProperty && spot.id === selectedSpot.id;
            const matchesFilter =
              activeLegendFilter === 'all' || spot.category === activeLegendFilter;
            if (!matchesFilter && !isSelected) return null;
            const legendInfo = LEGEND_ITEMS.find((l) => l.id === spot.category);

            return (
              <button
                key={spot.id}
                type="button"
                data-testid={`map-hotspot-${spot.id}`}
                onClick={() => {
                  setSelectedPropertyId(null);
                  handleSelectHotspot(spot);
                }}
                title={`${spot.name} — ${spot.regionSubtitle} (${spot.worldX}m, ${spot.worldZ}m)`}
                style={{
                  left: `${spot.mapXPercent}%`,
                  top: `${spot.mapYPercent}%`,
                }}
                className="group absolute -translate-x-1/2 -translate-y-1/2 z-20 cursor-pointer flex flex-col items-center focus:outline-none"
              >
                <span
                  className={`w-4 h-4 rounded-full flex items-center justify-center text-[9px] border transition-all ${
                    isSelected
                      ? 'bg-fuchsia-600 text-white border-white scale-125 shadow-[0_0_16px_rgba(217,70,239,1)]'
                      : 'bg-slate-950/90 text-slate-100 border-sky-300/75 group-hover:scale-115 group-hover:border-white'
                  }`}
                >
                  {legendInfo?.symbol ?? '●'}
                </span>
                <span
                  className={`mt-1 px-1.5 py-[1px] rounded text-[9px] font-display font-bold tracking-wide whitespace-nowrap shadow ${
                    isSelected
                      ? 'bg-fuchsia-950/95 text-fuchsia-100 border border-fuchsia-400/75'
                      : 'bg-slate-950/85 text-white/95 border border-slate-700/75 group-hover:bg-slate-900'
                  }`}
                >
                  {spot.name}
                </span>
              </button>
            );
          })}

          {/* Phase 29 Toggleable Highway Interchanges, Toll Plazas & Service Plazas Overlay */}
          {mapScope === 'island' && showHighwayInfra && (
            <>
              {HIGHWAY_INTERCHANGES.map((ic) => {
                const pPct = worldToMapPercent(ic.x, ic.z);
                return (
                  <button
                    key={ic.id}
                    type="button"
                    data-testid={`map-interchange-${ic.id}`}
                    onClick={() => {
                      setSelectedShowroomId(null);
                      setSelectedPropertyId(null);
                      setSelectedCityPlace({
                        id: ic.id,
                        name: `${ic.exitNumber} · ${ic.name}`,
                        subtitle: `${ic.style.toUpperCase()} INTERCHANGE`,
                        worldX: ic.x,
                        worldZ: ic.z,
                        description: `${ic.destinationLine1} / ${ic.destinationLine2}`,
                      });
                      setGpsDestination({ x: ic.x, y: 0, z: ic.z });
                    }}
                    title={`${ic.exitNumber} · ${ic.name} (${ic.style})`}
                    style={{
                      left: `${Math.max(3, Math.min(97, pPct.x))}%`,
                      top: `${Math.max(3, Math.min(97, pPct.y))}%`,
                    }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 z-14 w-3.5 h-3.5 rotate-45 bg-emerald-600/90 border border-white text-white flex items-center justify-center text-[7px] font-bold shadow cursor-pointer hover:scale-125 transition-transform"
                  >
                    <span className="-rotate-45">X</span>
                  </button>
                );
              })}
              {HIGHWAY_TOLL_PLAZAS.map((toll) => {
                const pPct = worldToMapPercent(toll.x, toll.z);
                return (
                  <button
                    key={toll.id}
                    type="button"
                    data-testid={`map-toll-${toll.id}`}
                    onClick={() => {
                      setSelectedShowroomId(null);
                      setSelectedPropertyId(null);
                      setSelectedCityPlace({
                        id: toll.id,
                        name: toll.name,
                        subtitle: `TOLL PLAZA · $${toll.tollFeeUsd} · ${toll.lanes} LANES`,
                        worldX: toll.x,
                        worldZ: toll.z,
                        description: `${toll.etcExpressLanes} ETC express lanes active.`,
                      });
                      setGpsDestination({ x: toll.x, y: 0, z: toll.z });
                    }}
                    title={`${toll.name} ($${toll.tollFeeUsd})`}
                    style={{
                      left: `${Math.max(3, Math.min(97, pPct.x))}%`,
                      top: `${Math.max(3, Math.min(97, pPct.y))}%`,
                    }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 z-14 w-3 h-3 rounded-sm bg-amber-500 border border-slate-950 text-slate-950 flex items-center justify-center text-[7px] font-black shadow cursor-pointer hover:scale-125 transition-transform"
                  >
                    T
                  </button>
                );
              })}
              {HIGHWAY_SERVICE_PLAZAS.map((plaza) => {
                const pPct = worldToMapPercent(plaza.x, plaza.z);
                return (
                  <button
                    key={plaza.id}
                    type="button"
                    data-testid={`map-service-plaza-${plaza.id}`}
                    onClick={() => {
                      setSelectedShowroomId(null);
                      setSelectedPropertyId(null);
                      setSelectedCityPlace({
                        id: plaza.id,
                        name: plaza.name,
                        subtitle: 'HIGHWAY SERVICE & REST PLAZA',
                        worldX: plaza.x,
                        worldZ: plaza.z,
                        description: plaza.amenitiesLabel,
                      });
                      setGpsDestination({ x: plaza.x, y: plaza.y, z: plaza.z });
                    }}
                    title={`${plaza.name} — Fuel · EV · Rest`}
                    style={{
                      left: `${Math.max(3, Math.min(97, pPct.x))}%`,
                      top: `${Math.max(3, Math.min(97, pPct.y))}%`,
                    }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 z-14 w-3.5 h-3.5 rounded-sm bg-sky-500 border border-white text-white flex items-center justify-center text-[7px] font-black shadow cursor-pointer hover:scale-125 transition-transform"
                  >
                    P
                  </button>
                );
              })}
            </>
          )}

          {/* Phase 31 Toggleable Railway & Metro Station Markers */}
          {mapScope === 'island' && showRailLayer && (
            <>
              {RAILWAY_STATIONS.map((st) => {
                const pPct = worldToMapPercent(st.x, st.z);
                return (
                  <button
                    key={st.id}
                    type="button"
                    data-testid={`map-rail-station-${st.id}`}
                    onClick={() => {
                      setSelectedShowroomId(null);
                      setSelectedPropertyId(null);
                      setSelectedCityPlace({
                        id: st.id,
                        name: `${st.code} · ${st.name}`,
                        subtitle: `${st.category.replace(/_/g, ' ').toUpperCase()} STATION`,
                        worldX: st.x,
                        worldZ: st.z,
                        description: `${st.regionName} · ${st.platformCount} platforms · Connected to ${st.connectedRoadHub}`,
                      });
                      setGpsDestination({ x: st.x, y: st.y, z: st.z });
                    }}
                    title={`${st.name} (${st.category})`}
                    style={{
                      left: `${Math.max(3, Math.min(97, pPct.x))}%`,
                      top: `${Math.max(3, Math.min(97, pPct.y))}%`,
                    }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 z-24 w-3.5 h-3.5 rounded-sm border border-white text-white flex items-center justify-center text-[7px] font-black shadow cursor-pointer hover:scale-125 transition-transform ${
                      st.category === 'metro'
                        ? 'bg-pink-600'
                        : st.category === 'industrial_freight' || st.category === 'port_freight'
                          ? 'bg-amber-600'
                          : 'bg-sky-600'
                    }`}
                  >
                    {st.category === 'metro' ? 'M' : 'R'}
                  </button>
                );
              })}
            </>
          )}

          {/* Phase 32 Toggleable Airport Runways & Island Helipad Markers */}
          {mapScope === 'island' && showAviationLayer && (
            <>
              {ISLAND_AIRPORTS.map((ap) => {
                const pPct = worldToMapPercent(ap.x, ap.z);
                return (
                  <button
                    key={ap.id}
                    type="button"
                    data-testid={`map-airport-${ap.id}`}
                    onClick={() => {
                      setSelectedShowroomId(null);
                      setSelectedPropertyId(null);
                      setSelectedCityPlace({
                        id: ap.id,
                        name: `${ap.icao} · ${ap.name}`,
                        subtitle: `${ap.runways.length} RUNWAYS · ${ap.gates.length} GATES`,
                        worldX: ap.x,
                        worldZ: ap.z,
                        description: `ATC & Flight Operations · Connected to ${ap.connectedRoadLabel}`,
                      });
                      setGpsDestination({ x: ap.x, y: ap.y, z: ap.z });
                    }}
                    title={`${ap.icao} · ${ap.name}`}
                    style={{
                      left: `${Math.max(3, Math.min(97, pPct.x))}%`,
                      top: `${Math.max(3, Math.min(97, pPct.y))}%`,
                    }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 z-26 w-4 h-4 rounded-full bg-purple-600 border border-white text-white flex items-center justify-center text-[8px] font-black shadow cursor-pointer hover:scale-125 transition-transform"
                  >
                    ✈
                  </button>
                );
              })}
              {ISLAND_HELIPADS.map((hp) => {
                const pPct = worldToMapPercent(hp.x, hp.z);
                return (
                  <button
                    key={hp.id}
                    type="button"
                    data-testid={`map-helipad-${hp.id}`}
                    onClick={() => {
                      setSelectedShowroomId(null);
                      setSelectedPropertyId(null);
                      setSelectedCityPlace({
                        id: hp.id,
                        name: `${hp.code} · ${hp.name}`,
                        subtitle: `${hp.category.toUpperCase()} HELIPAD`,
                        worldX: hp.x,
                        worldZ: hp.z,
                        description: `${hp.regionName} · SkyLink Helicopter Charter ($${hp.charterFareCredits})`,
                      });
                      setGpsDestination({ x: hp.x, y: hp.y, z: hp.z });
                    }}
                    title={`${hp.code} · ${hp.name}`}
                    style={{
                      left: `${Math.max(3, Math.min(97, pPct.x))}%`,
                      top: `${Math.max(3, Math.min(97, pPct.y))}%`,
                    }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 z-25 w-3.5 h-3.5 rounded-full bg-rose-600 border border-white text-white flex items-center justify-center text-[7px] font-black shadow cursor-pointer hover:scale-125 transition-transform"
                  >
                    H
                  </button>
                );
              })}
            </>
          )}

          {/* Phase 33 Toggleable Ports, Harbors, Ferry Terminals & Marinas */}
          {mapScope === 'island' && showMarineLayer && (
            <>
              {ISLAND_MARINE_FACILITIES.map((fac) => {
                const pPct = worldToMapPercent(fac.dockX, fac.dockZ);
                return (
                  <button
                    key={fac.id}
                    type="button"
                    data-testid={`map-marine-${fac.id}`}
                    onClick={() => {
                      setSelectedShowroomId(null);
                      setSelectedPropertyId(null);
                      setSelectedCityPlace({
                        id: fac.id,
                        name: `${fac.code} · ${fac.name}`,
                        subtitle: `${fac.category.replace(/_/g, ' ').toUpperCase()}`,
                        worldX: fac.dockX,
                        worldZ: fac.dockZ,
                        description: `${fac.regionName} · ${fac.berthCount} berths · ${fac.connectedRoadLabel}`,
                      });
                      setGpsDestination({ x: fac.dockX, y: fac.dockY, z: fac.dockZ });
                    }}
                    title={`${fac.code} · ${fac.name}`}
                    style={{
                      left: `${Math.max(3, Math.min(97, pPct.x))}%`,
                      top: `${Math.max(3, Math.min(97, pPct.y))}%`,
                    }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 z-25 w-3.5 h-3.5 rounded-full bg-cyan-600 border border-white text-white flex items-center justify-center text-[7px] font-black shadow cursor-pointer hover:scale-125 transition-transform"
                  >
                    ⚓
                  </button>
                );
              })}
            </>
          )}

          {/* Phase 34 Toggleable Public Bus Terminals & Intermodal Hubs */}
          {mapScope === 'island' && showBusLayer && (
            <>
              {PUBLIC_BUS_TERMINALS.map((term) => {
                const pPct = worldToMapPercent(term.x, term.z);
                return (
                  <button
                    key={term.id}
                    type="button"
                    data-testid={`map-bus-terminal-${term.id}`}
                    onClick={() => {
                      setSelectedShowroomId(null);
                      setSelectedPropertyId(null);
                      setSelectedCityPlace({
                        id: term.id,
                        name: term.name,
                        subtitle: `${term.facilityType.replace(/_/g, ' ').toUpperCase()} · ${term.servedRouteIds.length} ROUTES`,
                        worldX: term.x,
                        worldZ: term.z,
                        description: `${term.district} · Accessible: ${term.wheelchairAccessible ? 'Yes' : 'No'}${term.linkedTaxiStandId ? ' · Taxi Stand Linked' : ''}${term.linkedRailStationId ? ' · Rail Interchange' : ''}`,
                      });
                      setGpsDestination({ x: term.x, y: term.y, z: term.z });
                    }}
                    title={term.name}
                    style={{
                      left: `${Math.max(3, Math.min(97, pPct.x))}%`,
                      top: `${Math.max(3, Math.min(97, pPct.y))}%`,
                    }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 z-26 w-3.5 h-3.5 rounded bg-amber-500 border border-white text-slate-950 flex items-center justify-center text-[7px] font-black shadow cursor-pointer hover:scale-125 transition-transform"
                  >
                    B
                  </button>
                );
              })}
            </>
          )}

          {/* Phase 6 Interactive Property Map Markers Aligned with Actual 3D World Coordinates */}
          {mapScope === 'island' &&
            showPropertyLayer &&
            PHASE6_PROPERTY_DATABASE.map((prop, idx) => {
              const pPct = worldToMapPercent(prop.coordinates.x, prop.coordinates.z);
              const isOwned = ownedPropertyIds.includes(prop.id);
              const isPreferred = preferredResidenceId === prop.id;
              const isRented = Boolean(rentalAgreements[prop.id]?.active);
              const isSel = selectedPropertyId === prop.id;
              // Slight micro-offset in screen % only for co-located Vice Bay downtown properties so pins remain individually clickable
              const angle = (idx / PHASE6_PROPERTY_DATABASE.length) * Math.PI * 2;
              const jitterX = Math.cos(angle) * 1.1;
              const jitterY = Math.sin(angle) * 1.1;
              const pinBg = isPreferred
                ? 'bg-sky-500 border-white text-white shadow-[0_0_12px_rgba(56,189,248,0.9)]'
                : isOwned
                  ? 'bg-emerald-500 border-emerald-200 text-slate-950'
                  : isRented
                    ? 'bg-violet-500 border-violet-200 text-white'
                    : prop.isCommercial
                      ? 'bg-amber-500 border-amber-100 text-slate-950'
                      : 'bg-yellow-400 border-yellow-100 text-slate-950';
              return (
                <button
                  key={prop.id}
                  type="button"
                  data-testid={`map-property-pin-${prop.id}`}
                  onClick={() => {
                    setSelectedShowroomId(null);
                    setSelectedPropertyId(prop.id);
                    setGpsDestination({
                      x: prop.coordinates.x,
                      y: 0,
                      z: prop.coordinates.z,
                    });
                  }}
                  title={`${prop.name} (${prop.category}) — $${prop.purchasePrice.toLocaleString()} @ (${prop.coordinates.x}m, ${prop.coordinates.z}m)`}
                  style={{
                    left: `${Math.max(4, Math.min(96, pPct.x + jitterX))}%`,
                    top: `${Math.max(4, Math.min(96, pPct.y + jitterY))}%`,
                  }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 z-15 w-3.5 h-3.5 rounded flex items-center justify-center text-[8px] font-bold border transition-transform cursor-pointer ${pinBg} ${
                    isSel ? 'scale-135 ring-2 ring-white z-30' : 'hover:scale-120'
                  }`}
                >
                  {isPreferred ? '★' : prop.isCommercial ? '$' : '⌂'}
                </button>
              );
            })}

          {/* Physical 3D Vehicle Showrooms (Walk-in Inspection & Purchase Locations) */}
          {mapScope === 'island' && VEHICLE_SHOWROOMS.map((sr) => {
            const sPct = worldToMapPercent(sr.entranceX, sr.entranceZ);
            const isSel = selectedShowroomId === sr.id;
            const compactPin = zoom < 1.5 && !isSel;
            return (
              <button
                key={sr.id}
                type="button"
                data-testid={`map-showroom-pin-${sr.id}`}
                onClick={() => {
                  setSelectedPropertyId(null);
                  setSelectedShowroomId(sr.id);
                  setGpsDestination({ x: sr.entranceX, y: 0, z: sr.entranceZ });
                }}
                title={`${sr.name} — ${sr.district}`}
                style={{
                  left: `${Math.max(4, Math.min(96, sPct.x))}%`,
                  top: `${Math.max(4, Math.min(96, sPct.y))}%`,
                }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 z-18 ${
                  compactPin ? 'w-4 h-4 rounded-full text-[8px]' : 'px-1.5 h-5 rounded-md text-[9px]'
                } flex items-center justify-center font-display font-black border transition-transform cursor-pointer bg-cyan-500 border-white text-slate-950 shadow-lg ${
                  isSel ? 'scale-125 ring-2 ring-amber-300 z-30' : 'hover:scale-110'
                }`}
              >
                {compactPin ? 'A' : 'AUTO'}
              </button>
            );
          })}

          {/* Live Player World Location Marker (offset slightly above dot to never obscure label) */}
          {mapScope === 'island' && (
          <div
            style={{
              left: `${playerPct.x}%`,
              top: `${Math.max(3, playerPct.y - 2.2)}%`,
            }}
            title={`Phoenix Carter (${Math.round(playerPos.x)}m, ${Math.round(playerPos.z)}m)`}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-25"
          >
            <div
              style={{ transform: `rotate(${playerHeadingDeg}deg)` }}
              className="w-4 h-4 rounded-full bg-sky-500/80 border-2 border-white flex items-center justify-center shadow-[0_0_14px_rgba(56,189,248,1)]"
            >
              <span className="text-[8px] text-white font-bold leading-none">▲</span>
            </div>
          </div>
          )}
        </div>

        {/* Compact Top-Center Bar inside Stage */}
        <div className="absolute top-2 left-1/2 -translate-x-1/2 z-30 flex flex-wrap items-center justify-center gap-1 bg-[#070d1b]/95 border border-slate-700/80 rounded-xl px-1.5 py-1 shadow-xl max-w-[96%]">
          <div className="flex items-center flex-wrap justify-center rounded bg-slate-900 border border-slate-700 min-w-0">
            <button
              type="button"
              data-testid="map-scope-island-btn"
              onClick={() => {
                setMapScope('island');
                setSelectedCityPlace(null);
              }}
              className={`px-1 py-0.5 text-[7.5px] font-display font-bold cursor-pointer whitespace-nowrap ${
                mapScope === 'island' ? 'bg-sky-600 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              ISLAND
            </button>
            <button
              type="button"
              data-testid="map-scope-vice-bay-btn"
              onClick={() => setMapScope('vice_bay')}
              className={`px-1 py-0.5 text-[7.5px] font-display font-bold cursor-pointer whitespace-nowrap ${
                mapScope === 'vice_bay' ? 'bg-cyan-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              VICE BAY
            </button>
            <button
              type="button"
              data-testid="map-scope-metrovale-btn"
              onClick={() => {
                setMapScope('metrovale');
                if (!selectedCityPlace) {
                  setSelectedCityPlace({
                    id: 'bldg_mv_sovereign_bank',
                    name: 'Sovereign Central Bank & Vault Tower',
                    subtitle: 'Central Financial District · 3F',
                    worldX: -2455,
                    worldZ: -5412,
                    description: 'Flagship glass-and-gold financial headquarters overlooking Sovereign Roundabout.',
                  });
                }
              }}
              className={`px-1 py-0.5 text-[7.5px] font-display font-bold cursor-pointer whitespace-nowrap ${
                mapScope === 'metrovale' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              METROVALE
            </button>
            <button
              type="button"
              data-testid="map-scope-sunridge-btn"
              onClick={() => {
                setMapScope('sunridge');
                setSelectedCityPlace({
                  id: 'bldg_sr_maple_family_house',
                  name: 'Maple Terrace Family Residence',
                  subtitle: 'Family Residential District · 2F',
                  worldX: -13672,
                  worldZ: 5360,
                  description: 'Two-storey suburban family home with kitchen, bedrooms, garage, and landscaped garden.',
                });
              }}
              className={`px-1 py-0.5 text-[7.5px] font-display font-bold cursor-pointer whitespace-nowrap ${
                mapScope === 'sunridge' ? 'bg-emerald-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              SUNRIDGE
            </button>
            <button
              type="button"
              data-testid="map-scope-ironridge-btn"
              onClick={() => {
                setMapScope('ironridge');
                setSelectedCityPlace({
                  id: 'bldg_ir_steel_foundry',
                  name: 'Ironridge Blast Furnace & Steelworks #1',
                  subtitle: 'Steel & Metalworks District · 2F',
                  worldX: -1162,
                  worldZ: -3448,
                  description: 'Primary integrated steel foundry with 1,620°C blast furnace, continuous slab caster, and upper metallurgy control deck.',
                });
              }}
              className={`px-1 py-0.5 text-[7.5px] font-display font-bold cursor-pointer whitespace-nowrap ${
                mapScope === 'ironridge' ? 'bg-orange-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              IRONRIDGE
            </button>
            <button
              type="button"
              data-testid="map-scope-paradise-btn"
              onClick={() => {
                setMapScope('paradise');
                setSelectedCityPlace({
                  id: 'bldg_pb_aurelia_grand_resort',
                  name: 'Aurelia Grand Beachfront Resort & Spa',
                  subtitle: 'Luxury Beachfront Resort District · 2F',
                  worldX: -1605,
                  worldZ: -7642,
                  description: 'Five-star beachfront resort with infinity lagoon pool, marble lobby reception, and panoramic upper ocean suites.',
                });
              }}
              className={`px-1 py-0.5 text-[7.5px] font-display font-bold cursor-pointer whitespace-nowrap ${
                mapScope === 'paradise' ? 'bg-cyan-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              PARADISE
            </button>
            <button
              type="button"
              data-testid="map-scope-evergreen-btn"
              onClick={() => {
                setMapScope('evergreen');
                setSelectedCityPlace({
                  id: 'bldg_ef_visitor_center',
                  name: 'Evergreen Forest Visitor Center',
                  subtitle: 'Forest Meadow · 2F · 48m',
                  worldX: -6458,
                  worldZ: -7232,
                  description: 'Timber visitor hub overlooking Wildflower Meadow, connecting trails to Ancient Grove, Woodland Lake & the 34m Fire Lookout Tower.',
                });
              }}
              className={`px-1 py-0.5 text-[7.5px] font-display font-bold cursor-pointer whitespace-nowrap ${
                mapScope === 'evergreen' ? 'bg-green-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              EVERGREEN
            </button>
            <button
              type="button"
              data-testid="map-scope-frostpeak-btn"
              onClick={() => {
                setMapScope('frostpeak');
                setSelectedCityPlace({
                  id: 'bldg_fp_village_hall_inn',
                  name: 'Frostpeak Mountain Village Hall & Inn',
                  subtitle: 'Mountain Village · 2F · 395m',
                  worldX: -11458,
                  worldZ: -8932,
                  description: 'Alpine stone-and-timber village hub connecting the Aerial Cable-Car, 567m Frostpeak Summit Observatory, Glacier Field & Glacial Lake.',
                });
              }}
              className={`px-1 py-0.5 text-[7.5px] font-display font-bold cursor-pointer whitespace-nowrap ${
                mapScope === 'frostpeak' ? 'bg-sky-300 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              FROSTPEAK
            </button>
            <button
              type="button"
              data-testid="map-scope-zenith-btn"
              onClick={() => {
                setMapScope('zenith');
                setSelectedCityPlace({
                  id: 'zl_scenic_marina_promenade',
                  name: 'Zenith Grand Marina & Lakefront Promenade',
                  subtitle: 'Grand Marina · Scenic Lake Overlook · 25m',
                  worldX: -10380,
                  worldZ: -5534,
                  description: 'Open lakefront promenade overlooking the Grand Marina yacht slips, Mirror Island, hydroelectric dam & electric scenic ferry.',
                });
              }}
              className={`px-1 py-0.5 text-[7.5px] font-display font-bold cursor-pointer whitespace-nowrap ${
                mapScope === 'zenith' ? 'bg-teal-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              ZENITH
            </button>
            <button
              type="button"
              data-testid="map-scope-riverview-btn"
              onClick={() => {
                setMapScope('riverview');
                setSelectedCityPlace({
                  id: 'rv_central_bridge_promenade',
                  name: 'Riverview Central Bridge & Riverfront Promenade',
                  subtitle: 'Traditional Town Centre · Scenic Riverfront · 12m',
                  worldX: -17200,
                  worldZ: -7098,
                  description: 'Panoramic riverbank promenade overlooking the Steel Arch Bridge, Willow Sandbar Island, wooden tour boat & Historic Town Hall.',
                });
              }}
              className={`px-1 py-0.5 text-[7.5px] font-display font-bold cursor-pointer whitespace-nowrap ${
                mapScope === 'riverview' ? 'bg-emerald-300 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              RIVERVIEW
            </button>
            <button
              type="button"
              data-testid="map-scope-airport-btn"
              onClick={() => {
                setMapScope('airport');
                setSelectedCityPlace({
                  id: 'ap_departures_terminal_plaza',
                  name: 'UrbanVerse International Terminal Departures Plaza',
                  subtitle: 'International Terminal & ATC Overlook · 12m',
                  worldX: -17510,
                  worldZ: -2344,
                  description: 'Main departures curb overlooking the glass-curved International Terminal, 54m ATC Control Tower, jetways & dual runways.',
                });
              }}
              className={`px-1 py-0.5 text-[7.5px] font-display font-bold cursor-pointer whitespace-nowrap ${
                mapScope === 'airport' ? 'bg-amber-300 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              AIRPORT
            </button>
            <button
              type="button"
              data-testid="map-scope-westridge-btn"
              onClick={() => {
                setMapScope('westridge');
                setSelectedCityPlace({
                  id: 'wc_pacific_skywalk_overlook',
                  name: 'Westridge Pacific Skywalk & Basalt Arch Overlook',
                  subtitle: 'Coastal Cliff Rim · Lighthouse & Sea Arch · 46m',
                  worldX: -21510,
                  worldZ: -880,
                  description: 'Panoramic coastal cliff rim promenade overlooking the cantilevered glass Pacific Skywalk, Basalt Sea Arch, Lighthouse & sea stacks.',
                });
              }}
              className={`px-1 py-0.5 text-[7.5px] font-display font-bold cursor-pointer whitespace-nowrap ${
                mapScope === 'westridge' ? 'bg-orange-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              WESTRIDGE
            </button>
            <button
              type="button"
              data-testid="map-scope-oceanview-btn"
              onClick={() => {
                setMapScope('oceanview');
                setSelectedCityPlace({
                  id: 'ob_marina_boardwalk_promenade',
                  name: 'Oceanview Bay Marina & Pelican Isle Promenade',
                  subtitle: 'Bayfront Marina · Yachts & Water Taxi · 4m',
                  worldX: -19310,
                  worldZ: 5120,
                  description: 'Teak bayfront boardwalk overlooking the 4 floating marina piers, bobbing yachts, electric Bay Water Taxi & Pelican Isle.',
                });
              }}
              className={`px-1 py-0.5 text-[7.5px] font-display font-bold cursor-pointer whitespace-nowrap ${
                mapScope === 'oceanview' ? 'bg-cyan-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              OCEANVIEW
            </button>
            <button
              type="button"
              data-testid="map-scope-silver-sands-btn"
              onClick={() => {
                setMapScope('silver_sands');
                setSelectedCityPlace({
                  id: 'ss_ocean_pier_boardwalk',
                  name: 'Silver Sands 140m Ocean Pier & Beachfront Boardwalk',
                  subtitle: 'White-Sand Shoreline · Ocean Pier & Surf · 2.5m',
                  worldX: -10200,
                  worldZ: 9670,
                  description: 'Palm-lined wooden boardwalk overlooking the white-sand public beach, colorful umbrellas, lifeguard watchtowers & 140m Ocean Pier.',
                });
              }}
              className={`px-1 py-0.5 text-[7.5px] font-display font-bold cursor-pointer whitespace-nowrap ${
                mapScope === 'silver_sands' ? 'bg-sky-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              SILVERSANDS
            </button>
            <button
              type="button"
              data-testid="map-scope-dreamland-btn"
              onClick={() => {
                setMapScope('dreamland');
                setSelectedCityPlace({
                  id: 'dl_main_midway_plaza',
                  name: 'Dreamland Entertainment Midway & Observation Wheel',
                  subtitle: 'Main Amusement Park · Coaster & Aquaria · 12.0m',
                  worldX: -6600,
                  worldZ: 4600,
                  description: 'Neon-lit amusement park midway anchored by the 48m Dreamland SkyEye Observation Wheel, Dragonfire Steel Coaster & Aquaria Water Park.',
                });
              }}
              className={`px-1 py-0.5 text-[7.5px] font-display font-bold cursor-pointer whitespace-nowrap ${
                mapScope === 'dreamland' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              DREAMLAND
            </button>
            <button
              type="button"
              data-testid="map-scope-greenfield-btn"
              onClick={() => {
                setMapScope('greenfield');
                setSelectedCityPlace({
                  id: 'gf_country_market_crossroads',
                  name: 'Greenfield Farms Country Market & Rice Terraces',
                  subtitle: 'Rural Agricultural Heartland · 7.0m',
                  worldX: -3600,
                  worldZ: 6600,
                  description: 'Panoramic agricultural valley featuring golden wheat fields, grain silos, flooded rice paddies, mango orchards & the Country Market.',
                });
              }}
              className={`px-1 py-0.5 text-[7.5px] font-display font-bold cursor-pointer whitespace-nowrap ${
                mapScope === 'greenfield' ? 'bg-lime-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              GREENFIELD
            </button>
            <button
              type="button"
              data-testid="map-scope-port-royale-btn"
              onClick={() => {
                setMapScope('port_royale');
                setSelectedCityPlace({
                  id: 'pr_harbor_quay_plaza',
                  name: 'Port Royale Harbor Quay & Container Terminal',
                  subtitle: 'Commercial Seaport · Cranes, Rail & Ferry · 2.5m',
                  worldX: -100,
                  worldZ: 7400,
                  description: 'Major commercial shipping seaport with STS gantry cranes, TEU container yards, freight rail terminal, ocean vessels & passenger ferry dock.',
                });
              }}
              className={`px-1 py-0.5 text-[7.5px] font-display font-bold cursor-pointer whitespace-nowrap ${
                mapScope === 'port_royale' ? 'bg-sky-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              PORTROYALE
            </button>
            <button
              type="button"
              data-testid="map-scope-eastern-frontier-btn"
              onClick={() => {
                setMapScope('eastern_frontier');
                setSelectedCityPlace({
                  id: 'efr_frontier_main_street',
                  name: 'Eastern Frontier Main Street & Clearwater Valley',
                  subtitle: '12-District Rural Frontier · Sawmill, Streams & Outpost · 4.5m',
                  worldX: 420,
                  worldZ: 3600,
                  description: 'Complete rural-commercial frontier with Clearwater Stream watermill, Mirror Pond, timber sawmill, general store, diner, clinic & scenic lookout.',
                });
              }}
              className={`px-1 py-0.5 text-[7.5px] font-display font-bold cursor-pointer whitespace-nowrap ${
                mapScope === 'eastern_frontier' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              FRONTIER
            </button>
          </div>
          <div className="flex items-center justify-center gap-1 flex-nowrap">
            <span className="text-[10px] font-display font-bold text-white tracking-wide whitespace-nowrap max-w-[100px] truncate hidden 2xl:inline">
              {selectedCityPlace
                ? selectedCityPlace.name
                : selectedShowroom
                  ? selectedShowroom.name
                  : selectedProperty
                    ? selectedProperty.name
                    : selectedSpot.name}
            </span>
            <span className="text-[10px] font-mono-tabular text-sky-300 whitespace-nowrap">
              GPS {distKmLabel}
            </span>
            <button
              type="button"
              data-testid="toggle-highway-infra-btn"
              onClick={() => setShowHighwayInfra((v) => !v)}
              className={`px-1.5 py-0.5 rounded text-[9px] font-mono-tabular cursor-pointer whitespace-nowrap shrink-0 ${
                showHighwayInfra
                  ? 'bg-sky-600/85 text-white'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              HWY {showHighwayInfra ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              data-testid="toggle-rail-infra-btn"
              onClick={() => setShowRailLayer((v) => !v)}
              className={`px-1.5 py-0.5 rounded text-[9px] font-mono-tabular cursor-pointer whitespace-nowrap shrink-0 ${
                showRailLayer
                  ? 'bg-pink-600/85 text-white'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              RAIL {showRailLayer ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              data-testid="toggle-aviation-infra-btn"
              onClick={() => setShowAviationLayer((v) => !v)}
              className={`px-1.5 py-0.5 rounded text-[9px] font-mono-tabular cursor-pointer whitespace-nowrap shrink-0 ${
                showAviationLayer
                  ? 'bg-purple-600/85 text-white'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              AIR {showAviationLayer ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              data-testid="toggle-marine-infra-btn"
              onClick={() => setShowMarineLayer((v) => !v)}
              className={`px-1.5 py-0.5 rounded text-[9px] font-mono-tabular cursor-pointer whitespace-nowrap shrink-0 ${
                showMarineLayer
                  ? 'bg-cyan-600/85 text-white'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              SEA {showMarineLayer ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              data-testid="toggle-bus-infra-btn"
              onClick={() => setShowBusLayer((v) => !v)}
              className={`px-1.5 py-0.5 rounded text-[9px] font-mono-tabular cursor-pointer whitespace-nowrap shrink-0 ${
                showBusLayer
                  ? 'bg-amber-500 text-slate-950 font-bold'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              BUS {showBusLayer ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              data-testid="toggle-property-layer-btn"
              onClick={() => setShowPropertyLayer((v) => !v)}
              className={`hidden 2xl:inline-block px-1.5 py-0.5 rounded text-[9px] font-mono-tabular cursor-pointer whitespace-nowrap shrink-0 ${
                showPropertyLayer
                  ? 'bg-emerald-600/80 text-white'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              PROPS {showPropertyLayer ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              data-testid="toggle-minimap-mode-btn"
              onClick={() => toggleMinimapMode()}
              className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[9px] font-mono-tabular text-amber-300 cursor-pointer whitespace-nowrap shrink-0"
            >
              {minimapMode === 'north_up' ? 'N-UP' : 'HEAD-UP'}
            </button>
            <button
              type="button"
              data-testid="close-world-map-btn"
              onClick={() => setActiveModal('none')}
              className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-500 text-[9.5px] font-display font-bold text-white cursor-pointer whitespace-nowrap shrink-0"
            >
              CLOSE
            </button>
          </div>
        </div>

        {/* Bottom-Center Telemetry & Fast Travel / Property / Showroom Inspection Bar */}
        <div
          className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-30 w-[94%] sm:w-[76%] max-w-[620px] rounded-xl bg-[#070d1b]/94 border border-slate-700/85 px-3 py-1.5 shadow-2xl flex items-center justify-between gap-2"
          data-testid="gps-route-telemetry"
        >
          {selectedCityPlace ? (
            <>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-mono-tabular truncate">
                  <span className="font-display font-bold text-xs text-cyan-300 truncate">
                    {selectedCityPlace.name}
                  </span>
                  <span className="text-slate-500">·</span>
                  <span className="text-sky-300 shrink-0">{selectedCityPlace.subtitle}</span>
                </div>
                <div className="text-[10px] text-slate-300 truncate">
                  ({Math.round(selectedCityPlace.worldX)}m, {Math.round(selectedCityPlace.worldZ)}m) — {selectedCityPlace.description}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setGpsDestination({
                      x: selectedCityPlace.worldX,
                      y: 0,
                      z: selectedCityPlace.worldZ,
                    });
                    setActiveModal('none');
                  }}
                  className="px-2.5 py-1 rounded bg-violet-600 hover:bg-violet-500 text-[10px] font-display font-bold text-white cursor-pointer whitespace-nowrap"
                >
                  Set Pin
                </button>
                <button
                  type="button"
                  data-testid="map-fast-travel-btn"
                  onClick={() => fastTravelTo(selectedCityPlace.worldX, selectedCityPlace.worldZ, false)}
                  className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-[10px] font-display font-bold text-white cursor-pointer whitespace-nowrap"
                >
                  Fast Travel
                </button>
              </div>
            </>
          ) : selectedShowroom ? (
            <>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-mono-tabular truncate">
                  <span className="font-display font-bold text-xs text-cyan-300 truncate">
                    {selectedShowroom.name}
                  </span>
                  <span className="text-slate-500">·</span>
                  <span className="text-sky-300 shrink-0">{distKmLabel}</span>
                </div>
                <div className="text-[10px] text-slate-300 truncate">
                  {selectedShowroom.district} — {selectedShowroom.mapDescription}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setGpsDestination({
                      x: selectedShowroom.entranceX,
                      y: 0,
                      z: selectedShowroom.entranceZ,
                    });
                    setActiveModal('none');
                  }}
                  className="px-2.5 py-1 rounded bg-violet-600 hover:bg-violet-500 text-[10px] font-display font-bold text-white cursor-pointer whitespace-nowrap"
                >
                  Set Pin
                </button>
                <button
                  type="button"
                  data-testid="map-visit-showroom-btn"
                  onClick={() =>
                    fastTravelTo(selectedShowroom.entranceX, selectedShowroom.entranceZ, false)
                  }
                  className="px-2.5 py-1 rounded bg-cyan-500 hover:bg-cyan-400 text-[10px] font-display font-bold text-slate-950 cursor-pointer whitespace-nowrap"
                >
                  Visit Showroom
                </button>
              </div>
            </>
          ) : selectedProperty ? (
            <>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-mono-tabular truncate">
                  <span className="font-display font-bold text-xs text-emerald-300 truncate">
                    {selectedProperty.name}
                  </span>
                  <span className="text-slate-500">·</span>
                  <span className="text-amber-300 shrink-0">
                    ${selectedProperty.purchasePrice.toLocaleString()}
                  </span>
                  <span className="text-slate-500 hidden sm:inline">·</span>
                  <span className="text-sky-300 shrink-0 hidden sm:inline">
                    {selectedProperty.category}
                  </span>
                </div>
                <div className="text-[10px] text-slate-300 truncate">
                  ({selectedProperty.coordinates.x}m, {selectedProperty.coordinates.z}m) ·{' '}
                  {ownedPropertyIds.includes(selectedProperty.id)
                    ? preferredResidenceId === selectedProperty.id
                      ? 'PREFERRED RESIDENCE (OWNED)'
                      : 'OWNED PROPERTY'
                    : rentalAgreements[selectedProperty.id]?.active
                      ? 'ACTIVE RENTAL AGREEMENT'
                      : `FOR SALE · Rent $${selectedProperty.dailyBaseRent}/day`}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => visitPropertyForViewing(selectedProperty.id)}
                  className="px-2 py-1 rounded bg-sky-600 hover:bg-sky-500 text-[10px] font-display font-bold text-white cursor-pointer whitespace-nowrap"
                >
                  Visit & View
                </button>
                {(ownedPropertyIds.includes(selectedProperty.id) ||
                  rentalAgreements[selectedProperty.id]?.role === 'player_is_tenant') && (
                  <button
                    type="button"
                    onClick={() => enterOwnedResidence(selectedProperty.id)}
                    className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-[10px] font-display font-bold text-white cursor-pointer whitespace-nowrap"
                  >
                    Enter
                  </button>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-mono-tabular truncate">
                  <span className="font-display font-bold text-xs text-white truncate">
                    {selectedSpot.name}
                  </span>
                  <span className="text-slate-500">·</span>
                  <span className="text-sky-300 shrink-0">{distKmLabel}</span>
                  <span className="text-slate-500 hidden sm:inline">·</span>
                  <span className="text-emerald-300 shrink-0 hidden sm:inline">
                    Elev {selectedSpot.elevationMeters}m
                  </span>
                </div>
                <div className="text-[10px] text-slate-300 truncate">
                  {celesteBriefing ||
                    `(${selectedSpot.worldX}m, ${selectedSpot.worldZ}m) — ${selectedSpot.description}`}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {gpsDestination && (
                  <button
                    type="button"
                    onClick={() => setGpsDestination(null)}
                    className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-display font-semibold text-slate-200 cursor-pointer whitespace-nowrap"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleAskCeleste}
                  disabled={loadingBriefing}
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[10px] font-display font-semibold text-sky-300 cursor-pointer whitespace-nowrap"
                >
                  {loadingBriefing ? '...' : 'Route Info'}
                </button>
                <button
                  type="button"
                  data-testid="set-map-waypoint-btn"
                  onClick={() => {
                    setGpsDestination({
                      x: selectedSpot.worldX,
                      y: selectedSpot.elevationMeters,
                      z: selectedSpot.worldZ,
                    });
                    setActiveModal('none');
                  }}
                  className="px-2.5 py-1 rounded bg-violet-600 hover:bg-violet-500 text-[10px] font-display font-bold text-white cursor-pointer whitespace-nowrap"
                >
                  Set Pin
                </button>
                <button
                  type="button"
                  data-testid="map-fast-travel-btn"
                  onClick={() => fastTravelTo(selectedSpot.worldX, selectedSpot.worldZ, false)}
                  className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-[10px] font-display font-bold text-white cursor-pointer whitespace-nowrap"
                >
                  Fast Travel
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Right Desktop Sidebar: Legend Filter Panel & Zoom Controls (never obscures island coastlines!) */}
      <div className="hidden lg:flex flex-col items-end justify-between absolute right-4 top-4 bottom-4 w-[180px] z-30 pointer-events-auto">
        <div className="w-full rounded-xl bg-[#070d1b]/94 border border-slate-600/70 px-3 py-2.5 shadow-2xl">
          <div className="flex items-center justify-between border-b border-slate-700/70 pb-1.5 mb-1.5">
            <span className="font-display font-extrabold text-[10.5px] tracking-widest text-white uppercase">
              LEGEND · N ↑
            </span>
            {activeLegendFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setActiveLegendFilter('all')}
                className="text-[9.5px] font-mono-tabular text-sky-400 hover:text-sky-300 cursor-pointer"
              >
                All
              </button>
            )}
          </div>
          <div className="flex flex-col gap-0.5">
            {LEGEND_ITEMS.map((item) => {
              const active = activeLegendFilter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    setActiveLegendFilter((prev) => (prev === item.id ? 'all' : item.id))
                  }
                  className={`flex items-center gap-2 px-1.5 py-1 rounded text-left text-[10.5px] leading-tight transition-colors cursor-pointer ${
                    active
                      ? 'bg-violet-600/55 text-white font-semibold'
                      : 'text-slate-100 hover:bg-slate-800/80'
                  }`}
                >
                  <span className={`w-3.5 text-center text-[11px] shrink-0 ${item.dotColor}`}>
                    {item.symbol}
                  </span>
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-2.5 pt-2 border-t border-slate-700/60 space-y-1 text-[9.5px] font-mono-tabular text-slate-300">
            <div className="flex items-center gap-1.5">
              <span className="inline-block w-3 h-0.5 bg-slate-100" />
              <span>Highway / Main Road</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="inline-block w-3 h-0.5 bg-amber-400" />
              <span>Railway Line</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="inline-block w-3 h-0.5 bg-sky-400" />
              <span>Bridge Crossing</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="inline-block w-3 h-0.5 bg-orange-400" />
              <span>Mountain Tunnel</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="inline-block w-3 h-0.5 border-b border-dashed border-yellow-400" />
              <span>Region Boundary</span>
            </div>
          </div>
        </div>

        {/* Zoom Controls */}
        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            data-testid="map-zoom-in-btn"
            onClick={() => setZoom((z) => Math.min(2.6, Number((z + 0.3).toFixed(2))))}
            aria-label="Zoom In"
            className="w-9 h-9 rounded-lg bg-[#070d1b]/95 hover:bg-slate-800 border border-slate-700 text-white font-mono-tabular font-bold text-base shadow-lg cursor-pointer"
          >
            +
          </button>
          <button
            type="button"
            data-testid="map-zoom-out-btn"
            onClick={() =>
              setZoom((z) => {
                const next = Math.max(1, Number((z - 0.3).toFixed(2)));
                if (next <= 1) setPan({ x: 0, y: 0 });
                return next;
              })
            }
            aria-label="Zoom Out"
            className="w-9 h-9 rounded-lg bg-[#070d1b]/95 hover:bg-slate-800 border border-slate-700 text-white font-mono-tabular font-bold text-base shadow-lg cursor-pointer"
          >
            −
          </button>
        </div>
      </div>
    </div>
  );
};
