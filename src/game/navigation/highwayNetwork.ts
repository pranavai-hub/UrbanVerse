import { sampleBiomeAndHeight } from '../world/islandGeography';
import { ROAD_GRAPH_NODES } from './GPSManager';
import type { ViceBayInteractable } from '../world/viceBayInteractions';

export type HighwayInterchangeStyle = 'stack' | 'cloverleaf' | 'diamond' | 'trumpet';

export interface IslandExpresswayCorridor {
  id: string;
  routeCode: string;
  name: string;
  speedLimitKmh: number;
  lanes: number;
  hasMedianBarrier: boolean;
  hasGuardrails: boolean;
  segmentIds: string[];
  description: string;
}

export interface HighwayInterchangeSpec {
  id: string;
  exitNumber: string;
  name: string;
  style: HighwayInterchangeStyle;
  corridorId: string;
  x: number;
  z: number;
  radiusM: number;
  yawRad: number;
  destinationLine1: string;
  destinationLine2: string;
  connectedNodeIds: string[];
}

export interface HighwayTollPlazaSpec {
  id: string;
  name: string;
  corridorId: string;
  x: number;
  z: number;
  yawRad: number;
  lanes: number;
  tollFeeUsd: number;
  etcExpressLanes: number;
}

export interface HighwayServicePlazaSpec {
  id: string;
  name: string;
  corridorId: string;
  x: number;
  z: number;
  y: number;
  yawRad: number;
  hasFuelStation: boolean;
  hasEvCharger: boolean;
  hasRestLounge: boolean;
  hasRepairBay: boolean;
  amenitiesLabel: string;
}

