import { PopulationSettlementId } from '../npcs/worldPopulation600k';

// ============================================================================
// PHASE 109 — ADVANCED RESTAURANTS, HOTELS, HOSPITALITY & TOURISM ECOSYSTEM
// Connected to Phase 103 properties, Phase 107 logistics deliveries, and
// Phase 108 farm/food-processing ingredient stock.
// Strictly stops at Phase 109 scope inside this module.
// ============================================================================

export type RestaurantStyle109 = 'cafe' | 'bakery' | 'fast_food' | 'fine_dining' | 'family_restaurant';
export type AccommodationType109 = 'hotel' | 'resort' | 'motel' | 'lodge' | 'guesthouse';
export type OrderStatus109 = 'queued' | 'preparing' | 'baking' | 'ready' | 'served';

export interface MenuDish109 {
  id: string;
  restaurantId: string;
  name: string;
  category: 'Starter' | 'Main' | 'Bakery' | 'Beverage' | 'Dessert';
  description: string;
  price: number;
  ingredientsNeeded: number;
}

export interface RestaurantLocation109 {
  id: string;
  name: string;
  style: RestaurantStyle109;
  settlementId: PopulationSettlementId;
  buildingId: string;
  enterable: boolean;
  ingredientStock: number;
  maxIngredientStock: number;
  revenueTotal: number;
  operatingCostPerDay: number;
  rating: number; // 1..5
  occupiedTables: number;
  totalTables: number;
  staff: { chefs: number; waiters: number; managers: number; cleaners: number };
}

export interface FoodOrder109 {
  orderId: string;
  restaurantId: string;
  restaurantName: string;
  dishId: string;
  dishName: string;
  serviceMode: 'dine_in' | 'counter' | 'takeaway';
  pricePaid: number;
  status: OrderStatus109;
  day: number;
}

export interface HotelLocation109 {
  id: string;
  name: string;
  type: AccommodationType109;
  settlementId: PopulationSettlementId;
  buildingId: string;
  linkedPropertyId: string | null;
  totalRooms: number;
  availableRooms: number;
  nightlyRate: number;
  rating: number;
  revenueTotal: number;
  staff: { receptionists: number; cleaners: number; managers: number; hotelStaff: number };
}

export interface HotelReservation109 {
  reservationId: string;
  hotelId: string;
  hotelName: string;
  guestName: string;
  nights: number;
  totalPaid: number;
  status: 'reserved' | 'checked_in' | 'checked_out';
  day: number;
}

export interface HospitalitySnapshotP109 {
  version: 1;
  lastSettledDay: number;
  orderSeq: number;
  reservationSeq: number;
  restaurants: Array<{ id: string; ingredientStock: number; revenueTotal: number; rating: number }>;
  hotels: Array<{ id: string; availableRooms: number; revenueTotal: number; rating: number }>;
  orders: FoodOrder109[];
  reservations: HotelReservation109[];
}

export class HospitalityTourismPhase109 {
  private restaurants: RestaurantLocation109[] = [];
  private menus: MenuDish109[] = [];
  private orders: FoodOrder109[] = [];
  private hotels: HotelLocation109[] = [];
  private reservations: HotelReservation109[] = [];
  private touristCount = 420;
  private lastSettledDay = 0;
  private orderSeq = 1;
  private reservationSeq = 1;

  constructor() {
    this.seedRestaurants();
    this.seedMenus();
    this.seedHotels();
  }

