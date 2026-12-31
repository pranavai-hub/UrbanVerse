import { ISLAND_MARINE_FACILITIES } from '../transport/marineNetwork';

// ============================================================================
// PHASE 129 — ADVANCED MARINE TRANSPORTATION & HARBOUR OPERATIONS SYSTEM
// Reuses Phase 33 marine facilities directly. Adds 12 vessel categories,
// passenger ferry ticketing, yacht rentals, fishing harbour batches, cargo
// manifests, weather delays, and buoyancy/wave response calculations.
// ============================================================================

export type VesselCategory129 =
  | 'passenger_ferry'
  | 'luxury_yacht'
  | 'speedboat'
  | 'fishing_boat'
  | 'cargo_ship'
  | 'container_ship'
  | 'cruise_ship'
  | 'tugboat'
  | 'water_taxi'
  | 'rescue_vessel'
  | 'harbour_service'
  | 'sailboat';

export interface FerryScheduleItem129 {
  id: string;
  routeName: string;
  origin: string;
  destination: string;
  vessel: string;
  durationMin: number;
  fareCredits: number;
  status: 'On Time' | 'Weather Delay' | 'Boarding';
}

export interface FerryTicket129 {
  id: string;
  routeName: string;
  destination: string;
  fareCredits: number;
  status: 'booked' | 'boarded' | 'arrived';
}

export interface MarineCargoManifest129 {
  id: string;
  vesselName: string;
  containers: number;
  cargoSummary: string;
  status: 'docked' | 'at_sea' | 'unloaded';
}

export interface MarineSnapshotP129 {
  version: 1;
  tickets: FerryTicket129[];
  rentals: string[];
  cargo: MarineCargoManifest129[];
  fishStockKg: number;
  seq: number;
}

export const VESSEL_CATEGORIES_129: readonly VesselCategory129[] = [
  'passenger_ferry',
  'luxury_yacht',
  'speedboat',
  'fishing_boat',
  'cargo_ship',
  'container_ship',
  'cruise_ship',
  'tugboat',
  'water_taxi',
  'rescue_vessel',
  'harbour_service',
  'sailboat',
] as const;

export function computeBuoyancyResponse129(params: {
  baseWaterY: number;
  waveHeightM: number;
  timeSec: number;
  vesselStability: number; // 0.3..1.0
}) {
  const damp = 1.2 - Math.max(0.3, Math.min(1, params.vesselStability)) * 0.7;
  return {
    heaveY: Number((params.baseWaterY + Math.sin(params.timeSec * 1.4) * params.waveHeightM * 0.55 * damp).toFixed(3)),
    pitchRad: Number((Math.sin(params.timeSec * 1.1) * params.waveHeightM * 0.04 * damp).toFixed(4)),
    rollRad: Number((Math.cos(params.timeSec * 0.9) * params.waveHeightM * 0.055 * damp).toFixed(4)),
  };
}

export class MarineOperationsPhase129 {
  private tickets: FerryTicket129[] = [];
  private rentals = new Set<string>();
  private cargo: MarineCargoManifest129[] = [
    { id: 'MCG-0001', vesselName: 'MV Port Royale Star', containers: 140, cargoSummary: 'Consumer Goods & Building Steel', status: 'at_sea' },
  ];
  private fishStockKg = 640;
  private seq = 2;

  public getFerrySchedule(weather = 'clear'): FerryScheduleItem129[] {
    const rough = weather === 'storm' || weather === 'heavy_rain';
    return [
      { id: 'fr_1', routeName: 'Vice Bay Coastal Express', origin: 'Vice Bay Marina', destination: 'Port Royale Harbor', vessel: 'MV Bay Sprinter', durationMin: 18, fareCredits: 12, status: rough ? 'Weather Delay' : 'Boarding' },
      { id: 'fr_2', routeName: 'Paradise Beach Water Taxi', origin: 'Vice Bay Marina', destination: 'Paradise Beach Pier', vessel: 'UV Water Taxi 4', durationMin: 12, fareCredits: 9, status: rough ? 'Weather Delay' : 'On Time' },
      { id: 'fr_3', routeName: 'Zenith Lake Scenic Loop', origin: 'Zenith Lake Dock', destination: 'Riverview Landing', vessel: 'MS Mirror Horizon', durationMin: 24, fareCredits: 15, status: 'On Time' },
    ];
  }