export const ISLAND_EXPRESSWAY_CORRIDORS: IslandExpresswayCorridor[] = [
  {
    id: 'i95_northern',
    routeCode: 'I-95',
    name: 'I-95 Northern Express',
    speedLimitKmh: 120,
    lanes: 4,
    hasMedianBarrier: true,
    hasGuardrails: true,
    segmentIds: ['mv_north_hub__hwy_ironridge', 'hwy_ironridge__hwy_metrovale'],
    description: 'Primary divided 4-lane spine linking Vice Bay North, Ironridge Freight District, and Metrovale City.',
  },
  {
    id: 'ti_airport_freeway',
    routeCode: 'E-1',
    name: 'Trans-Island Airport Freeway',
    speedLimitKmh: 120,
    lanes: 4,
    hasMedianBarrier: true,
    hasGuardrails: true,
    segmentIds: [
      'vb_west_central__hwy_vb_west_gate',
      'hwy_vb_west_gate__hwy_airport_river_e',
      'hwy_airport_river_w__hwy_airport',
    ],
    description: 'High-speed cross-island expressway connecting Vice Bay West Gate directly to Urbanverse International Airport.',
  },
  {
    id: 'central_continental',
    routeCode: 'E-2',
    name: 'Central Continental Corridor',
    speedLimitKmh: 120,
    lanes: 4,
    hasMedianBarrier: true,
    hasGuardrails: true,
    segmentIds: ['hwy_airport__hwy_redwood_bridge', 'hwy_sr_hub__hwy_west_horizon'],
    description: 'Trans-continental divided highway bridging central valleys from the Airport to West Horizon Airfield.',
  },
  {
    id: 'west_horizon_express',
    routeCode: 'E-3',
    name: 'West Horizon Express',
    speedLimitKmh: 120,
    lanes: 4,
    hasMedianBarrier: true,
    hasGuardrails: true,
    segmentIds: [
      'hwy_westridge__hwy_westridge_river_e',
      'hwy_westridge_river_w__hwy_sr_hub',
      'hwy_airport__hwy_sunridge',
    ],
    description: 'Western ridge and central valley express linking Westridge Cliffs, Airport Hub, and Sunridge Hills.',
  },
  {
    id: 'south_cross_parkway',
    routeCode: 'E-4',
    name: 'Southern Cross-Island Parkway',
    speedLimitKmh: 120,
    lanes: 4,
    hasMedianBarrier: true,
    hasGuardrails: true,
    segmentIds: [
      'hwy_vb_west_gate__hwy_dreamland_lake_n',
      'hwy_dreamland_lake_s__hwy_dreamland',
      'hwy_vb_west_gate__hwy_ironridge',
    ],
    description: 'Divided commuter & tourism freeway tying Vice Bay West Gate to Dreamland Entertainment and Ironridge.',
  },
  {
    id: 'south_pastoral_express',
    routeCode: 'E-5',
    name: 'Southern Pastoral–Coast Express',
    speedLimitKmh: 120,
    lanes: 4,
    hasMedianBarrier: true,
    hasGuardrails: true,
    segmentIds: ['hwy_lw_hub__hwy_silver_sands'],
    description: 'Fast southern rural-to-coast expressway connecting Golden Plains Ranches with Silver Sands Beach.',
  },
  {
    id: 'ne_horizon_coastal',
    routeCode: 'E-6',
    name: 'Northeast Horizon Coastal Highway',
    speedLimitKmh: 120,
    lanes: 4,
    hasMedianBarrier: true,
    hasGuardrails: true,
    segmentIds: ['hwy_paradise__hwy_ef_hub'],
    description: 'Northeastern shoreline expressway running from Paradise Beach Resort Bay to Azure Lagoon Cove.',
  },
  {
    id: 'western_coastal_express',
    routeCode: 'E-7',
    name: 'Western Coastal Express',
    speedLimitKmh: 120,
    lanes: 4,
    hasMedianBarrier: true,
    hasGuardrails: true,
    segmentIds: ['hwy_clearwater_fjord__hwy_west_horizon'],
    description: 'High-speed northwestern timber and maritime corridor linking Clearwater Fjord Port and West Horizon.',
  },
  {
    id: 'vb_south_cape',
    routeCode: 'E-8',
    name: 'Vice Bay South Cape Highway',
    speedLimitKmh: 120,
    lanes: 4,
    hasMedianBarrier: true,
    hasGuardrails: true,
    segmentIds: ['hwy_eastern_frontier__vb_harbour_south'],
    description: 'Southeastern cape express link connecting Eastern Frontier Peninsula with Vice Bay Harbour South.',
  },
  {
    id: 'nw_aviation_express',
    routeCode: 'E-9',
    name: 'Northwest Aviation Expressway',
    speedLimitKmh: 120,
    lanes: 4,
    hasMedianBarrier: true,
    hasGuardrails: true,
    segmentIds: [
      'hwy_riverview__hwy_airport',
      'hwy_riverview__hwy_redwood',
      'hwy_vb_west_gate__hwy_turnpike_north',
      'hwy_turnpike_north__hwy_zenith_bridge',
    ],
    description: 'Northwestern express corridor serving Riverview Town, Urbanverse Airport, Redwood Sanctuary, and Zenith.',
  },
];

function nodeCoord(id: string): { x: number; z: number } {
  const n = ROAD_GRAPH_NODES.find((item) => item.id === id);
  return n ? { x: n.x, z: n.z } : { x: 0, z: 0 };
}

function yawBetween(ax: number, az: number, bx: number, bz: number): number {
  return Math.atan2(bx - ax, bz - az);
}

