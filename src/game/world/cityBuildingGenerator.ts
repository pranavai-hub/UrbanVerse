import { BoundingBox2D } from '../../types/game';
import { VICE_BAY_BUILDINGS } from './cities/worldData';
import { getViceBayDistrict18At } from './viceBayDistricts';
import { groundHeightAt } from '../physics/collision';

export type GeneratedBuildingArchetype =
  | 'skyscraper'
  | 'corporate_slab'
  | 'apartment_midrise'
  | 'suburban_house'
  | 'luxury_villa'
  | 'industrial_warehouse'
  | 'retail_arcade'
  | 'tech_campus';

export interface CityBuildingInstance extends BoundingBox2D {
  cx: number;
  cz: number;
  width: number;
  depth: number;
  groundY: number;
  styleIndex: 0 | 1 | 2 | 3;
  archetype: GeneratedBuildingArchetype;
  tintHex: number;
  roofHex: number;
  hasPodium: boolean;
  hasSetback: boolean;
  setbackRatio: number;
  hasPitchedRoof: boolean;
  hasHvacRoof: boolean;
  hasCrown: boolean;
  hasSpire: boolean;
  districtTag: string;
}

export interface OuterAvenueStrip {
  cx: number;
  cz: number;
  width: number;
  depth: number;
}

export const CITY_GRID_CELL_SIZE = 24;
export const MINIMUM_REQUIRED_CITY_BUILDINGS = 5000;

const TINT_PALETTES: Record<0 | 1 | 2 | 3, number[]> = {
  // Style 0: Sleek coastal glass & steel corporate towers + tech R&D
  0: [0xdbeafe, 0xcbd5e1, 0xe0f2fe, 0x94a3b8, 0xbae6fd],
  // Style 1: Warm sandstone, terracotta, limestone commercial & hospitality mid-rises
  1: [0xfef3c7, 0xe2e8f0, 0xfde68a, 0xd6d3d1, 0xfed7aa],
  // Style 2: Coastal residential pastel stucco, coral, sage & warm brick
  2: [0xf1f5f9, 0xfed7aa, 0xe0e7ff, 0xd1d5db, 0xdcfce7],
  // Style 3: Industrial brick, corrugated steel & harbour logistics concrete
  3: [0xcbd5e1, 0xa8a29e, 0xd4d4d8, 0x9ca3af, 0x94a3b8],
};

