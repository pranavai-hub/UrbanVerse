import { PopulationSettlementId } from '../npcs/worldPopulation600k';
import { TransportRefMode } from './industrialManufacturingPhase105';

// ============================================================================
// PHASE 107 — ADVANCED WHOLESALE MARKETS, WAREHOUSES, LOGISTICS & DISTRIBUTION
// Connects Raw Materials -> Factories (105) -> Warehouses (107) ->
// Wholesale Markets (107) -> Retail Stores (106) -> Consumers.
// Strictly stops at Phase 107 scope inside this module.
// ============================================================================

export type WholesaleCategory107 =
  | 'food'
  | 'agriculture'
  | 'electronics'
  | 'clothing'
  | 'furniture'
  | 'construction_materials'
  | 'medical_supplies';

export type WarehouseType107 =
  | 'general_storage'
  | 'refrigerated_storage'
  | 'industrial_storage'
  | 'distribution_center';

export type ShipmentStatus107 =
  | 'pending'
  | 'loading'
  | 'in_transit'
  | 'delivered'
  | 'delayed_weather'
  | 'damaged'
  | 'cancelled';

export interface WholesaleMarket107 {
  id: string;
  name: string;
  category: WholesaleCategory107;
  settlementId: PopulationSettlementId;
  unitBulkPrice: number;
  baseBulkPrice: number;
  availableBulkUnits: number;
  vendorCount: number;
  negotiatedDiscountPct: number;
}

export interface WarehouseNode107 {
  id: string;
  name: string;
  type: WarehouseType107;
  settlementId: PopulationSettlementId;
  buildingId: string;
  capacityUnits: number;
  storedUnits: number;
  incomingUnits: number;
  outgoingUnits: number;
  conditionPct: number;
  dailyRentCost: number;
  owner: 'city' | 'company' | 'player';
  inventoryByCategory: Record<WholesaleCategory107, number>;
  staff: {
    forkliftOperators: number;
    managers: number;
    drivers: number;
    deliveryStaff: number;
  };
  lodTier: 'nearby_detailed' | 'regional_aggregated' | 'distant_statistical';
}

export interface LogisticsShipment107 {
  id: string;
  carrierName: string;
  category: WholesaleCategory107;
  fromNodeId: string;
  fromLabel: string;
  toNodeId: string;
  toLabel: string;
  destinationType: 'warehouse' | 'retail' | 'hospitality' | 'healthcare';
  quantity: number;
  transportMode: TransportRefMode;
  status: ShipmentStatus107;
  deliveryFee: number;
  etaDays: number;
  daysElapsed: number;
  inventoryApplied: boolean;
}

export interface SupplierContract107 {
  id: string;
  marketId: string;
  buyerLabel: string;
  category: WholesaleCategory107;
  weeklyUnits: number;
  lockedUnitPrice: number;
  active: boolean;
}

export interface LogisticsSnapshotP107 {
  version: 1;
  lastSettledDay: number;
  shipmentSeq: number;
  markets: Array<{ id: string; availableBulkUnits: number; unitBulkPrice: number }>;
  warehouses: Array<{
    id: string;
    storedUnits: number;
    conditionPct: number;
    inventoryByCategory: Record<WholesaleCategory107, number>;
  }>;
  shipments: LogisticsShipment107[];
  contracts: SupplierContract107[];
}

function emptyInventory(): Record<WholesaleCategory107, number> {
  return {
    food: 0,
    agriculture: 0,
    electronics: 0,
    clothing: 0,
    furniture: 0,
    construction_materials: 0,
    medical_supplies: 0,
  };
}

export class WholesaleLogisticsPhase107 {
  private markets: WholesaleMarket107[] = [];
  private warehouses: WarehouseNode107[] = [];
  private shipments: LogisticsShipment107[] = [];
  private contracts: SupplierContract107[] = [];
  private lastSettledDay = 0;
  private shipmentSeq = 1;
  private totalFreightRevenue = 0;
  private totalOperatingExpenses = 0;

  constructor() {
    this.seedMarkets();
    this.seedWarehouses();
    this.seedInitialShipmentsAndContracts();
  }