export const HIGHWAY_INTERCHANGES: HighwayInterchangeSpec[] = [
  {
    id: 'ic_vb_west_gate',
    exitNumber: 'EXIT 1',
    name: 'Vice Bay West Gate Stack Interchange',
    style: 'stack',
    corridorId: 'ti_airport_freeway',
    x: -1600,
    z: -1200,
    radiusM: 125,
    yawRad: yawBetween(-60, 0, -1600, -1200),
    destinationLine1: 'E-1 AIRPORT WEST · Z-LAKE',
    destinationLine2: 'I-95 IRONRIDGE · E-4 DREAMLAND',
    connectedNodeIds: ['vb_west_central', 'hwy_ironridge', 'hwy_dreamland', 'hwy_zenith_bridge', 'hwy_airport'],
  },
  {
    id: 'ic_ironridge_freight',
    exitNumber: 'EXIT 4',
    name: 'Ironridge Freight Diamond Interchange',
    style: 'diamond',
    corridorId: 'i95_northern',
    x: -1100,
    z: -3300,
    radiusM: 95,
    yawRad: yawBetween(0, -105, -1100, -3300),
    destinationLine1: 'I-95 METROVALE NORTH',
    destinationLine2: 'IRONRIDGE INDUSTRIAL DISTRICTS',
    connectedNodeIds: ['mv_north_hub', 'hwy_metrovale', 'hwy_vb_west_gate', 'ir_jct_central_spine'],
  },
  {
    id: 'ic_metrovale_orbital',
    exitNumber: 'EXIT 7',
    name: 'Metrovale Sovereign Cloverleaf',
    style: 'cloverleaf',
    corridorId: 'i95_northern',
    x: -2400,
    z: -5400,
    radiusM: 118,
    yawRad: yawBetween(-1100, -3300, -2400, -5400),
    destinationLine1: 'METROVALE DOWNTOWN',
    destinationLine2: 'PARADISE COAST · EVERGREEN',
    connectedNodeIds: ['hwy_ironridge', 'hwy_paradise', 'hwy_evergreen', 'mv_city_roundabout_north'],
  },
  {
    id: 'ic_paradise_ne',
    exitNumber: 'EXIT 12',
    name: 'Paradise Horizon Trumpet Interchange',
    style: 'trumpet',
    corridorId: 'ne_horizon_coastal',
    x: -1550,
    z: -7500,
    radiusM: 92,
    yawRad: yawBetween(-1550, -7500, -11500, -13500),
    destinationLine1: 'E-6 AZURE LAGOON COAST',
    destinationLine2: 'PARADISE RESORT & MARINA',
    connectedNodeIds: ['hwy_metrovale', 'hwy_ef_hub', 'hwy_evergreen', 'pb_jct_central_blvd'],
  },
  {
    id: 'ic_airport_hub',
    exitNumber: 'EXIT 18',
    name: 'Urbanverse Airport Tri-Express Stack',
    style: 'stack',
    corridorId: 'ti_airport_freeway',
    x: -17400,
    z: -2400,
    radiusM: 132,
    yawRad: yawBetween(-1600, -1200, -17400, -2400),
    destinationLine1: 'TERMINALS 1 & 2 · RUNWAYS',
    destinationLine2: 'E-2 WEST HORIZON · E-9 RIVERVIEW',
    connectedNodeIds: ['hwy_vb_west_gate', 'hwy_riverview', 'hwy_redwood_bridge', 'hwy_sunridge', 'hwy_westridge'],
  },
  {
    id: 'ic_riverview_nw',
    exitNumber: 'EXIT 22',
    name: 'Riverview Redwood Diamond Interchange',
    style: 'diamond',
    corridorId: 'nw_aviation_express',
    x: -17200,
    z: -7050,
    radiusM: 94,
    yawRad: yawBetween(-17200, -7050, -28500, -13500),
    destinationLine1: 'E-9 REDWOOD SANCTUARY',
    destinationLine2: 'RIVERVIEW TOWN · ZENITH PASS',
    connectedNodeIds: ['hwy_airport', 'hwy_redwood', 'hwy_riverview_bridge', 'rv_jct_central_bridge'],
  },
  {
    id: 'ic_sunridge_valley',
    exitNumber: 'EXIT 27',
    name: 'Sunridge Valley Trumpet Interchange',
    style: 'trumpet',
    corridorId: 'west_horizon_express',
    x: -13600,
    z: 5400,
    radiusM: 96,
    yawRad: yawBetween(-17400, -2400, -13600, 5400),
    destinationLine1: 'SUNRIDGE HILLS TERRACES',
    destinationLine2: 'SILVER SANDS · DREAMLAND',
    connectedNodeIds: ['hwy_airport', 'hwy_oceanview', 'hwy_silver_sands', 'hwy_dreamland'],
  },
  {
    id: 'ic_dreamland_south',
    exitNumber: 'EXIT 31',
    name: 'Dreamland Entertainment Diamond',
    style: 'diamond',
    corridorId: 'south_cross_parkway',
    x: -6600,
    z: 4600,
    radiusM: 95,
    yawRad: yawBetween(-1600, -1200, -6600, 4600),
    destinationLine1: 'DREAMLAND MIDWAY & ARENA',
    destinationLine2: 'E-4 VICE BAY · GREENFIELD FARMS',
    connectedNodeIds: ['hwy_vb_west_gate', 'hwy_sunridge', 'hwy_silver_sands', 'hwy_lakewood_bridge'],
  },
  {
    id: 'ic_sr_western_mesa',
    exitNumber: 'EXIT 36',
    name: 'Western Mesa Continental Cloverleaf',
    style: 'cloverleaf',
    corridorId: 'central_continental',
    x: -32000,
    z: 2400,
    radiusM: 116,
    yawRad: yawBetween(-32000, 2400, -44500, -3800),
    destinationLine1: 'E-2 WEST HORIZON AIRFIELD',
    destinationLine2: 'CANYON RIDGE · WESTRIDGE CLIFFS',
    connectedNodeIds: ['hwy_redwood_bridge', 'hwy_west_horizon', 'hwy_canyon_mesa', 'hwy_westridge'],
  },
  {
    id: 'ic_eastern_frontier',
    exitNumber: 'EXIT 42',
    name: 'Eastern Frontier Cape Trumpet',
    style: 'trumpet',
    corridorId: 'vb_south_cape',
    x: 420,
    z: 3600,
    radiusM: 88,
    yawRad: yawBetween(420, 3600, 0, 75),
    destinationLine1: 'E-8 VICE BAY HARBOUR SOUTH',
    destinationLine2: 'EASTERN FRONTIER · PORT ROYALE',
    connectedNodeIds: ['vb_harbour_south', 'hwy_port_royale', 'efr_jct_north_center', 'efr_jct_south_center'],
  },
];