function deterministicHash(ix: number, iz: number): number {
  let n = Math.imul(ix + 1021, 374761393) + Math.imul(iz + 2039, 668265263);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function getRenderedGroundElevation(x: number, z: number): number {
  if (x >= -137 && x <= -95 && z >= -130.5 && z <= -5.5) {
    return 3.8; // highlandUpperRidge top
  }
  if (x >= -136 && x <= -60 && z >= -140 && z <= 10) {
    return 1.38; // highlandPlateau top
  }
  if (x >= -134 && x <= -60 && z >= 12.5 && z <= 117.5) {
    return 0.87; // sunridgeTerrace top
  }
  if (Math.hypot(x, z) > 145) {
    return Math.max(0, groundHeightAt(x, z));
  }
  return 0;
}

/**
 * Checks whether a candidate building plot overlaps any paved Vice Bay avenue, railway, beach,
 * park, lake, spawn zone, or existing functional landmark building (with generous clearance).
 */
export function isExcludedCityLot(
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number
): boolean {
  const cx = (minX + maxX) * 0.5;
  const cz = (minZ + maxZ) * 0.5;

  // Keep coastal beachfront, Ferris wheel, marina pier & ocean 100% open
  if (maxX >= 37.5) return true;

  // Ocean Drive (X = 0) & sidewalks
  if (maxX >= -13.0 && minX <= 13.0) return true;

  // West Coastal Route 1 Highway (X = -60) & Timberline Tunnel corridor
  if (maxX >= -70.5 && minX <= -49.5) return true;

  // Urbanverse Express Railway corridor (X = 32 / 44.5)
  if (maxX >= 28.5 && minX <= 35.5) return true;

  // Core Vice Bay East-West Boulevards (including Phase 11 Harbour Blvd Z=120 & South Marina Way Z=152)
  for (const roadZ of [-105, -80, -40, 0, 40, 80, 120, 152]) {
    if (maxZ >= roadZ - 9.2 && minZ <= roadZ + 9.2) {
      if (roadZ === -80 || roadZ === 0 || roadZ === 80 || roadZ === 120) return true;
      if (maxX >= -145 && minX <= 46) return true;
    }
  }

  // Major Outer N-S Arterial Highways every ~120m across expanded inland city
  for (const hwyX of [-180, -300, -420]) {
    if (maxX >= hwyX - 6.5 && minX <= hwyX + 6.5) return true;
  }

  // Major Outer E-W Arterial Boulevards across expanded metropolis
  for (const hwyZ of [-220, -340, 200, 320]) {
    if (maxZ >= hwyZ - 6.5 && minZ <= hwyZ + 6.5) return true;
  }

  // Bayview Botanical Park (SE Core Block)
  if (maxX >= 10 && minX <= 44 && maxZ >= 6 && minZ <= 38) return true;

  // Ocean Drive Fuel & EV Charging Station
  if (maxX >= -19.5 && minX <= -3.5 && maxZ >= 15.5 && minZ <= 32.5) return true;

  // Northpoint Mirror Lake (X = -98, Z = -92, radius 19m)
  if (Math.hypot(cx - -98, cz - -92) < 19.5) return true;

  // Lakewood Region Lake Basin, Stone Bridge, Red Barn & Grain Silos
  if (maxX >= -62 && minX <= -2 && maxZ >= 45 && minZ <= 99) return true;

  // Keep Emerald Ridge Pine Grove scenic clearing unobstructed
  if (maxX >= -91 && minX <= -63 && maxZ >= -75 && minZ <= -13) return true;

  // Keep Vice Bay Core & Phase 11 Civic/Entertainment Promenade Blocks clear of procedural infill
  if (maxX >= -60 && minX <= 40 && maxZ >= -98 && minZ <= 158) return true;

  // Clearance around all enterable landmarks (original 16 + 6 new Phase 11 Vice Bay landmarks)
  const buffer = 4.2;
  for (const b of VICE_BAY_BUILDINGS) {
    if (
      maxX >= b.minX - buffer &&
      minX <= b.maxX + buffer &&
      maxZ >= b.minZ - buffer &&
      minZ <= b.maxZ + buffer
    ) {
      return true;
    }
  }

  return false;
}

function classifyDistrictAndArchetype(
  cx: number,
  cz: number,
  h1: number,
  h2: number
): {
  height: number;
  styleIndex: 0 | 1 | 2 | 3;
  archetype: GeneratedBuildingArchetype;
  districtTag: string;
  region: 'vice_bay' | 'metrovale' | 'sunridge' | 'northpoint';
  roofHex: number;
} {
  const dist18 = getViceBayDistrict18At(cx, cz);
  const distFromCore = Math.hypot(cx + 35, cz);

  // Inner CBD / Metrovale Approach High-Rise Financial Skyline
  if (cz < -90 && cx > -220) {
    const isHighrise = h1 > 0.25;
    return {
      height: Math.round(20 + h1 * 52),
      styleIndex: h2 < 0.55 ? 0 : 1,
      archetype: isHighrise ? 'skyscraper' : 'corporate_slab',
      districtTag: cx > -100 ? 'Metrovale Business District' : 'Financial District',
      region: 'metrovale',
      roofHex: 0x0f172a,
    };
  }

  // Vice Bay 18-District Specialized Architecture
  if (dist18) {
    switch (dist18.archetype) {
      case 'industrial_warehouse':
      case 'harbour_logistics':
        return {
          height: Math.round(8 + h1 * 9),
          styleIndex: 3,
          archetype: 'industrial_warehouse',
          districtTag: dist18.name,
          region: 'vice_bay',
          roofHex: 0x475569,
        };
      case 'suburban_house':
        return {
          height: Math.round(7 + h1 * 4.5),
          styleIndex: h2 < 0.7 ? 2 : 1,
          archetype: 'suburban_house',
          districtTag: dist18.name,
          region: 'vice_bay',
          roofHex: h2 < 0.4 ? 0x7c2d12 : 0x334155,
        };
      case 'luxury_villa':
        return {
          height: Math.round(8 + h1 * 9),
          styleIndex: h2 < 0.6 ? 1 : 2,
          archetype: h1 > 0.75 ? 'apartment_midrise' : 'luxury_villa',
          districtTag: dist18.name,
          region: 'sunridge',
          roofHex: 0x9a3412,
        };
      case 'apartment_midrise':
        return {
          height: Math.round(13 + h1 * 21),
          styleIndex: h2 < 0.5 ? 2 : 1,
          archetype: 'apartment_midrise',
          districtTag: dist18.name,
          region: 'vice_bay',
          roofHex: 0x334155,
        };
      case 'tech_campus':
        return {
          height: Math.round(14 + h1 * 24),
          styleIndex: 0,
          archetype: 'tech_campus',
          districtTag: dist18.name,
          region: 'vice_bay',
          roofHex: 0x0f172a,
        };
      case 'skyscraper':
      case 'corporate_tower':
        return {
          height: Math.round(22 + h1 * 48),
          styleIndex: h2 < 0.65 ? 0 : 1,
          archetype: 'skyscraper',
          districtTag: dist18.name,
          region: 'vice_bay',
          roofHex: 0x1e293b,
        };
      case 'retail_mall':
      case 'commercial_arcade':
      case 'entertainment_venue':
      case 'bistro_cafe':
        return {
          height: Math.round(10 + h1 * 18),
          styleIndex: h2 < 0.6 ? 1 : 0,
          archetype: 'retail_arcade',
          districtTag: dist18.name,
          region: 'vice_bay',
          roofHex: 0x1e293b,
        };
      default:
        break;
    }
  }

  // Inner Vice Bay Downtown Perimeter Towers fallback
  if (distFromCore < 200 && cz > -130 && cz < 185) {
    return {
      height: Math.round(16 + h1 * 44),
      styleIndex: h2 < 0.5 ? 0 : 1,
      archetype: h1 > 0.4 ? 'skyscraper' : 'corporate_slab',
      districtTag: 'Vice Bay Downtown Perimeter',
      region: 'vice_bay',
      roofHex: 0x1e293b,
    };
  }

  return {
    height: Math.round(8 + h1 * 18),
    styleIndex: h2 < 0.35 ? 1 : 2,
    archetype: cz < 0 ? 'tech_campus' : 'apartment_midrise',
    districtTag: cz < 0 ? 'Northpoint Metro Sector' : 'Vice Bay Outer Suburbs',
    region: cz < 0 ? 'northpoint' : 'vice_bay',
    roofHex: 0x334155,
  };
}

interface GeneratedCityData {
  buildings: CityBuildingInstance[];
  avenues: OuterAvenueStrip[];
  spatialGrid: Map<string, CityBuildingInstance[]>;
}

function buildGeneratedCityData(): GeneratedCityData {
  const buildings: CityBuildingInstance[] = [];
  const avenues: OuterAvenueStrip[] = [];
  const spatialGrid = new Map<string, CityBuildingInstance[]>();

  const registerInGrid = (b: CityBuildingInstance) => {
    const minCellX = Math.floor(b.minX / CITY_GRID_CELL_SIZE);
    const maxCellX = Math.floor(b.maxX / CITY_GRID_CELL_SIZE);
    const minCellZ = Math.floor(b.minZ / CITY_GRID_CELL_SIZE);
    const maxCellZ = Math.floor(b.maxZ / CITY_GRID_CELL_SIZE);
    for (let gx = minCellX; gx <= maxCellX; gx++) {
      for (let gz = minCellZ; gz <= maxCellZ; gz++) {
        const key = `${gx},${gz}`;
        let bucket = spatialGrid.get(key);
        if (!bucket) {
          bucket = [];
          spatialGrid.set(key, bucket);
        }
        bucket.push(b);
      }
    }
  };

  // Structured urban city blocks with variable merged footprints (6.2m base lot pitch + 6.4m local streets)
  const lotPitch = 6.2;
  const localStreetGap = 6.4;
  const minXStart = -562;
  const maxXEnd = 36;
  const minZStart = -516;
  const maxZEnd = 458;

  const colCenters: number[] = [];
  const colBlockSlotAt: number[] = [];
  let curX = minXStart;
  let colBlockSlot = 0;
  while (curX <= maxXEnd) {
    colCenters.push(curX);
    colBlockSlotAt.push(colBlockSlot);
    colBlockSlot++;
    if (colBlockSlot === 6) {
      avenues.push({
        cx: curX + lotPitch * 0.5 + localStreetGap * 0.5,
        cz: (minZStart + maxZEnd) * 0.5,
        width: localStreetGap - 0.6,
        depth: maxZEnd - minZStart + 16,
      });
      curX += lotPitch + localStreetGap;
      colBlockSlot = 0;
    } else {
      curX += lotPitch;
    }
  }

  const rowCenters: number[] = [];
  const rowBlockSlotAt: number[] = [];
  let curZ = minZStart;
  let rowBlockSlot = 0;
  while (curZ <= maxZEnd) {
    rowCenters.push(curZ);
    rowBlockSlotAt.push(rowBlockSlot);
    rowBlockSlot++;
    if (rowBlockSlot === 6) {
      avenues.push({
        cx: (minXStart + maxXEnd) * 0.5,
        cz: curZ + lotPitch * 0.5 + localStreetGap * 0.5,
        width: maxXEnd - minXStart + 16,
        depth: localStreetGap - 0.6,
      });
      curZ += lotPitch + localStreetGap;
      rowBlockSlot = 0;
    } else {
      curZ += lotPitch;
    }
  }

  const consumed = new Uint8Array(rowCenters.length * colCenters.length);
  let seq = 0;

  for (let ri = 0; ri < rowCenters.length; ri++) {
    for (let ci = 0; ci < colCenters.length; ci++) {
      const cellIdx = ri * colCenters.length + ci;
      if (consumed[cellIdx]) continue;

      const baseCx = colCenters[ci];
      const baseCz = rowCenters[ri];
      const h1 = deterministicHash(ci, ri);
      const h2 = deterministicHash(ci * 3 + 17, ri * 5 + 31);
      const h3 = deterministicHash(ci * 7 + 53, ri * 11 + 79);

      // Pocket plazas / landscaped courtyards (~2.5% of lots)
      if (h3 > 0.975) continue;

      const info = classifyDistrictAndArchetype(baseCx, baseCz, h1, h2);

      // Merge adjacent parcels inside the same 6x6 block for realistic wide skyscrapers, warehouses & campuses
      // while keeping dense neighborhood parcels so total world count remains > 5,400!
      const canMergeX =
        ci + 1 < colCenters.length &&
        colBlockSlotAt[ci] < 5 &&
        !consumed[ri * colCenters.length + (ci + 1)];
      const canMergeZ =
        ri + 1 < rowCenters.length &&
        rowBlockSlotAt[ri] < 5 &&
        !consumed[(ri + 1) * colCenters.length + ci];
      const canMerge2x2 =
        canMergeX &&
        canMergeZ &&
        !consumed[(ri + 1) * colCenters.length + (ci + 1)];

      let mergeX = false;
      let mergeZ = false;
      if (
        (info.archetype === 'industrial_warehouse' ||
          info.archetype === 'skyscraper' ||
          info.archetype === 'tech_campus') &&
        canMerge2x2 &&
        h3 > 0.68
      ) {
        mergeX = true;
        mergeZ = true;
      } else if (
        (info.archetype === 'apartment_midrise' ||
          info.archetype === 'corporate_slab' ||
          info.archetype === 'retail_arcade') &&
        canMergeX &&
        h3 > 0.64
      ) {
        mergeX = true;
      } else if (info.archetype === 'luxury_villa' && canMergeZ && h3 > 0.72) {
        mergeZ = true;
      }

      const cx = mergeX ? (colCenters[ci] + colCenters[ci + 1]) * 0.5 : baseCx;
      const cz = mergeZ ? (rowCenters[ri] + rowCenters[ri + 1]) * 0.5 : baseCz;
      const width = Number(
        (mergeX ? 10.4 + h1 * 1.3 : 4.35 + h1 * 1.45).toFixed(2)
      );
      const depth = Number(
        (mergeZ ? 10.4 + h2 * 1.3 : 4.35 + h2 * 1.45).toFixed(2)
      );
      const minX = cx - width * 0.5;
      const maxX = cx + width * 0.5;
      const minZ = cz - depth * 0.5;
      const maxZ = cz + depth * 0.5;

      if (isExcludedCityLot(minX, maxX, minZ, maxZ)) continue;

      if (mergeX) consumed[ri * colCenters.length + (ci + 1)] = 1;
      if (mergeZ) consumed[(ri + 1) * colCenters.length + ci] = 1;
      if (mergeX && mergeZ) consumed[(ri + 1) * colCenters.length + (ci + 1)] = 1;

      const groundY = getRenderedGroundElevation(cx, cz);
      const palette = TINT_PALETTES[info.styleIndex];
      const tintHex = palette[Math.floor(h3 * palette.length) % palette.length];

      const hasPitchedRoof =
        info.archetype === 'suburban_house' ||
        (info.archetype === 'luxury_villa' && info.height <= 14);
      const hasSetback =
        !hasPitchedRoof &&
        (info.archetype === 'skyscraper' ||
          info.archetype === 'tech_campus' ||
          info.height >= 26);
      const hasPodium =
        info.archetype === 'skyscraper' ||
        info.archetype === 'corporate_slab' ||
        info.archetype === 'retail_arcade' ||
        info.archetype === 'apartment_midrise';
      const hasHvacRoof =
        !hasPitchedRoof &&
        (info.archetype === 'industrial_warehouse' ||
          info.archetype === 'apartment_midrise' ||
          info.archetype === 'retail_arcade' ||
          info.archetype === 'tech_campus');

      seq++;
      const b: CityBuildingInstance = {
        id: `city_bldg_${String(seq).padStart(4, '0')}`,
        name: `${info.districtTag} #${seq}`,
        purpose:
          info.styleIndex === 0
            ? 'Corporate Office'
            : info.styleIndex === 1
            ? 'Shopping Mall'
            : info.styleIndex === 2
            ? 'Residential Lofts'
            : 'Trade Center',
        region: info.region,
        minX,
        maxX,
        minZ,
        maxZ,
        cx,
        cz,
        width,
        depth,
        height: info.height,
        groundY,
        styleIndex: info.styleIndex,
        archetype: info.archetype,
        tintHex,
        roofHex: info.roofHex,
        hasPodium,
        hasSetback,
        setbackRatio: hasSetback ? Number((0.68 + h2 * 0.14).toFixed(2)) : 1,
        hasPitchedRoof,
        hasHvacRoof,
        hasCrown: !hasPitchedRoof && info.height >= 22,
        hasSpire: info.archetype === 'skyscraper' && info.height >= 44 && h3 > 0.55,
        districtTag: info.districtTag,
        enterable: false,
        initiallyUnlocked: true,
      };

      buildings.push(b);
      registerInGrid(b);
    }
  }

  return { buildings, avenues, spatialGrid };
}

const CITY_DATA = buildGeneratedCityData();

export const GENERATED_CITY_BUILDINGS: CityBuildingInstance[] = CITY_DATA.buildings;
export const OUTER_CITY_AVENUES: OuterAvenueStrip[] = CITY_DATA.avenues;
export const TOTAL_WORLD_BUILDINGS_COUNT = VICE_BAY_BUILDINGS.length + GENERATED_CITY_BUILDINGS.length;

/**
 * O(1) Spatial Grid Query returning only generated city buildings within `radius` metres of `(x, z)`
 * so character physics, vehicle physics, and camera wall-occlusion stay sub-millisecond across 5,000+ buildings.
 */
export function queryNearbyCityBuildings(x: number, z: number, radius = 32): BoundingBox2D[] {
  const minCellX = Math.floor((x - radius) / CITY_GRID_CELL_SIZE);
  const maxCellX = Math.floor((x + radius) / CITY_GRID_CELL_SIZE);
  const minCellZ = Math.floor((z - radius) / CITY_GRID_CELL_SIZE);
  const maxCellZ = Math.floor((z + radius) / CITY_GRID_CELL_SIZE);

  const results: BoundingBox2D[] = [];
  const seen = new Set<string>();

  for (let gx = minCellX; gx <= maxCellX; gx++) {
    for (let gz = minCellZ; gz <= maxCellZ; gz++) {
      const bucket = CITY_DATA.spatialGrid.get(`${gx},${gz}`);
      if (!bucket) continue;
      for (let i = 0; i < bucket.length; i++) {
        const b = bucket[i];
        if (!seen.has(b.id)) {
          seen.add(b.id);
          results.push(b);
        }
      }
    }
  }
  return results;
}