  public getFacilitiesSummary() {
    return ISLAND_MARINE_FACILITIES.slice(0, 10).map((f) => ({ id: f.id, name: f.name, category: f.category, berths: f.berthCount }));
  }

  public buyFerryTicket(ferryId: string, weather = 'clear'): { ok: boolean; fare: number; ticket: FerryTicket129 | null; reason: string } {
    const item = this.getFerrySchedule(weather).find((f) => f.id === ferryId);
    if (!item) return { ok: false, fare: 0, ticket: null, reason: 'Ferry route not found.' };
    const ticket: FerryTicket129 = {
      id: `FRY-${String(this.seq++).padStart(4, '0')}`,
      routeName: item.routeName,
      destination: item.destination,
      fareCredits: item.fareCredits,
      status: 'booked',
    };
    this.tickets.unshift(ticket);
    if (this.tickets.length > 20) this.tickets.length = 20;
    return { ok: true, fare: item.fareCredits, ticket, reason: `Booked ferry ${ticket.id} to ${item.destination} ($${item.fareCredits}).` };
  }

  public toggleBoatRental(vesselName: string): { rented: boolean; reason: string } {
    if (this.rentals.has(vesselName)) {
      this.rentals.delete(vesselName);
      return { rented: false, reason: `Returned ${vesselName} to marina berth.` };
    }
    this.rentals.add(vesselName);
    return { rented: true, reason: `Rented ${vesselName} from Vice Bay Marina.` };
  }

  public getTickets(): FerryTicket129[] {
    return this.tickets.map((t) => ({ ...t }));
  }

  public getRentals(): string[] {
    return [...this.rentals];
  }

  public getCargoManifests(): MarineCargoManifest129[] {
    return this.cargo.map((c) => ({ ...c }));
  }

  public getFishStockKg(): number {
    return this.fishStockKg;
  }

  public stepMarineDay(): void {
    this.fishStockKg = Math.min(2000, this.fishStockKg + 110);
    for (const c of this.cargo) {
      if (c.status === 'docked') c.status = 'at_sea';
      else if (c.status === 'at_sea') c.status = 'unloaded';
    }
  }

  public getAuditSummary() {
    return {
      facilitiesCount: ISLAND_MARINE_FACILITIES.length,
      vesselCategoriesCount: VESSEL_CATEGORIES_129.length,
      ticketsCount: this.tickets.length,
      fishStockKg: this.fishStockKg,
    };
  }

  public exportSnapshot(): MarineSnapshotP129 {
    return { version: 1, tickets: this.getTickets(), rentals: this.getRentals(), cargo: this.getCargoManifests(), fishStockKg: this.fishStockKg, seq: this.seq };
  }

  public importSnapshot(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const snap = raw as Partial<MarineSnapshotP129>;
    if (snap.version !== 1) return false;
    if (Array.isArray(snap.tickets)) this.tickets = snap.tickets.slice(0, 20);
    if (Array.isArray(snap.rentals)) this.rentals = new Set(snap.rentals.filter((r) => typeof r === 'string'));
    if (Array.isArray(snap.cargo)) this.cargo = snap.cargo.slice(0, 20);
    if (typeof snap.fishStockKg === 'number' && Number.isFinite(snap.fishStockKg)) this.fishStockKg = Math.max(0, Math.round(snap.fishStockKg));
    if (typeof snap.seq === 'number' && Number.isFinite(snap.seq)) this.seq = Math.max(1, Math.floor(snap.seq));
    return true;
  }
}