export const HIGHWAY_TOLL_PLAZAS: HighwayTollPlazaSpec[] = [
  {
    id: 'toll_i95_north_gate',
    name: 'I-95 Northern Express Toll Gate',
    corridorId: 'i95_northern',
    x: -550,
    z: -1700,
    yawRad: yawBetween(0, -105, -1100, -3300),
    lanes: 6,
    tollFeeUsd: 12,
    etcExpressLanes: 2,
  },
  {
    id: 'toll_airport_freeway',
    name: 'Trans-Island Airport Freeway Toll Plaza',
    corridorId: 'ti_airport_freeway',
    x: -9500,
    z: -1800,
    yawRad: yawBetween(-1600, -1200, -17400, -2400),
    lanes: 6,
    tollFeeUsd: 15,
    etcExpressLanes: 2,
  },
  {
    id: 'toll_south_parkway',
    name: 'Southern Cross-Island Parkway Tollway',
    corridorId: 'south_cross_parkway',
    x: -4100,
    z: 1700,
    yawRad: yawBetween(-1600, -1200, -6600, 4600),
    lanes: 4,
    tollFeeUsd: 10,
    etcExpressLanes: 2,
  },
  {
    id: 'toll_ne_horizon',
    name: 'Northeast Horizon Coastal Tollway',
    corridorId: 'ne_horizon_coastal',
    x: -6525,
    z: -10500,
    yawRad: yawBetween(-1550, -7500, -11500, -13500),
    lanes: 4,
    tollFeeUsd: 14,
    etcExpressLanes: 2,
  },
  {
    id: 'toll_central_continental',
    name: 'Central Continental Bridge Toll Plaza',
    corridorId: 'central_continental',
    x: -23100,
    z: 600,
    yawRad: yawBetween(-17400, -2400, -28800, 3600),
    lanes: 6,
    tollFeeUsd: 18,
    etcExpressLanes: 2,
  },
  {
    id: 'toll_vb_south_cape',
    name: 'Vice Bay South Cape Express Toll Plaza',
    corridorId: 'vb_south_cape',
    x: 210,
    z: 1840,
    yawRad: yawBetween(420, 3600, 0, 75),
    lanes: 4,
    tollFeeUsd: 8,
    etcExpressLanes: 2,
  },
];

