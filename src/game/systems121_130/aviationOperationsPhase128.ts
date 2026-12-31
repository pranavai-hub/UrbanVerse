import { AIRCRAFT_CATEGORIES, ISLAND_AIRPORTS } from '../transport/aviationNetwork';

// ============================================================================
// PHASE 128 — ADVANCED AVIATION, AIRPORTS & AIRCRAFT OPERATIONS SYSTEM
// Reuses Phase 32 airports & aircraft categories directly. Adds fictional
// airlines, live flight schedule board, passenger booking/check-in/boarding,
// cargo manifests, weather delays, and safe fictional simulation disclaimer.
// ============================================================================

export interface FictionalAirline128 {
  id: string;
  name: string;
  code: string;
  hub: string;
  accentHex: string;
  fleetCount: number;
}

export interface FlightScheduleItem128 {
  id: string;
  flightNumber: string;
  airlineCode: string;
  origin: string;
  destination: string;
  aircraftCategory: keyof typeof AIRCRAFT_CATEGORIES;
  gate: string;
  departureTime: string;
  fareCredits: number;
  status: 'On Time' | 'Boarding' | 'Delayed' | 'Arrived';
}

export interface FlightBooking128 {
  id: string;
  flightNumber: string;
  destination: string;
  gate: string;
  fareCredits: number;
  stage: 'booked' | 'checked_in' | 'boarded' | 'arrived';
}

export interface CargoManifest128 {
  id: string;
  flightNumber: string;
  itemSummary: string;
  weightTons: number;
  status: 'loading' | 'in_transit' | 'delivered';
}

export interface AviationSnapshotP128 {
  version: 1;
  bookings: FlightBooking128[];
  cargo: CargoManifest128[];
  seq: number;
}

export const FICTIONAL_AIRLINES_128: readonly FictionalAirline128[] = [
  { id: 'air_uv', name: 'UrbanVerse Air', code: 'UVA', hub: 'UrbanVerse International', accentHex: '#0284c7', fleetCount: 14 },
  { id: 'air_horizon', name: 'Horizon Executive', code: 'HZE', hub: 'West Horizon Airfield', accentHex: '#6366f1', fleetCount: 6 },
  { id: 'air_hopper', name: 'Island Hopper Regional', code: 'IHR', hub: 'UrbanVerse International', accentHex: '#0ea5e9', fleetCount: 9 },
  { id: 'air_freight', name: 'UrbanFreight Cargo', code: 'UFC', hub: 'Cargo Terminal North', accentHex: '#f59e0b', fleetCount: 5 },
] as const;

export const GROUND_SERVICE_VEHICLES_128 = [
  'Baggage Tractor',
  'Passenger Apron Bus',
  'Catering Lift Truck',
  'Airport Maintenance Van',
  'Refuelling Bowser (Simulated)',
  'Cabin Cleaning Unit',
] as const;

export class AviationOperationsPhase128 {
  private bookings: FlightBooking128[] = [];
  private cargo: CargoManifest128[] = [
    { id: 'ACG-0001', flightNumber: 'UFC-410', itemSummary: 'Electronics & Medical Supplies', weightTons: 8.4, status: 'in_transit' },
  ];
  private seq = 2;

  public getScheduleBoard(weather = 'clear'): FlightScheduleItem128[] {
    const weatherDelay = weather === 'storm' || weather === 'fog' || weather === 'heavy_rain';
    return [
      { id: 'fl_1', flightNumber: 'UVA-102', airlineCode: 'UVA', origin: 'UrbanVerse Intl', destination: 'West Horizon Airfield', aircraftCategory: 'commercial_passenger', gate: 'A3', departureTime: '10:15', fareCredits: 145, status: weatherDelay ? 'Delayed' : 'Boarding' },
      { id: 'fl_2', flightNumber: 'IHR-204', airlineCode: 'IHR', origin: 'UrbanVerse Intl', destination: 'Zenith Lake Seaplane Strip', aircraftCategory: 'regional_passenger', gate: 'B1', departureTime: '11:30', fareCredits: 95, status: 'On Time' },
      { id: 'fl_3', flightNumber: 'HZE-088', airlineCode: 'HZE', origin: 'West Horizon Airfield', destination: 'Frostpeak Alpine Pad', aircraftCategory: 'helicopter', gate: 'H2', departureTime: '13:00', fareCredits: 220, status: weatherDelay ? 'Delayed' : 'On Time' },
      { id: 'fl_4', flightNumber: 'UFC-410', airlineCode: 'UFC', origin: 'Cargo Terminal North', destination: 'Port Royale Freight Hub', aircraftCategory: 'cargo_freighter', gate: 'C4', departureTime: '14:20', fareCredits: 0, status: 'On Time' },
    ];
  }