  private seedMarkets(): void {
    this.markets = [
      { id: 'whm_food_vice', name: 'Vice Bay Central Food Wholesale', category: 'food', settlementId: 'vice_bay_city', unitBulkPrice: 4.5, baseBulkPrice: 4.5, availableBulkUnits: 480, vendorCount: 28, negotiatedDiscountPct: 8 },
      { id: 'whm_agri_greenfield', name: 'Greenfield Farmers Wholesale Exchange', category: 'agriculture', settlementId: 'greenfield_farms', unitBulkPrice: 3.2, baseBulkPrice: 3.2, availableBulkUnits: 620, vendorCount: 34, negotiatedDiscountPct: 10 },
      { id: 'whm_elec_metro', name: 'Metrovale Tech Wholesale Terminal', category: 'electronics', settlementId: 'metrovale_city', unitBulkPrice: 120, baseBulkPrice: 120, availableBulkUnits: 190, vendorCount: 16, negotiatedDiscountPct: 6 },
      { id: 'whm_cloth_vice', name: 'Coral Apparel Textile Market', category: 'clothing', settlementId: 'vice_bay_city', unitBulkPrice: 28, baseBulkPrice: 28, availableBulkUnits: 260, vendorCount: 22, negotiatedDiscountPct: 12 },
      { id: 'whm_furn_evergreen', name: 'Evergreen Timber & Furniture Yard', category: 'furniture', settlementId: 'evergreen_forest', unitBulkPrice: 95, baseBulkPrice: 95, availableBulkUnits: 140, vendorCount: 14, negotiatedDiscountPct: 9 },
      { id: 'whm_const_iron', name: 'Ironridge Bulk Construction Depot', category: 'construction_materials', settlementId: 'ironridge_industrial', unitBulkPrice: 18, baseBulkPrice: 18, availableBulkUnits: 780, vendorCount: 19, negotiatedDiscountPct: 11 },
      { id: 'whm_med_port', name: 'Port Royale Medical Supply Wholesale', category: 'medical_supplies', settlementId: 'port_royale_harbor', unitBulkPrice: 22, baseBulkPrice: 22, availableBulkUnits: 310, vendorCount: 9, negotiatedDiscountPct: 5 },
    ];
  }

  private seedWarehouses(): void {
    this.warehouses = [
      {
        id: 'wh_pr_cold_a',
        name: 'Port Royale Cold Storage Hub A',
        type: 'refrigerated_storage',
        settlementId: 'port_royale_harbor',
        buildingId: 'bldg_pr_cold_warehouse_a',
        capacityUnits: 900,
        storedUnits: 460,
        incomingUnits: 0,
        outgoingUnits: 0,
        conditionPct: 96,
        dailyRentCost: 620,
        owner: 'company',
        inventoryByCategory: { ...emptyInventory(), food: 220, agriculture: 180, medical_supplies: 60 },
        staff: { forkliftOperators: 6, managers: 2, drivers: 5, deliveryStaff: 6 },
        lodTier: 'nearby_detailed',
      },
      {
        id: 'wh_pr_bonded_b',
        name: 'Port Royale Bonded Distribution Centre',
        type: 'distribution_center',
        settlementId: 'port_royale_harbor',
        buildingId: 'bldg_pr_bonded_warehouse_b',
        capacityUnits: 1200,
        storedUnits: 540,
        incomingUnits: 0,
        outgoingUnits: 0,
        conditionPct: 94,
        dailyRentCost: 790,
        owner: 'company',
        inventoryByCategory: { ...emptyInventory(), electronics: 110, clothing: 160, furniture: 90, construction_materials: 180 },
        staff: { forkliftOperators: 8, managers: 3, drivers: 8, deliveryStaff: 10 },
        lodTier: 'regional_aggregated',
      },
      {
        id: 'wh_vb_general',
        name: 'Vice Bay Freight & Parcel Annex',
        type: 'general_storage',
        settlementId: 'vice_bay_city',
        buildingId: 'prop_harbour_freight_warehouse',
        capacityUnits: 700,
        storedUnits: 310,
        incomingUnits: 0,
        outgoingUnits: 0,
        conditionPct: 92,
        dailyRentCost: 480,
        owner: 'player',
        inventoryByCategory: { ...emptyInventory(), food: 90, clothing: 80, electronics: 50, medical_supplies: 40, furniture: 50 },
        staff: { forkliftOperators: 4, managers: 1, drivers: 4, deliveryStaff: 5 },
        lodTier: 'nearby_detailed',
      },
      {
        id: 'wh_ir_industrial',
        name: 'Ironridge Heavy Industrial Yard',
        type: 'industrial_storage',
        settlementId: 'ironridge_industrial',
        buildingId: 'bldg_ir_heavy_yard',
        capacityUnits: 1500,
        storedUnits: 680,
        incomingUnits: 0,
        outgoingUnits: 0,
        conditionPct: 91,
        dailyRentCost: 540,
        owner: 'city',
        inventoryByCategory: { ...emptyInventory(), construction_materials: 520, furniture: 100, electronics: 60 },
        staff: { forkliftOperators: 7, managers: 2, drivers: 6, deliveryStaff: 5 },
        lodTier: 'distant_statistical',
      },
    ];
  }