  private seedRestaurants(): void {
    this.restaurants = [
      { id: 'rest_seaside_bistro', name: 'Oceanfront Bistro & Artisanal Bakery', style: 'bakery', settlementId: 'vice_bay_city', buildingId: 'bldg_vb_seaside_bistro', enterable: true, ingredientStock: 95, maxIngredientStock: 160, revenueTotal: 18400, operatingCostPerDay: 520, rating: 4.7, occupiedTables: 9, totalTables: 14, staff: { chefs: 3, waiters: 4, managers: 1, cleaners: 2 } },
      { id: 'rest_solstice_dining', name: 'Solstice Bay Fine Dining & Club', style: 'fine_dining', settlementId: 'vice_bay_city', buildingId: 'bldg_solstice_club', enterable: true, ingredientStock: 74, maxIngredientStock: 130, revenueTotal: 32900, operatingCostPerDay: 980, rating: 4.9, occupiedTables: 11, totalTables: 16, staff: { chefs: 5, waiters: 6, managers: 2, cleaners: 2 } },
      { id: 'rest_neon_bites', name: 'Neon Bites Express Café', style: 'cafe', settlementId: 'vice_bay_city', buildingId: 'bldg_coral_mall', enterable: true, ingredientStock: 110, maxIngredientStock: 180, revenueTotal: 14200, operatingCostPerDay: 390, rating: 4.4, occupiedTables: 12, totalTables: 18, staff: { chefs: 2, waiters: 3, managers: 1, cleaners: 1 } },
      { id: 'rest_zenith_bakery', name: 'Zenith Lakeside Family Kitchen', style: 'family_restaurant', settlementId: 'zenith_lake', buildingId: 'bldg_zl_bistro_bakery', enterable: true, ingredientStock: 68, maxIngredientStock: 120, revenueTotal: 11600, operatingCostPerDay: 360, rating: 4.6, occupiedTables: 7, totalTables: 12, staff: { chefs: 3, waiters: 4, managers: 1, cleaners: 1 } },
      { id: 'rest_metro_burger', name: 'Metrovale Skyway Quick Grill', style: 'fast_food', settlementId: 'metrovale_city', buildingId: 'bldg_mv_quick_grill', enterable: false, ingredientStock: 140, maxIngredientStock: 220, revenueTotal: 21500, operatingCostPerDay: 480, rating: 4.2, occupiedTables: 16, totalTables: 22, staff: { chefs: 4, waiters: 2, managers: 1, cleaners: 2 } },
    ];
  }

  private seedMenus(): void {
    this.menus = [
      { id: 'dish_croissant', restaurantId: 'rest_seaside_bistro', name: 'Warm Butter Croissant & Latte', category: 'Bakery', description: 'Fresh-baked pastry with Vice Bay single-origin espresso.', price: 11, ingredientsNeeded: 2 },
      { id: 'dish_sourdough_tartine', restaurantId: 'rest_seaside_bistro', name: 'Herb Sourdough Avocado Tartine', category: 'Main', description: 'Artisanal sourdough with greenhouse herbs.', price: 16, ingredientsNeeded: 3 },
      { id: 'dish_coastal_risotto', restaurantId: 'rest_solstice_dining', name: 'Coastal Citrus Herb Risotto', category: 'Main', description: 'Slow-cooked Delta rice with roasted orchard lemon.', price: 42, ingredientsNeeded: 4 },
      { id: 'dish_tasting_platter', restaurantId: 'rest_solstice_dining', name: 'Vice Bay Chef Tasting Plate', category: 'Starter', description: 'Curated seasonal harvest tapas.', price: 28, ingredientsNeeded: 3 },
      { id: 'dish_iced_mocha', restaurantId: 'rest_neon_bites', name: 'Neon Cold Brew & Club Wrap', category: 'Beverage', description: 'Chilled espresso paired with toasted veggie wrap.', price: 13, ingredientsNeeded: 2 },
      { id: 'dish_family_pasta', restaurantId: 'rest_zenith_bakery', name: 'Lakeview Garden Herb Pasta', category: 'Main', description: 'Handmade pasta with farm tomatoes and basil.', price: 22, ingredientsNeeded: 3 },
      { id: 'dish_grill_combo', restaurantId: 'rest_metro_burger', name: 'Skyway Grilled Melt Combo', category: 'Main', description: 'Hot toasted melt with seasoned potato wedges.', price: 14, ingredientsNeeded: 2 },
    ];
  }

