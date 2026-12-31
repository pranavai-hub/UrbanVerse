import { PopulationSettlementId } from '../npcs/worldPopulation600k';

// ============================================================================
// PHASE 118 — ADVANCED SPORTS, STADIUMS & ENTERTAINMENT FACILITIES ECOSYSTEM
// Stadiums, clubs, simulated matches, standings, tickets, cinemas, and concerts.
// Real match outcomes feed directly into Phase 117 news headlines.
// ============================================================================

export type VenueType118 =
  | 'cricket_stadium'
  | 'football_stadium'
  | 'basketball_arena'
  | 'tennis_club'
  | 'swimming_aquatics'
  | 'concert_venue'
  | 'multiplex_cinema'
  | 'amusement_park';

export interface SportsVenue118 {
  id: string;
  name: string;
  type: VenueType118;
  settlementId: PopulationSettlementId;
  capacity: number;
  ticketPrice: number;
  revenueTotal: number;
  enterable: boolean;
}

export interface LeagueTeam118 {
  id: string;
  name: string;
  sport: 'cricket' | 'football' | 'basketball';
  played: number;
  won: number;
  points: number;
}

export interface MatchResult118 {
  matchId: string;
  sport: 'cricket' | 'football' | 'basketball';
  homeTeam: string;
  awayTeam: string;
  scoreLabel: string;
  attendance: number;
  day: number;
}

export interface TicketBooking118 {
  ticketId: string;
  venueId: string;
  venueName: string;
  eventTitle: string;
  price: number;
  day: number;
}

export interface SportsSnapshotP118 {
  version: 1;
  lastSettledDay: number;
  matchSeq: number;
  ticketSeq: number;
  venues: Array<{ id: string; revenueTotal: number }>;
  standings: LeagueTeam118[];
  matches: MatchResult118[];
  tickets: TicketBooking118[];
}

export class SportsEntertainmentPhase118 {
  private venues: SportsVenue118[] = [];
  private standings: LeagueTeam118[] = [];
  private matches: MatchResult118[] = [];
  private tickets: TicketBooking118[] = [];
  private lastSettledDay = 0;
  private matchSeq = 1;
  private ticketSeq = 1;

  constructor() {
    this.seedVenues();
    this.seedStandings();
  }

  private seedVenues(): void {
    this.venues = [
      { id: 'ven_vb_cricket', name: 'Vice Bay International Cricket Stadium', type: 'cricket_stadium', settlementId: 'vice_bay_city', capacity: 42000, ticketPrice: 35, revenueTotal: 148000, enterable: true },
      { id: 'ven_mv_football', name: 'Metrovale United Football Stadium', type: 'football_stadium', settlementId: 'metrovale_city', capacity: 36000, ticketPrice: 30, revenueTotal: 112000, enterable: true },
      { id: 'ven_vb_arena', name: 'Harborview Indoor Basketball Arena', type: 'basketball_arena', settlementId: 'vice_bay_city', capacity: 14000, ticketPrice: 25, revenueTotal: 54000, enterable: true },
      { id: 'ven_zl_tennis', name: 'Zenith Lake Racquet & Tennis Club', type: 'tennis_club', settlementId: 'zenith_lake', capacity: 4500, ticketPrice: 22, revenueTotal: 18400, enterable: true },
      { id: 'ven_pb_aquatics', name: 'Paradise Beach Aquatics Complex', type: 'swimming_aquatics', settlementId: 'paradise_beach', capacity: 6000, ticketPrice: 18, revenueTotal: 22000, enterable: true },
      { id: 'ven_dl_concert', name: 'Dreamland Amphitheatre & Concert Hall', type: 'concert_venue', settlementId: 'dreamland_entertainment', capacity: 18000, ticketPrice: 45, revenueTotal: 96000, enterable: true },
      { id: 'ven_vb_cinema', name: 'Starlight Multiplex Cinema', type: 'multiplex_cinema', settlementId: 'vice_bay_city', capacity: 1600, ticketPrice: 14, revenueTotal: 31000, enterable: true },
      { id: 'ven_dl_park', name: 'Dreamland Pier Amusement Park', type: 'amusement_park', settlementId: 'dreamland_entertainment', capacity: 25000, ticketPrice: 40, revenueTotal: 124000, enterable: true },
    ];
  }

  private seedStandings(): void {
    this.standings = [
      { id: 'tm_vb_royals', name: 'Vice Bay Royals', sport: 'cricket', played: 4, won: 3, points: 6 },
      { id: 'tm_mv_strikers', name: 'Metrovale Strikers', sport: 'cricket', played: 4, won: 2, points: 4 },
      { id: 'tm_vb_anchors', name: 'Bay Anchors FC', sport: 'football', played: 5, won: 3, points: 10 },
      { id: 'tm_mv_titans', name: 'Metrovale Titans FC', sport: 'football', played: 5, won: 2, points: 7 },
    ];
  }

  public getVenues(): SportsVenue118[] {
    return this.venues.map((v) => ({ ...v }));
  }

  public getStandings(): LeagueTeam118[] {
    return this.standings.map((s) => ({ ...s }));
  }