  private seedInitialShipmentsAndContracts(): void {
    this.contracts = [
      { id: 'ctr_coral_food', marketId: 'whm_food_vice', buyerLabel: 'Coral Fresh Supermarket', category: 'food', weeklyUnits: 140, lockedUnitPrice: 4.1, active: true },
      { id: 'ctr_hospital_med', marketId: 'whm_med_port', buyerLabel: 'Vice Bay Central Hospital', category: 'medical_supplies', weeklyUnits: 60, lockedUnitPrice: 20.9, active: true },
    ];
    this.shipments = [
      {
        id: `SHP-${String(this.shipmentSeq++).padStart(4, '0')}`,
        carrierName: 'Port Royale Express Freight',
        category: 'food',
        fromNodeId: 'wh_pr_cold_a',
        fromLabel: 'Port Royale Cold Storage Hub A',
        toNodeId: 'ret_coral_supermarket',
        toLabel: 'Coral Fresh Supermarket',
        destinationType: 'retail',
        quantity: 35,
        transportMode: 'highway',
        status: 'in_transit',
        deliveryFee: 140,
        etaDays: 1,
        daysElapsed: 0,
        inventoryApplied: false,
      },
    ];
  }

  public getMarkets(): WholesaleMarket107[] {
    return this.markets.map((m) => ({ ...m }));
  }

  public getWarehouses(): WarehouseNode107[] {
    return this.warehouses.map((w) => ({
      ...w,
      inventoryByCategory: { ...w.inventoryByCategory },
      staff: { ...w.staff },
    }));
  }

  public getShipments(): LogisticsShipment107[] {
    return this.shipments.map((s) => ({ ...s }));
  }

  public getContracts(): SupplierContract107[] {
    return this.contracts.map((c) => ({ ...c }));
  }

  public receiveFactoryOrFarmSupply(
    warehouseId: string,
    category: WholesaleCategory107,
    units: number
  ): number {
    const wh = this.warehouses.find((w) => w.id === warehouseId);
    if (!wh) return 0;
    const free = Math.max(0, wh.capacityUnits - wh.storedUnits);
    const accepted = Math.min(free, Math.max(0, Math.floor(units)));
    if (accepted <= 0) return 0;
    wh.inventoryByCategory[category] += accepted;
    wh.storedUnits += accepted;
    wh.incomingUnits += accepted;
    // Also trickle stock to matching wholesale market
    const market = this.markets.find((m) => m.category === category);
    if (market) market.availableBulkUnits += Math.round(accepted * 0.45);
    return accepted;
  }

  public transferBetweenWarehouses(
    fromId: string,
    toId: string,
    category: WholesaleCategory107,
    units: number
  ): { ok: boolean; moved: number; message: string } {
    if (fromId === toId) return { ok: false, moved: 0, message: 'Source and destination warehouses match.' };
    const from = this.warehouses.find((w) => w.id === fromId);
    const to = this.warehouses.find((w) => w.id === toId);
    if (!from || !to) return { ok: false, moved: 0, message: 'Warehouse not found.' };
    const req = Math.max(1, Math.floor(units));
    const available = from.inventoryByCategory[category];
    const room = Math.max(0, to.capacityUnits - to.storedUnits);
    const moved = Math.min(req, available, room);
    if (moved <= 0) {
      return { ok: false, moved: 0, message: 'Insufficient source stock or destination capacity.' };
    }
    from.inventoryByCategory[category] -= moved;
    from.storedUnits -= moved;
    from.outgoingUnits += moved;
    to.inventoryByCategory[category] += moved;
    to.storedUnits += moved;
    to.incomingUnits += moved;
    return {
      ok: true,
      moved,
      message: `Transferred ${moved} ${category.replace('_', ' ')} units: ${from.name} → ${to.name}.`,
    };
  }