  private seedHotels(): void {
    this.hotels = [
      { id: 'htl_grand_vice_bay', name: 'Grand Vice Bay Hotel & Suites', type: 'hotel', settlementId: 'vice_bay_city', buildingId: 'bldg_palm_hotel', linkedPropertyId: 'prop_grand_vice_bay_hotel', totalRooms: 48, availableRooms: 22, nightlyRate: 240, rating: 4.8, revenueTotal: 64200, staff: { receptionists: 4, cleaners: 8, managers: 2, hotelStaff: 10 } },
      { id: 'htl_zenith_resort', name: 'Zenith Lake Grand Resort', type: 'resort', settlementId: 'zenith_lake', buildingId: 'bldg_zl_grand_hotel', linkedPropertyId: null, totalRooms: 36, availableRooms: 18, nightlyRate: 290, rating: 4.9, revenueTotal: 51800, staff: { receptionists: 3, cleaners: 6, managers: 2, hotelStaff: 9 } },
      { id: 'htl_paradise_motel', name: 'Paradise Palms Highway Motel', type: 'motel', settlementId: 'paradise_beach', buildingId: 'bldg_pb_motel', linkedPropertyId: null, totalRooms: 24, availableRooms: 14, nightlyRate: 95, rating: 4.1, revenueTotal: 14900, staff: { receptionists: 2, cleaners: 3, managers: 1, hotelStaff: 3 } },
      { id: 'htl_frostpeak_lodge', name: 'Frostpeak Alpine Timber Lodge', type: 'lodge', settlementId: 'frostpeak_mountains', buildingId: 'bldg_fp_lodge', linkedPropertyId: null, totalRooms: 20, availableRooms: 11, nightlyRate: 185, rating: 4.6, revenueTotal: 22300, staff: { receptionists: 2, cleaners: 4, managers: 1, hotelStaff: 4 } },
      { id: 'htl_riverview_guest', name: 'Riverview Willow Guesthouse', type: 'guesthouse', settlementId: 'riverview_town', buildingId: 'bldg_rv_guesthouse', linkedPropertyId: null, totalRooms: 10, availableRooms: 6, nightlyRate: 78, rating: 4.5, revenueTotal: 6800, staff: { receptionists: 1, cleaners: 2, managers: 1, hotelStaff: 1 } },
    ];
  }

  public getRestaurants(): RestaurantLocation109[] {
    return this.restaurants.map((r) => ({ ...r, staff: { ...r.staff } }));
  }

  public getMenus(restaurantId?: string): MenuDish109[] {
    const src = restaurantId ? this.menus.filter((m) => m.restaurantId === restaurantId) : this.menus;
    return src.map((m) => ({ ...m }));
  }

  public getOrders(): FoodOrder109[] {
    return this.orders.map((o) => ({ ...o }));
  }

  public getHotels(): HotelLocation109[] {
    return this.hotels.map((h) => ({ ...h, staff: { ...h.staff } }));
  }

  public getReservations(): HotelReservation109[] {
    return this.reservations.map((r) => ({ ...r }));
  }

  public deliverIngredients(restaurantId: string, units: number): number {
    const r = this.restaurants.find((x) => x.id === restaurantId) ?? this.restaurants[0];
    if (!r) return 0;
    const room = Math.max(0, r.maxIngredientStock - r.ingredientStock);
    const added = Math.min(room, Math.max(0, Math.floor(units)));
    r.ingredientStock += added;
    return added;
  }

  public placeFoodOrder(
    dishId: string,
    serviceMode: FoodOrder109['serviceMode'],
    availableFunds: number,
    day: number
  ): { ok: boolean; order: FoodOrder109 | null; pricePaid: number; message: string } {
    const dish = this.menus.find((m) => m.id === dishId);
    if (!dish) return { ok: false, order: null, pricePaid: 0, message: 'Menu item not found.' };
    const rest = this.restaurants.find((r) => r.id === dish.restaurantId);
    if (!rest) return { ok: false, order: null, pricePaid: 0, message: 'Restaurant not found.' };
    if (rest.ingredientStock < dish.ingredientsNeeded) {
      return {
        ok: false,
        order: null,
        pricePaid: 0,
        message: `${rest.name} is out of required ingredients (${rest.ingredientStock} left).`,
      };
    }
    if (availableFunds < dish.price) {
      return {
        ok: false,
        order: null,
        pricePaid: 0,
        message: `Insufficient funds ($${dish.price} needed).`,
      };
    }
    rest.ingredientStock -= dish.ingredientsNeeded;
    rest.revenueTotal += dish.price;
    const order: FoodOrder109 = {
      orderId: `ORD-${String(this.orderSeq++).padStart(4, '0')}`,
      restaurantId: rest.id,
      restaurantName: rest.name,
      dishId: dish.id,
      dishName: dish.name,
      serviceMode,
      pricePaid: dish.price,
      status: 'preparing',
      day,
    };
    this.orders.unshift(order);
    if (this.orders.length > 30) this.orders.length = 30;
    return {
      ok: true,
      order,
      pricePaid: dish.price,
      message: `Ordered ${dish.name} (${serviceMode.replace('_', ' ')}) at ${rest.name} — $${dish.price}.`,
    };
  }