function createPlazaSpec(
  id: string,
  name: string,
  corridorId: string,
  ax: number,
  az: number,
  bx: number,
  bz: number,
  t: number,
  sideOffsetM: number,
  opts: {
    hasFuelStation: boolean;
    hasEvCharger: boolean;
    hasRestLounge: boolean;
    hasRepairBay: boolean;
    amenitiesLabel: string;
  }
): HighwayServicePlazaSpec {
  const yaw = yawBetween(ax, az, bx, bz);
  const cx = ax + (bx - ax) * t;
  const cz = az + (bz - az) * t;
  const perpX = Math.cos(yaw) * sideOffsetM;
  const perpZ = -Math.sin(yaw) * sideOffsetM;
  const px = Math.round(cx + perpX);
  const pz = Math.round(cz + perpZ);
  const y = Number(sampleBiomeAndHeight(px, pz).height.toFixed(2));
  return {
    id,
    name,
    corridorId,
    x: px,
    z: pz,
    y,
    yawRad: yaw,
    ...opts,
  };
}

export const HIGHWAY_SERVICE_PLAZAS: HighwayServicePlazaSpec[] = [
  createPlazaSpec(
    'plaza_ironridge_travel',
    'Ironridge Logistics & Fuel Travel Plaza',
    'i95_northern',
    nodeCoord('hwy_ironridge').x,
    nodeCoord('hwy_ironridge').z,
    nodeCoord('hwy_metrovale').x,
    nodeCoord('hwy_metrovale').z,
    0.48,
    26,
    {
      hasFuelStation: true,
      hasEvCharger: true,
      hasRestLounge: true,
      hasRepairBay: true,
      amenitiesLabel: '24h Heavy Fuel Canopy · EV Fast Charge · Driver Lounge · Weigh & Tire Bay',
    }
  ),
  createPlazaSpec(
    'plaza_central_turnpike',
    'Lakewood–Zenith Central Oasis Rest Stop',
    'nw_aviation_express',
    nodeCoord('hwy_vb_west_gate').x,
    nodeCoord('hwy_vb_west_gate').z,
    nodeCoord('hwy_airport').x,
    nodeCoord('hwy_airport').z,
    0.34,
    26,
    {
      hasFuelStation: true,
      hasEvCharger: true,
      hasRestLounge: true,
      hasRepairBay: true,
      amenitiesLabel: 'Central Valley Fuel · HyperCharger · Cafe & Restrooms · Roadside Tune-Up',
    }
  ),
  createPlazaSpec(
    'plaza_west_airport_oasis',
    'West Runway Aviation Service Plaza',
    'ti_airport_freeway',
    nodeCoord('hwy_vb_west_gate').x,
    nodeCoord('hwy_vb_west_gate').z,
    nodeCoord('hwy_airport').x,
    nodeCoord('hwy_airport').z,
    0.76,
    -26,
    {
      hasFuelStation: true,
      hasEvCharger: true,
      hasRestLounge: true,
      hasRepairBay: true,
      amenitiesLabel: 'Airport Approach Fuel · EV Grid · Traveler Diner · Express Inspection',
    }
  ),
  createPlazaSpec(
    'plaza_dreamland_parkway',
    'Dreamland Parkway Welcome & Rest Center',
    'south_cross_parkway',
    nodeCoord('hwy_vb_west_gate').x,
    nodeCoord('hwy_vb_west_gate').z,
    nodeCoord('hwy_dreamland').x,
    nodeCoord('hwy_dreamland').z,
    0.62,
    26,
    {
      hasFuelStation: true,
      hasEvCharger: true,
      hasRestLounge: true,
      hasRepairBay: false,
      amenitiesLabel: 'Parkway Fuel Canopy · EV Bays · Visitor Info & Rest Lounge',
    }
  ),
  createPlazaSpec(
    'plaza_ne_coastal',
    'Northeast Horizon Sea-Breeze Service Area',
    'ne_horizon_coastal',
    nodeCoord('hwy_paradise').x,
    nodeCoord('hwy_paradise').z,
    nodeCoord('hwy_ef_hub').x,
    nodeCoord('hwy_ef_hub').z,
    0.64,
    26,
    {
      hasFuelStation: true,
      hasEvCharger: true,
      hasRestLounge: true,
      hasRepairBay: true,
      amenitiesLabel: 'Coastal Highway Fuel · EV Charge · Ocean Overlook Rest · Repair Pit',
    }
  ),
  createPlazaSpec(
    'plaza_redwood_timber',
    'Northpoint Redwood Timberway Rest Plaza',
    'nw_aviation_express',
    nodeCoord('hwy_riverview').x,
    nodeCoord('hwy_riverview').z,
    nodeCoord('hwy_redwood').x,
    nodeCoord('hwy_redwood').z,
    0.52,
    26,
    {
      hasFuelStation: true,
      hasEvCharger: true,
      hasRestLounge: true,
      hasRepairBay: true,
      amenitiesLabel: 'Forestry Fuel Stop · Solar EV Canopy · Timber Cabin Rest · Brake Check',
    }
  ),
  createPlazaSpec(
    'plaza_continental_west',
    'Western Continental Valley Travel Center',
    'west_horizon_express',
    nodeCoord('hwy_sr_hub').x,
    nodeCoord('hwy_sr_hub').z,
    nodeCoord('hwy_west_horizon').x,
    nodeCoord('hwy_west_horizon').z,
    0.55,
    26,
    {
      hasFuelStation: true,
      hasEvCharger: true,
      hasRestLounge: true,
      hasRepairBay: true,
      amenitiesLabel: '24h Trans-Valley Fuel · Dual EV Superchargers · Diner · Suspension Check',
    }
  ),
  createPlazaSpec(
    'plaza_pastoral_coast',
    'Southern Pastoral Express Service Oasis',
    'south_pastoral_express',
    nodeCoord('hwy_lw_hub').x,
    nodeCoord('hwy_lw_hub').z,
    nodeCoord('hwy_silver_sands').x,
    nodeCoord('hwy_silver_sands').z,
    0.46,
    26,
    {
      hasFuelStation: true,
      hasEvCharger: true,
      hasRestLounge: true,
      hasRepairBay: true,
      amenitiesLabel: 'Ranchland Fuel & Diesel · EV Charger · Highway Cafe · Fleet Service',
    }
  ),
];

