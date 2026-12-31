import { PUBLIC_BUS_ROUTES, PUBLIC_BUS_STOPS, TAXI_STANDS } from '../transport/publicTransportNetwork';

// ============================================================================
// PHASE 127 — ADVANCED PUBLIC TRANSPORTATION & PASSENGER EXPERIENCE
// Reuses Phase 34 routes, stops, and taxi stands directly without duplicating
// infrastructure. Adds 9 bus categories, pass/ticket purchasing, taxi booking,
// peak-hour demand/delays, accessibility info, and passenger trip history.
// ============================================================================

export type BusType127 =
  | 'standard_city'
  | 'electric_bus'
  | 'double_decker'
  | 'articulated_bus'
  | 'intercity_coach'
  | 'luxury_coach'
  | 'school_bus'
  | 'mini_bus'
  | 'airport_shuttle';

export type TransitTicketType127 = 'single' | 'return' | 'day_pass' | 'week_pass' | 'month_pass';

export interface PurchasedTicket127 {
  id: string;
  type: TransitTicketType127;
  routeCode: string;
  originName: string;
  destinationName: string;
  fareCredits: number;
  dayIssued: number;
  accessibleRequested: boolean;
}

export interface TaxiBooking127 {
  id: string;
  standName: string;
  destination: string;
  estimatedFare: number;
  etaMinutes: number;
  status: 'dispatched' | 'arrived' | 'completed';
  rating: number | null;
}

export interface TransitEvent127 {
  id: string;
  routeCode: string;
  type: 'delay' | 'diversion' | 'high_demand' | 'weather_slowdown';
  detail: string;
  delayMinutes: number;
}

export interface PublicTransportSnapshotP127 {
  version: 1;
  tickets: PurchasedTicket127[];
  taxiBookings: TaxiBooking127[];
  activePassType: TransitTicketType127 | null;
  events: TransitEvent127[];
  seq: number;
}

export const BUS_CATEGORY_SPECS_127: ReadonlyArray<{ id: BusType127; label: string; seats: number; accessible: boolean }> = [
  { id: 'standard_city', label: 'Standard City Bus', seats: 38, accessible: true },
  { id: 'electric_bus', label: 'Zero-Emission Electric Bus', seats: 36, accessible: true },
  { id: 'double_decker', label: 'Scenic Double-Decker', seats: 74, accessible: true },
  { id: 'articulated_bus', label: 'Articulated High-Capacity Bus', seats: 68, accessible: true },
  { id: 'intercity_coach', label: 'Intercity Express Coach', seats: 48, accessible: true },
  { id: 'luxury_coach', label: 'Executive Coastal Coach', seats: 34, accessible: true },
  { id: 'school_bus', label: 'Campus & School Bus', seats: 44, accessible: true },
  { id: 'mini_bus', label: 'Neighbourhood Mini Bus', seats: 20, accessible: true },
  { id: 'airport_shuttle', label: 'Airport Express Shuttle', seats: 32, accessible: true },
] as const;

export const PASS_FARES_127: Record<TransitTicketType127, number> = {
  single: 5,
  return: 9,
  day_pass: 14,
  week_pass: 45,
  month_pass: 120,
};

export class PublicTransportExperiencePhase127 {
  private tickets: PurchasedTicket127[] = [];
  private taxiBookings: TaxiBooking127[] = [];
  private activePassType: TransitTicketType127 | null = null;
  private events: TransitEvent127[] = [];
  private seq = 1;

  public getNetworkSummary() {
    return {
      routesCount: PUBLIC_BUS_ROUTES.length,
      stopsCount: PUBLIC_BUS_STOPS.length,
      taxiStandsCount: TAXI_STANDS.length,
      busTypesCount: BUS_CATEGORY_SPECS_127.length,
      accessibleStopsCount: PUBLIC_BUS_STOPS.filter((s) => s.wheelchairAccessible).length,
      routes: PUBLIC_BUS_ROUTES.slice(0, 10).map((r) => ({
        id: r.id,
        code: r.code,
        name: r.name,
        scope: r.scope,
        fareCredits: r.fareCredits,
        wheelchairAccessible: r.wheelchairAccessible,
        stopCount: r.stopIds.length,
      })),
      taxiStands: TAXI_STANDS.slice(0, 6).map((t) => ({ id: t.id, name: t.name, district: t.district })),
    };
  }

  public getTickets(): PurchasedTicket127[] {
    return this.tickets.map((t) => ({ ...t }));
  }

  public getTaxiBookings(): TaxiBooking127[] {
    return this.taxiBookings.map((t) => ({ ...t }));
  }

  public getActivePass(): TransitTicketType127 | null {
    return this.activePassType;
  }

  public getEvents(): TransitEvent127[] {
    return this.events.map((e) => ({ ...e }));
  }