  public advanceOrderStatus(orderId: string): { ok: boolean; status: OrderStatus109 | null } {
    const order = this.orders.find((o) => o.orderId === orderId);
    if (!order) return { ok: false, status: null };
    const flow: OrderStatus109[] = ['queued', 'preparing', 'baking', 'ready', 'served'];
    const idx = flow.indexOf(order.status);
    if (idx < flow.length - 1) order.status = flow[idx + 1];
    return { ok: true, status: order.status };
  }

  public bookHotelRoom(
    hotelId: string,
    nights: number,
    guestName: string,
    availableFunds: number,
    day: number
  ): { ok: boolean; reservation: HotelReservation109 | null; totalPaid: number; message: string } {
    const hotel = this.hotels.find((h) => h.id === hotelId);
    if (!hotel) return { ok: false, reservation: null, totalPaid: 0, message: 'Hotel not found.' };
    if (hotel.availableRooms <= 0) {
      return { ok: false, reservation: null, totalPaid: 0, message: `${hotel.name} is fully booked.` };
    }
    const cleanNights = Math.max(1, Math.min(14, Math.floor(nights)));
    const existingActive = this.reservations.find(
      (r) => r.hotelId === hotelId && r.guestName === guestName && r.status !== 'checked_out'
    );
    if (existingActive) {
      return { ok: false, reservation: null, totalPaid: 0, message: `Active reservation already exists (${existingActive.reservationId}).` };
    }
    const totalPaid = cleanNights * hotel.nightlyRate;
    if (availableFunds < totalPaid) {
      return { ok: false, reservation: null, totalPaid: 0, message: `Insufficient funds ($${totalPaid} needed).` };
    }
    hotel.availableRooms -= 1;
    hotel.revenueTotal += totalPaid;
    const reservation: HotelReservation109 = {
      reservationId: `RES-${String(this.reservationSeq++).padStart(4, '0')}`,
      hotelId: hotel.id,
      hotelName: hotel.name,
      guestName,
      nights: cleanNights,
      totalPaid,
      status: 'reserved',
      day,
    };
    this.reservations.unshift(reservation);
    return {
      ok: true,
      reservation,
      totalPaid,
      message: `Reserved ${cleanNights} night(s) at ${hotel.name} (${reservation.reservationId}) — $${totalPaid}.`,
    };
  }

  public checkInReservation(reservationId: string): { ok: boolean; message: string } {
    const res = this.reservations.find((r) => r.reservationId === reservationId);
    if (!res || res.status !== 'reserved') return { ok: false, message: 'Reservation not ready for check-in.' };
    res.status = 'checked_in';
    return { ok: true, message: `Checked in to ${res.hotelName} (${res.reservationId}).` };
  }

  public checkOutReservation(reservationId: string): { ok: boolean; message: string } {
    const res = this.reservations.find((r) => r.reservationId === reservationId);
    if (!res || res.status === 'checked_out') return { ok: false, message: 'Reservation already checked out.' };
    res.status = 'checked_out';
    const hotel = this.hotels.find((h) => h.id === res.hotelId);
    if (hotel) hotel.availableRooms = Math.min(hotel.totalRooms, hotel.availableRooms + 1);
    return { ok: true, message: `Checked out of ${res.hotelName} (${res.reservationId}).` };
  }