export const HIGHWAY_PLAZA_INTERACTABLES: ViceBayInteractable[] = HIGHWAY_SERVICE_PLAZAS.flatMap((plaza) => [
  {
    id: `int_hwy_fuel_${plaza.id}`,
    label: `Refuel / EV Charge (${plaza.name})`,
    promptAction: 'Refuel & Charge EV ($25)',
    type: 'service_desk',
    buildingId: plaza.id,
    buildingName: plaza.name,
    x: plaza.x - 4,
    y: plaza.y,
    z: plaza.z,
    radius: 7.5,
    creditDelta: -25,
    detailText: `${plaza.name}: Full tank & high-voltage EV top-up completed ($25).`,
  },
  {
    id: `int_hwy_rest_${plaza.id}`,
    label: `Highway Rest Lounge (${plaza.name})`,
    promptAction: 'Rest in Highway Lounge (+Health)',
    type: 'seat',
    buildingId: plaza.id,
    buildingName: plaza.name,
    x: plaza.x + 4,
    y: plaza.y,
    z: plaza.z,
    radius: 6.5,
    healthRestore: 35,
    detailText: `${plaza.name}: Driver rested and hydrated inside the air-conditioned highway lounge.`,
  },
  {
    id: `int_hwy_inspect_${plaza.id}`,
    label: `Roadside Safety & Tire Check (${plaza.name})`,
    promptAction: 'Run Highway Safety Inspection ($15)',
    type: 'garage_service',
    buildingId: plaza.id,
    buildingName: plaza.name,
    x: plaza.x,
    y: plaza.y,
    z: plaza.z + 5,
    radius: 6.5,
    creditDelta: -15,
    detailText: `${plaza.name}: Tire pressures, brake pads, and suspension cleared for 120 km/h expressways.`,
  },
]);