  public purchaseBulkFromMarket(
    marketId: string,
    quantity: number,
    destinationWarehouseId: string,
    availableFunds: number
  ): { ok: boolean; cost: number; moved: number; message: string } {
    const market = this.markets.find((m) => m.id === marketId);
    const wh = this.warehouses.find((w) => w.id === destinationWarehouseId);
    if (!market || !wh) return { ok: false, cost: 0, moved: 0, message: 'Market or warehouse not found.' };
    const qty = Math.max(1, Math.floor(quantity));
    if (market.availableBulkUnits < qty) {
      return { ok: false, cost: 0, moved: 0, message: `Only ${market.availableBulkUnits} bulk units available.` };
    }
    const free = Math.max(0, wh.capacityUnits - wh.storedUnits);
    if (free < qty) {
      return { ok: false, cost: 0, moved: 0, message: `Warehouse capacity exceeded (${free} free).` };
    }
    const unitPrice = market.unitBulkPrice * (1 - market.negotiatedDiscountPct / 100);
    const cost = Math.round(unitPrice * qty * 100) / 100;
    if (availableFunds < cost) {
      return { ok: false, cost: 0, moved: 0, message: `Insufficient funds ($${cost.toFixed(2)} needed).` };
    }
    market.availableBulkUnits -= qty;
    wh.inventoryByCategory[market.category] += qty;
    wh.storedUnits += qty;
    wh.incomingUnits += qty;
    this.totalFreightRevenue += cost;
    return {
      ok: true,
      cost,
      moved: qty,
      message: `Purchased ${qty} bulk ${market.category.replace('_', ' ')} units into ${wh.name} ($${cost.toFixed(2)}).`,
    };
  }

  public dispatchShipment(params: {
    fromWarehouseId: string;
    toNodeId: string;
    toLabel: string;
    destinationType: LogisticsShipment107['destinationType'];
    category: WholesaleCategory107;
    quantity: number;
    transportMode?: TransportRefMode;
  }): { ok: boolean; shipment: LogisticsShipment107 | null; message: string } {
    const wh = this.warehouses.find((w) => w.id === params.fromWarehouseId);
    if (!wh) return { ok: false, shipment: null, message: 'Origin warehouse not found.' };
    const qty = Math.max(1, Math.floor(params.quantity));
    if (wh.inventoryByCategory[params.category] < qty) {
      return {
        ok: false,
        shipment: null,
        message: `Insufficient ${params.category.replace('_', ' ')} stock in ${wh.name}.`,
      };
    }
    const mode = params.transportMode ?? 'highway';
    const fee = Math.round(qty * (mode === 'air_cargo' ? 6.5 : mode === 'highway' ? 3.5 : 2.2));
    wh.inventoryByCategory[params.category] -= qty;
    wh.storedUnits -= qty;
    wh.outgoingUnits += qty;

    const shipment: LogisticsShipment107 = {
      id: `SHP-${String(this.shipmentSeq++).padStart(4, '0')}`,
      carrierName:
        mode === 'rail_freight'
          ? 'UrbanRail Cargo Line'
          : mode === 'port_sea'
            ? 'Port Royale Marine Freight'
            : mode === 'air_cargo'
              ? 'UrbanAir Express Cargo'
              : 'Pony Express Heavy Logistics',
      category: params.category,
      fromNodeId: wh.id,
      fromLabel: wh.name,
      toNodeId: params.toNodeId,
      toLabel: params.toLabel,
      destinationType: params.destinationType,
      quantity: qty,
      transportMode: mode,
      status: 'in_transit',
      deliveryFee: fee,
      etaDays: mode === 'air_cargo' ? 1 : 1,
      daysElapsed: 0,
      inventoryApplied: false,
    };
    this.shipments.unshift(shipment);
    if (this.shipments.length > 40) this.shipments.length = 40;
    this.totalFreightRevenue += fee;
    return {
      ok: true,
      shipment,
      message: `Dispatched ${shipment.id}: ${qty} units to ${params.toLabel} (${mode.replace('_', ' ')}).`,
    };
  }