  public stepHospitalityDay(
    day: number,
    options: { season?: 'spring' | 'summer' | 'autumn' | 'winter'; demandIndex: number }
  ): { settled: boolean; hospitalityRevenue: number } {
    const cleanDay = Math.max(0, Math.floor(day));
    if (cleanDay <= this.lastSettledDay) return { settled: false, hospitalityRevenue: 0 };
    this.lastSettledDay = cleanDay;

    const seasonMult = options.season === 'summer' ? 1.25 : options.season === 'winter' ? 0.9 : 1.05;
    this.touristCount = Math.round(420 * seasonMult * Math.max(0.75, Math.min(1.35, options.demandIndex)));

    let hospitalityRevenue = 0;
    for (const r of this.restaurants) {
      const meals = Math.min(r.ingredientStock, Math.max(4, Math.round(this.touristCount * 0.03)));
      r.ingredientStock = Math.max(0, r.ingredientStock - meals);
      const rev = meals * 18;
      r.revenueTotal += rev;
      hospitalityRevenue += rev;
      r.occupiedTables = Math.min(r.totalTables, Math.max(2, Math.round(r.totalTables * 0.55 * seasonMult)));
    }
    for (const h of this.hotels) {
      const occupied = h.totalRooms - h.availableRooms;
      const rev = Math.round(occupied * h.nightlyRate * 0.35);
      h.revenueTotal += rev;
      hospitalityRevenue += rev;
    }
    for (const o of this.orders) {
      if (o.status !== 'served') o.status = 'served';
    }
    return { settled: true, hospitalityRevenue };
  }

  public getAuditSummary() {
    return {
      restaurantCount: this.restaurants.length,
      hotelCount: this.hotels.length,
      menuItemCount: this.menus.length,
      activeOrders: this.orders.filter((o) => o.status !== 'served').length,
      activeReservations: this.reservations.filter((r) => r.status !== 'checked_out').length,
      touristCount: this.touristCount,
      totalRevenue: Math.round(
        this.restaurants.reduce((a, r) => a + r.revenueTotal, 0) +
          this.hotels.reduce((a, h) => a + h.revenueTotal, 0)
      ),
    };
  }

  public exportSnapshot(): HospitalitySnapshotP109 {
    return {
      version: 1,
      lastSettledDay: this.lastSettledDay,
      orderSeq: this.orderSeq,
      reservationSeq: this.reservationSeq,
      restaurants: this.restaurants.map((r) => ({ id: r.id, ingredientStock: r.ingredientStock, revenueTotal: r.revenueTotal, rating: r.rating })),
      hotels: this.hotels.map((h) => ({ id: h.id, availableRooms: h.availableRooms, revenueTotal: h.revenueTotal, rating: h.rating })),
      orders: this.orders.slice(0, 25).map((o) => ({ ...o })),
      reservations: this.reservations.slice(0, 20).map((r) => ({ ...r })),
    };
  }

  public importSnapshot(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const snap = raw as Partial<HospitalitySnapshotP109>;
    if (snap.version !== 1) return false;
    if (typeof snap.lastSettledDay === 'number') this.lastSettledDay = Math.max(0, Math.floor(snap.lastSettledDay));
    if (typeof snap.orderSeq === 'number') this.orderSeq = Math.max(1, Math.floor(snap.orderSeq));
    if (typeof snap.reservationSeq === 'number') this.reservationSeq = Math.max(1, Math.floor(snap.reservationSeq));
    if (Array.isArray(snap.restaurants)) {
      for (const r of snap.restaurants) {
        const target = this.restaurants.find((x) => x.id === r.id);
        if (target) {
          target.ingredientStock = Math.max(0, Math.min(target.maxIngredientStock, Math.floor(r.ingredientStock ?? target.ingredientStock)));
          target.revenueTotal = Math.max(0, r.revenueTotal ?? target.revenueTotal);
        }
      }
    }
    if (Array.isArray(snap.hotels)) {
      for (const h of snap.hotels) {
        const target = this.hotels.find((x) => x.id === h.id);
        if (target) {
          target.availableRooms = Math.max(0, Math.min(target.totalRooms, Math.floor(h.availableRooms ?? target.availableRooms)));
          target.revenueTotal = Math.max(0, h.revenueTotal ?? target.revenueTotal);
        }
      }
    }
    if (Array.isArray(snap.orders)) this.orders = snap.orders.slice(0, 30);
    if (Array.isArray(snap.reservations)) this.reservations = snap.reservations.slice(0, 20);
    return true;
  }
}