  public purchaseTicket(params: {
    type: TransitTicketType127;
    routeCode?: string;
    originName?: string;
    destinationName?: string;
    day?: number;
    accessibleRequested?: boolean;
  }): { ok: boolean; fare: number; ticket: PurchasedTicket127; reason: string } {
    const fare =
      this.activePassType && (params.type === 'single' || params.type === 'return')
        ? 0
        : PASS_FARES_127[params.type];
    const ticket: PurchasedTicket127 = {
      id: `TKT-${String(this.seq++).padStart(4, '0')}`,
      type: params.type,
      routeCode: params.routeCode ?? 'ALL',
      originName: params.originName ?? 'Vice Bay Central',
      destinationName: params.destinationName ?? 'Ocean Drive Loop',
      fareCredits: fare,
      dayIssued: params.day ?? 0,
      accessibleRequested: Boolean(params.accessibleRequested),
    };
    this.tickets.unshift(ticket);
    if (this.tickets.length > 30) this.tickets.length = 30;
    if (params.type === 'day_pass' || params.type === 'week_pass' || params.type === 'month_pass') {
      this.activePassType = params.type;
    }
    return {
      ok: true,
      fare,
      ticket,
      reason: fare === 0
        ? `Covered by your active ${this.activePassType?.replace('_', ' ')} (${ticket.id}).`
        : `Purchased ${params.type.replace('_', ' ')} (${ticket.id}) for $${fare}.`,
    };
  }

  public bookTaxi(standName: string, destination: string, distanceKm = 4.2): { ok: boolean; booking: TaxiBooking127; reason: string } {
    const clampedKm = Math.max(1, Math.min(80, distanceKm));
    const estimatedFare = Math.round(6 + clampedKm * 2.4);
    const etaMinutes = Math.max(2, Math.round(2 + clampedKm * 0.45));
    const booking: TaxiBooking127 = {
      id: `TAXI-${String(this.seq++).padStart(4, '0')}`,
      standName: standName || 'Ocean Drive Taxi Stand',
      destination: destination.trim() || 'Metrovale Central',
      estimatedFare,
      etaMinutes,
      status: 'dispatched',
      rating: null,
    };
    this.taxiBookings.unshift(booking);
    if (this.taxiBookings.length > 20) this.taxiBookings.length = 20;
    return { ok: true, booking, reason: `Taxi ${booking.id} dispatched from ${booking.standName} (ETA ${etaMinutes}m, ~$${estimatedFare}).` };
  }

  public rateTaxi(bookingId: string, rating: number): boolean {
    const b = this.taxiBookings.find((x) => x.id === bookingId);
    if (!b) return false;
    b.status = 'completed';
    b.rating = Math.max(1, Math.min(5, Math.round(rating)));
    return true;
  }

  public stepTransitDay(day: number, weather = 'clear'): void {
    const isRain = weather === 'rain' || weather === 'heavy_rain' || weather === 'storm' || weather === 'fog';
    const firstRoute = PUBLIC_BUS_ROUTES[0]?.code ?? '101';
    this.events = isRain
      ? [{ id: `TE-${day}`, routeCode: firstRoute, type: 'weather_slowdown', detail: `Weather advisory (${weather}): add +4m headway buffer on coastal routes.`, delayMinutes: 4 }]
      : [{ id: `TE-${day}`, routeCode: firstRoute, type: 'high_demand', detail: 'Normal peak commuter flow across Vice Bay & Metrovale.', delayMinutes: 0 }];
  }

  public getAuditSummary() {
    return {
      routesCount: PUBLIC_BUS_ROUTES.length,
      stopsCount: PUBLIC_BUS_STOPS.length,
      busTypesCount: BUS_CATEGORY_SPECS_127.length,
      ticketsIssued: this.tickets.length,
      taxiBookings: this.taxiBookings.length,
    };
  }

  public exportSnapshot(): PublicTransportSnapshotP127 {
    return { version: 1, tickets: this.getTickets(), taxiBookings: this.getTaxiBookings(), activePassType: this.activePassType, events: this.getEvents(), seq: this.seq };
  }

  public importSnapshot(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const snap = raw as Partial<PublicTransportSnapshotP127>;
    if (snap.version !== 1) return false;
    if (Array.isArray(snap.tickets)) this.tickets = snap.tickets.slice(0, 30);
    if (Array.isArray(snap.taxiBookings)) this.taxiBookings = snap.taxiBookings.slice(0, 20);
    if (snap.activePassType === null || snap.activePassType === 'day_pass' || snap.activePassType === 'week_pass' || snap.activePassType === 'month_pass') {
      this.activePassType = snap.activePassType;
    }
    if (Array.isArray(snap.events)) this.events = snap.events.slice(0, 10);
    if (typeof snap.seq === 'number' && Number.isFinite(snap.seq)) this.seq = Math.max(1, Math.floor(snap.seq));
    return true;
  }
}