  public getMatches(): MatchResult118[] {
    return this.matches.map((m) => ({ ...m }));
  }

  public getTickets(): TicketBooking118[] {
    return this.tickets.map((t) => ({ ...t }));
  }

  public purchaseTicket(venueId: string, eventTitle: string, availableFunds: number, day: number): { ok: boolean; ticket: TicketBooking118 | null; fee: number; message: string } {
    const v = this.venues.find((x) => x.id === venueId);
    if (!v) return { ok: false, ticket: null, fee: 0, message: 'Venue not found.' };
    if (availableFunds < v.ticketPrice) return { ok: false, ticket: null, fee: 0, message: `Insufficient funds ($${v.ticketPrice} needed).` };
    v.revenueTotal += v.ticketPrice;
    const ticket: TicketBooking118 = {
      ticketId: `TKT-${String(this.ticketSeq++).padStart(4, '0')}`,
      venueId: v.id,
      venueName: v.name,
      eventTitle: eventTitle.trim() || `${v.name} Event`,
      price: v.ticketPrice,
      day,
    };
    this.tickets.unshift(ticket);
    if (this.tickets.length > 25) this.tickets.length = 25;
    return { ok: true, ticket, fee: v.ticketPrice, message: `Booked ticket ${ticket.ticketId} for ${v.name} ($${v.ticketPrice}).` };
  }

  public simulateMatch(sport: 'cricket' | 'football', day: number): MatchResult118 {
    const pair = this.standings.filter((t) => t.sport === sport);
    const home = pair[0];
    const away = pair[1];
    const seed = day * 7 + this.matchSeq * 13;
    const homeWins = seed % 2 === 0;
    const scoreLabel =
      sport === 'cricket'
        ? homeWins ? '184/5 vs 176/8' : '162/9 vs 165/4'
        : homeWins ? '2 - 1' : '1 - 2';

    const winner = homeWins ? home : away;
    if (home && away) {
      home.played += 1;
      away.played += 1;
      winner.won += 1;
      winner.points += sport === 'cricket' ? 2 : 3;
    }

    const venue = this.venues.find((v) => v.type === (sport === 'cricket' ? 'cricket_stadium' : 'football_stadium'));
    const attendance = venue ? Math.round(venue.capacity * 0.72) : 18000;
    if (venue) venue.revenueTotal += Math.round(attendance * 4);

    const match: MatchResult118 = {
      matchId: `MCH-${String(this.matchSeq++).padStart(4, '0')}`,
      sport,
      homeTeam: home?.name ?? 'Vice Bay XI',
      awayTeam: away?.name ?? 'Metrovale XI',
      scoreLabel,
      attendance,
      day,
    };
    this.matches.unshift(match);
    if (this.matches.length > 20) this.matches.length = 20;
    return match;
  }

  public stepSportsDay(day: number): { settled: boolean; match: MatchResult118 | null } {
    const cleanDay = Math.max(0, Math.floor(day));
    if (cleanDay <= this.lastSettledDay) return { settled: false, match: null };
    this.lastSettledDay = cleanDay;
    const match = this.simulateMatch(cleanDay % 2 === 0 ? 'football' : 'cricket', cleanDay);
    return { settled: true, match };
  }

  public getAuditSummary() {
    return {
      venueCount: this.venues.length,
      matchCount: this.matches.length,
      ticketCount: this.tickets.length,
      totalRevenue: Math.round(this.venues.reduce((a, v) => a + v.revenueTotal, 0)),
    };
  }

  public exportSnapshot(): SportsSnapshotP118 {
    return {
      version: 1,
      lastSettledDay: this.lastSettledDay,
      matchSeq: this.matchSeq,
      ticketSeq: this.ticketSeq,
      venues: this.venues.map((v) => ({ id: v.id, revenueTotal: v.revenueTotal })),
      standings: this.standings.map((s) => ({ ...s })),
      matches: this.matches.slice(0, 20).map((m) => ({ ...m })),
      tickets: this.tickets.slice(0, 20).map((t) => ({ ...t })),
    };
  }

  public importSnapshot(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const snap = raw as Partial<SportsSnapshotP118>;
    if (snap.version !== 1) return false;
    if (typeof snap.lastSettledDay === 'number') this.lastSettledDay = Math.max(0, Math.floor(snap.lastSettledDay));
    if (typeof snap.matchSeq === 'number') this.matchSeq = Math.max(1, Math.floor(snap.matchSeq));
    if (typeof snap.ticketSeq === 'number') this.ticketSeq = Math.max(1, Math.floor(snap.ticketSeq));
    if (Array.isArray(snap.venues)) {
      for (const item of snap.venues) {
        const target = this.venues.find((v) => v.id === item.id);
        if (target) target.revenueTotal = Math.max(0, item.revenueTotal ?? target.revenueTotal);
      }
    }
    if (Array.isArray(snap.standings) && snap.standings.length > 0) this.standings = snap.standings;
    if (Array.isArray(snap.matches)) this.matches = snap.matches.slice(0, 20);
    if (Array.isArray(snap.tickets)) this.tickets = snap.tickets.slice(0, 20);
    return true;
  }
}