  public getAirportsSummary() {
    return ISLAND_AIRPORTS.map((a) => ({ id: a.id, name: a.name, code: a.icao ?? 'UVX' }));
  }

  public bookFlight(flightId: string, weather = 'clear'): { ok: boolean; fare: number; booking: FlightBooking128 | null; reason: string } {
    const flight = this.getScheduleBoard(weather).find((f) => f.id === flightId);
    if (!flight || flight.fareCredits <= 0) return { ok: false, fare: 0, booking: null, reason: 'Passenger ticket unavailable for this flight.' };
    const booking: FlightBooking128 = {
      id: `FBK-${String(this.seq++).padStart(4, '0')}`,
      flightNumber: flight.flightNumber,
      destination: flight.destination,
      gate: flight.gate,
      fareCredits: flight.fareCredits,
      stage: 'booked',
    };
    this.bookings.unshift(booking);
    if (this.bookings.length > 20) this.bookings.length = 20;
    return { ok: true, fare: flight.fareCredits, booking, reason: `Booked ${flight.flightNumber} to ${flight.destination} ($${flight.fareCredits}, Gate ${flight.gate}).` };
  }

  public advanceBookingStage(bookingId: string): { ok: boolean; stage: FlightBooking128['stage'] | null; reason: string } {
    const b = this.bookings.find((x) => x.id === bookingId);
    if (!b) return { ok: false, stage: null, reason: 'Booking not found.' };
    if (b.stage === 'booked') b.stage = 'checked_in';
    else if (b.stage === 'checked_in') b.stage = 'boarded';
    else if (b.stage === 'boarded') b.stage = 'arrived';
    else return { ok: false, stage: b.stage, reason: 'Flight already arrived.' };
    return { ok: true, stage: b.stage, reason: `${b.flightNumber} status updated to ${b.stage.replace('_', ' ')}.` };
  }

  public getBookings(): FlightBooking128[] {
    return this.bookings.map((b) => ({ ...b }));
  }

  public getCargoManifests(): CargoManifest128[] {
    return this.cargo.map((c) => ({ ...c }));
  }

  public stepAviationDay(day: number): void {
    for (const c of this.cargo) {
      if (c.status === 'loading') c.status = 'in_transit';
      else if (c.status === 'in_transit') c.status = 'delivered';
    }
    if (day > 0 && this.cargo.length < 12) {
      this.cargo.unshift({
        id: `ACG-${String(this.seq++).padStart(4, '0')}`,
        flightNumber: 'UFC-410',
        itemSummary: `Day ${day} Regional Freight Batch`,
        weightTons: 6.2,
        status: 'loading',
      });
    }
  }

  public getAuditSummary() {
    return {
      airportsCount: ISLAND_AIRPORTS.length,
      aircraftCategoriesCount: Object.keys(AIRCRAFT_CATEGORIES).length,
      airlinesCount: FICTIONAL_AIRLINES_128.length,
      bookingsCount: this.bookings.length,
      cargoCount: this.cargo.length,
    };
  }

  public exportSnapshot(): AviationSnapshotP128 {
    return { version: 1, bookings: this.getBookings(), cargo: this.getCargoManifests(), seq: this.seq };
  }

  public importSnapshot(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const snap = raw as Partial<AviationSnapshotP128>;
    if (snap.version !== 1) return false;
    if (Array.isArray(snap.bookings)) this.bookings = snap.bookings.slice(0, 20);
    if (Array.isArray(snap.cargo)) this.cargo = snap.cargo.slice(0, 20);
    if (typeof snap.seq === 'number' && Number.isFinite(snap.seq)) this.seq = Math.max(1, Math.floor(snap.seq));
    return true;
  }
}