export interface HighwayOperationOutcome {
  message: string;
  creditDelta: number;
  healthRestore: boolean;
}

export class HighwayOperationsEngine {
  private refuelCount = 0;
  private restCount = 0;
  private inspectionCount = 0;
  private tollsPaidCount = 0;
  private totalTollsPaidUsd = 0;
  private readonly visitedPlazaIds = new Set<string>();

  public executeInteraction(interactableId: string): HighwayOperationOutcome | null {
    if (interactableId.startsWith('int_hwy_fuel_')) {
      const plazaId = interactableId.replace('int_hwy_fuel_', '');
      const plaza = HIGHWAY_SERVICE_PLAZAS.find((p) => p.id === plazaId);
      if (!plaza) return null;
      this.refuelCount++;
      this.visitedPlazaIds.add(plaza.id);
      return {
        message: `${plaza.name}: Tank refueled & EV battery fast-charged to 100% (-$25).`,
        creditDelta: -25,
        healthRestore: false,
      };
    }

    if (interactableId.startsWith('int_hwy_rest_')) {
      const plazaId = interactableId.replace('int_hwy_rest_', '');
      const plaza = HIGHWAY_SERVICE_PLAZAS.find((p) => p.id === plazaId);
      if (!plaza) return null;
      this.restCount++;
      this.visitedPlazaIds.add(plaza.id);
      return {
        message: `${plaza.name}: Driver rest stop completed — stamina and health fully restored.`,
        creditDelta: 0,
        healthRestore: true,
      };
    }

    if (interactableId.startsWith('int_hwy_inspect_')) {
      const plazaId = interactableId.replace('int_hwy_inspect_', '');
      const plaza = HIGHWAY_SERVICE_PLAZAS.find((p) => p.id === plazaId);
      if (!plaza) return null;
      this.inspectionCount++;
      this.visitedPlazaIds.add(plaza.id);
      return {
        message: `${plaza.name}: Multi-point highway tire & brake inspection cleared for expressway speed (-$15).`,
        creditDelta: -15,
        healthRestore: false,
      };
    }

    return null;
  }

  public recordTollPass(tollId: string): HighwayOperationOutcome | null {
    const toll = HIGHWAY_TOLL_PLAZAS.find((t) => t.id === tollId);
    if (!toll) return null;
    this.tollsPaidCount++;
    this.totalTollsPaidUsd += toll.tollFeeUsd;
    return {
      message: `${toll.name}: ETC Express Pass cleared (-$${toll.tollFeeUsd}).`,
      creditDelta: -toll.tollFeeUsd,
      healthRestore: false,
    };
  }

  public getTelemetry() {
    return {
      refuelCount: this.refuelCount,
      restCount: this.restCount,
      inspectionCount: this.inspectionCount,
      tollsPaidCount: this.tollsPaidCount,
      totalTollsPaidUsd: this.totalTollsPaidUsd,
      visitedPlazasCount: this.visitedPlazaIds.size,
    };
  }
}

export function isSegmentClassifiedAsExpressway(segId: string): boolean {
  return ISLAND_EXPRESSWAY_CORRIDORS.some((c) => c.segmentIds.includes(segId));
}