  public stepLogisticsDay(
    day: number,
    weather: string,
    inflationRateAnnual: number
  ): {
    settled: boolean;
    deliveredShipments: LogisticsShipment107[];
    delayedCount: number;
    operatingExpenses: number;
  } {
    const cleanDay = Math.max(0, Math.floor(day));
    if (cleanDay <= this.lastSettledDay) {
      return { settled: false, deliveredShipments: [], delayedCount: 0, operatingExpenses: 0 };
    }
    this.lastSettledDay = cleanDay;
    const isStorm = weather === 'storm' || weather === 'heavy_rain';
    const inflationMult = 1 + Math.max(-0.05, Math.min(0.25, inflationRateAnnual)) * 0.5;

    for (const m of this.markets) {
      const scarcity = m.availableBulkUnits < 120 ? 1.15 : 1.0;
      m.unitBulkPrice = Math.max(1, Math.round(m.baseBulkPrice * inflationMult * scarcity * 100) / 100);
    }

    let operatingExpenses = 0;
    for (const wh of this.warehouses) {
      operatingExpenses += wh.dailyRentCost;
      wh.incomingUnits = 0;
      wh.outgoingUnits = 0;
    }
    this.totalOperatingExpenses += operatingExpenses;

    const deliveredShipments: LogisticsShipment107[] = [];
    let delayedCount = 0;
    for (const s of this.shipments) {
      if (s.status === 'delivered' || s.status === 'cancelled' || s.status === 'damaged') continue;
      if (isStorm && s.transportMode === 'air_cargo') {
        s.status = 'delayed_weather';
        delayedCount++;
        continue;
      }
      s.daysElapsed += 1;
      if (s.daysElapsed >= s.etaDays) {
        s.status = 'delivered';
        if (!s.inventoryApplied) {
          s.inventoryApplied = true;
          deliveredShipments.push({ ...s });
        }
      } else {
        s.status = 'in_transit';
      }
    }

    return { settled: true, deliveredShipments, delayedCount, operatingExpenses };
  }

  public getAuditSummary() {
    return {
      marketCount: this.markets.length,
      warehouseCount: this.warehouses.length,
      totalStoredUnits: this.warehouses.reduce((a, w) => a + w.storedUnits, 0),
      totalCapacityUnits: this.warehouses.reduce((a, w) => a + w.capacityUnits, 0),
      activeShipments: this.shipments.filter((s) => s.status === 'in_transit' || s.status === 'delayed_weather').length,
      deliveredShipments: this.shipments.filter((s) => s.status === 'delivered').length,
      activeContracts: this.contracts.filter((c) => c.active).length,
      freightRevenue: Math.round(this.totalFreightRevenue * 100) / 100,
      operatingExpenses: Math.round(this.totalOperatingExpenses * 100) / 100,
    };
  }

  public exportSnapshot(): LogisticsSnapshotP107 {
    return {
      version: 1,
      lastSettledDay: this.lastSettledDay,
      shipmentSeq: this.shipmentSeq,
      markets: this.markets.map((m) => ({
        id: m.id,
        availableBulkUnits: m.availableBulkUnits,
        unitBulkPrice: m.unitBulkPrice,
      })),
      warehouses: this.warehouses.map((w) => ({
        id: w.id,
        storedUnits: w.storedUnits,
        conditionPct: w.conditionPct,
        inventoryByCategory: { ...w.inventoryByCategory },
      })),
      shipments: this.shipments.slice(0, 30).map((s) => ({ ...s })),
      contracts: this.contracts.map((c) => ({ ...c })),
    };
  }

  public importSnapshot(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const snap = raw as Partial<LogisticsSnapshotP107>;
    if (snap.version !== 1) return false;
    if (typeof snap.lastSettledDay === 'number') this.lastSettledDay = Math.max(0, Math.floor(snap.lastSettledDay));
    if (typeof snap.shipmentSeq === 'number') this.shipmentSeq = Math.max(1, Math.floor(snap.shipmentSeq));
    if (Array.isArray(snap.markets)) {
      for (const m of snap.markets) {
        const target = this.markets.find((x) => x.id === m.id);
        if (target && typeof m.availableBulkUnits === 'number') {
          target.availableBulkUnits = Math.max(0, Math.floor(m.availableBulkUnits));
          if (typeof m.unitBulkPrice === 'number' && m.unitBulkPrice > 0) target.unitBulkPrice = m.unitBulkPrice;
        }
      }
    }
    if (Array.isArray(snap.warehouses)) {
      for (const w of snap.warehouses) {
        const target = this.warehouses.find((x) => x.id === w.id);
        if (target && typeof w.storedUnits === 'number') {
          target.storedUnits = Math.max(0, Math.min(target.capacityUnits, Math.floor(w.storedUnits)));
          if (typeof w.conditionPct === 'number') target.conditionPct = Math.max(0, Math.min(100, w.conditionPct));
          if (w.inventoryByCategory && typeof w.inventoryByCategory === 'object') {
            target.inventoryByCategory = { ...emptyInventory(), ...w.inventoryByCategory };
          }
        }
      }
    }
    if (Array.isArray(snap.shipments)) {
      this.shipments = snap.shipments.slice(0, 40);
    }
    if (Array.isArray(snap.contracts)) {
      this.contracts = snap.contracts;
    }
    return true;
  }
}
