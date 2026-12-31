import { PopulationSettlementId } from '../npcs/worldPopulation600k';
import { getWorldEconomyEcosystem } from './worldEconomyEcosystemPhase105';

// ============================================================================
// PHASE 106 — ADVANCED RETAIL, SHOPPING MALLS, SUPERMARKETS & CONSUMER MARKET
// Connected to Phase 101 (global economy / inflation / demand), Phase 102
// (banking/ledger via caller), Phase 103 (commercial properties), and
// Phase 105 (factory supply). Strictly stops at Phase 106 scope inside this module.
// ============================================================================

export type RetailStoreType106 =
  | 'shopping_mall'
  | 'supermarket'
  | 'grocery'
  | 'department_store'
  | 'clothing'
  | 'electronics'
  | 'furniture'
  | 'convenience';

export type RetailCategory106 =
  | 'Groceries'
  | 'Apparel'
  | 'Electronics'
  | 'Furniture'
  | 'Provisions'
  | 'Household';

export interface RetailProduct106 {
  id: string;
  sku: string;
  storeId: string;
  name: string;
  category: RetailCategory106;
  description: string;
  basePrice: number;
  currentPrice: number;
  stock: number;
  maxStock: number;
  discountPct: number;
  returnable: boolean;
  linkedShopCatalogId?: string;
}

export interface RetailLocation106 {
  id: string;
  name: string;
  type: RetailStoreType106;
  settlementId: PopulationSettlementId;
  buildingId: string;
  linkedPropertyId: string | null;
  linkedBusinessId: string | null;
  linkedFactoryId: string | null;
  enterable: boolean;
  hasParking: boolean;
  hasFoodCourt: boolean;
  openHour: number;
  closeHour: number;
  architectureStyle: string;
  revenueTotal: number;
  operatingCostPerDay: number;
  restockPendingUnits: number;
  staffCounts: {
    shopkeepers: number;
    cashiers: number;
    security: number;
    deliveryWorkers: number;
  };
  npcCrowdCount: number;
  npcBrowsingCount: number;
  npcCheckoutCount: number;
  lodTier: 'nearby_detailed' | 'regional_aggregated' | 'distant_statistical';
}

export interface RetailBasketItem106 {
  productId: string;
  storeId: string;
  name: string;
  quantity: number;
  unitPrice: number;
}

export interface RetailReceipt106 {
  receiptId: string;
  txKey: string;
  storeId: string;
  storeName: string;
  day: number;
  items: RetailBasketItem106[];
  subtotal: number;
  discountSaved: number;
  totalPaid: number;
  paymentMethod: 'cash' | 'bank_card';
  returnedProductIds: string[];
}

export interface RetailSnapshotP106 {
  version: 1;
  lastSettledDay: number;
  seasonalSaleActive: boolean;
  stores: Array<{
    id: string;
    revenueTotal: number;
    restockPendingUnits: number;
    npcCrowdCount: number;
  }>;
  products: Array<{
    id: string;
    stock: number;
    currentPrice: number;
    discountPct: number;
  }>;
  receipts: RetailReceipt106[];
}

export interface RetailMacroInput {
  inflationRateAnnual: number;
  consumerDemandIndex: number;
  season?: 'spring' | 'summer' | 'autumn' | 'winter';
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export class RetailConsumerPhase106 {
  private stores: RetailLocation106[] = [];
  private products: RetailProduct106[] = [];
  private basket: RetailBasketItem106[] = [];
  private receipts: RetailReceipt106[] = [];
  private processedTxKeys = new Set<string>();
  private lastSettledDay = 0;
  private seasonalSaleActive = false;
  private receiptSeq = 1;

  constructor() {
    this.seedLocations();
    this.seedProducts();
  }

  private seedLocations(): void {
    this.stores = [
      {
        id: 'ret_coral_galleria_mall',
        name: 'Coral Galleria Shopping Mall',
        type: 'shopping_mall',
        settlementId: 'vice_bay_city',
        buildingId: 'bldg_coral_mall',
        linkedPropertyId: 'prop_coral_galleria_suite',
        linkedBusinessId: 'biz_neon_bites_franchise',
        linkedFactoryId: 'fac_textile_vice_bay',
        enterable: true,
        hasParking: true,
        hasFoodCourt: true,
        openHour: 9,
        closeHour: 22,
        architectureStyle: 'Coastal Glass Atrium & Palm Promenade',
        revenueTotal: 42800,
        operatingCostPerDay: 1850,
        restockPendingUnits: 0,
        staffCounts: { shopkeepers: 8, cashiers: 6, security: 4, deliveryWorkers: 3 },
        npcCrowdCount: 180,
        npcBrowsingCount: 120,
        npcCheckoutCount: 28,
        lodTier: 'nearby_detailed',
      },
      {
        id: 'ret_coral_supermarket',
        name: 'Coral Fresh Supermarket',
        type: 'supermarket',
        settlementId: 'vice_bay_city',
        buildingId: 'bldg_coral_mall',
        linkedPropertyId: 'prop_coral_galleria_suite',
        linkedBusinessId: 'biz_neon_bites_franchise',
        linkedFactoryId: 'fac_food_greenfield',
        enterable: true,
        hasParking: true,
        hasFoodCourt: false,
        openHour: 7,
        closeHour: 23,
        architectureStyle: 'Bright Modern Grocery Hall',
        revenueTotal: 29500,
        operatingCostPerDay: 920,
        restockPendingUnits: 0,
        staffCounts: { shopkeepers: 5, cashiers: 5, security: 2, deliveryWorkers: 2 },
        npcCrowdCount: 112,
        npcBrowsingCount: 74,
        npcCheckoutCount: 19,
        lodTier: 'nearby_detailed',
      },
      {
        id: 'ret_ocean_apparel',
        name: 'Ocean Drive Apparel & Tailor House',
        type: 'clothing',
        settlementId: 'vice_bay_city',
        buildingId: 'bldg_vb_luxury_boutique',
        linkedPropertyId: null,
        linkedBusinessId: null,
        linkedFactoryId: 'fac_textile_vice_bay',
        enterable: true,
        hasParking: false,
        hasFoodCourt: false,
        openHour: 10,
        closeHour: 21,
        architectureStyle: 'Art Deco Coastal Boutique',
        revenueTotal: 19400,
        operatingCostPerDay: 640,
        restockPendingUnits: 0,
        staffCounts: { shopkeepers: 4, cashiers: 2, security: 1, deliveryWorkers: 1 },
        npcCrowdCount: 48,
        npcBrowsingCount: 34,
        npcCheckoutCount: 7,
        lodTier: 'nearby_detailed',
      },
      {
        id: 'ret_metrovale_plaza',
        name: 'Metrovale Grand Plaza Mall',
        type: 'shopping_mall',
        settlementId: 'metrovale_city',
        buildingId: 'bldg_mv_grand_plaza',
        linkedPropertyId: null,
        linkedBusinessId: 'biz_vanguard_cloud_tech',
        linkedFactoryId: 'fac_elec_metrovale',
        enterable: true,
        hasParking: true,
        hasFoodCourt: true,
        openHour: 9,
        closeHour: 22,
        architectureStyle: 'Midtown Steel & Skybridge Galleria',
        revenueTotal: 54100,
        operatingCostPerDay: 2400,
        restockPendingUnits: 0,
        staffCounts: { shopkeepers: 12, cashiers: 8, security: 5, deliveryWorkers: 4 },
        npcCrowdCount: 240,
        npcBrowsingCount: 158,
        npcCheckoutCount: 42,
        lodTier: 'regional_aggregated',
      },
      {
        id: 'ret_vanguard_electronics',
        name: 'Vanguard Digital Electronics Emporium',
        type: 'electronics',
        settlementId: 'metrovale_city',
        buildingId: 'bldg_mv_electronics',
        linkedPropertyId: null,
        linkedBusinessId: 'biz_vanguard_cloud_tech',
        linkedFactoryId: 'fac_elec_metrovale',
        enterable: true,
        hasParking: true,
        hasFoodCourt: false,
        openHour: 10,
        closeHour: 21,
        architectureStyle: 'Minimalist Aluminum Tech Showroom',
        revenueTotal: 38900,
        operatingCostPerDay: 1180,
        restockPendingUnits: 0,
        staffCounts: { shopkeepers: 6, cashiers: 3, security: 2, deliveryWorkers: 2 },
        npcCrowdCount: 64,
        npcBrowsingCount: 46,
        npcCheckoutCount: 9,
        lodTier: 'regional_aggregated',
      },
      {
        id: 'ret_sunridge_furniture',
        name: 'Sunridge Hearth & Home Furniture',
        type: 'furniture',
        settlementId: 'sunridge_hills',
        buildingId: 'bldg_sr_furniture_hall',
        linkedPropertyId: null,
        linkedBusinessId: null,
        linkedFactoryId: 'fac_furn_evergreen',
        enterable: true,
        hasParking: true,
        hasFoodCourt: false,
        openHour: 9,
        closeHour: 20,
        architectureStyle: 'Timber Pavilion Showroom',
        revenueTotal: 22300,
        operatingCostPerDay: 780,
        restockPendingUnits: 0,
        staffCounts: { shopkeepers: 4, cashiers: 2, security: 1, deliveryWorkers: 3 },
        npcCrowdCount: 38,
        npcBrowsingCount: 29,
        npcCheckoutCount: 5,
        lodTier: 'distant_statistical',
      },
      {
        id: 'ret_bayview_convenience',
        name: 'Bayview 24/7 Express Mart',
        type: 'convenience',
        settlementId: 'vice_bay_city',
        buildingId: 'bldg_marina_kiosk',
        linkedPropertyId: null,
        linkedBusinessId: null,
        linkedFactoryId: 'fac_food_greenfield',
        enterable: true,
        hasParking: true,
        hasFoodCourt: false,
        openHour: 0,
        closeHour: 24,
        architectureStyle: 'Neon-Trimmed Corner Express',
        revenueTotal: 11800,
        operatingCostPerDay: 340,
        restockPendingUnits: 0,
        staffCounts: { shopkeepers: 2, cashiers: 2, security: 1, deliveryWorkers: 1 },
        npcCrowdCount: 32,
        npcBrowsingCount: 18,
        npcCheckoutCount: 8,
        lodTier: 'nearby_detailed',
      },
      {
        id: 'ret_ironridge_department',
        name: 'Ironridge Union Department Store',
        type: 'department_store',
        settlementId: 'ironridge_industrial',
        buildingId: 'bldg_ir_dept_store',
        linkedPropertyId: null,
        linkedBusinessId: null,
        linkedFactoryId: 'fac_textile_vice_bay',
        enterable: false,
        hasParking: true,
        hasFoodCourt: false,
        openHour: 9,
        closeHour: 21,
        architectureStyle: 'Brick Heritage Multi-Floor Retail',
        revenueTotal: 27600,
        operatingCostPerDay: 1050,
        restockPendingUnits: 0,
        staffCounts: { shopkeepers: 7, cashiers: 4, security: 2, deliveryWorkers: 2 },
        npcCrowdCount: 72,
        npcBrowsingCount: 49,
        npcCheckoutCount: 12,
        lodTier: 'distant_statistical',
      },
    ];
  }

  private seedProducts(): void {
    const raw: Array<Omit<RetailProduct106, 'currentPrice' | 'discountPct'>> = [
      { id: 'prod_bread_artisan', sku: 'GRO-101', storeId: 'ret_coral_supermarket', name: 'Artisan Multigrain Loaf', category: 'Groceries', description: 'Baked daily with Greenfield Valley milled wheat.', basePrice: 6, stock: 68, maxStock: 100, returnable: false },
      { id: 'prod_milk_fresh', sku: 'GRO-102', storeId: 'ret_coral_supermarket', name: 'Whole Farm Milk (1L)', category: 'Groceries', description: 'Chilled pasteurised dairy from Sunridge pastures.', basePrice: 4, stock: 84, maxStock: 120, returnable: false },
      { id: 'prod_produce_box', sku: 'GRO-103', storeId: 'ret_coral_supermarket', name: 'Organic Produce Crate', category: 'Groceries', description: 'Seasonal vegetables and orchard fruits.', basePrice: 18, stock: 42, maxStock: 60, returnable: false },
      { id: 'prod_rice_sack', sku: 'GRO-104', storeId: 'ret_coral_supermarket', name: 'Delta Jasmine Rice (5kg)', category: 'Groceries', description: 'Long-grain rice harvested from Riverview paddies.', basePrice: 14, stock: 55, maxStock: 80, returnable: true },
      { id: 'prod_coastal_jacket', sku: 'APP-201', storeId: 'ret_ocean_apparel', name: 'Vice Bay Linen Jacket', category: 'Apparel', description: 'Breathable tailored jacket designed for humid evenings.', basePrice: 145, stock: 22, maxStock: 35, returnable: true },
      { id: 'prod_running_shoes', sku: 'APP-202', storeId: 'ret_ocean_apparel', name: 'Boardwalk Stride Sneakers', category: 'Apparel', description: 'Lightweight cushioned sneakers for promenade walks.', basePrice: 95, stock: 31, maxStock: 45, returnable: true },
      { id: 'prod_mall_watch', sku: 'APP-203', storeId: 'ret_coral_galleria_mall', name: 'Solstice Chronograph Watch', category: 'Apparel', description: 'Brushed steel wristwatch sold in the Galleria atrium.', basePrice: 280, stock: 16, maxStock: 25, returnable: true },
      { id: 'prod_mall_coffee_kit', sku: 'HOU-301', storeId: 'ret_coral_galleria_mall', name: 'Home Espresso Starter Kit', category: 'Household', description: 'Compact espresso machine with ceramic cup pair.', basePrice: 190, stock: 19, maxStock: 30, returnable: true },
      { id: 'prod_smartphone_uv', sku: 'ELC-401', storeId: 'ret_vanguard_electronics', name: 'UrbanPulse X9 Smartphone', category: 'Electronics', description: 'Flagship handset built with Vanguard Semiconductor silicon.', basePrice: 699, stock: 28, maxStock: 50, returnable: true },
      { id: 'prod_laptop_pro', sku: 'ELC-402', storeId: 'ret_vanguard_electronics', name: 'Vanguard AeroBook 15', category: 'Electronics', description: 'All-day battery workstation for creators and coders.', basePrice: 1249, stock: 14, maxStock: 25, returnable: true },
      { id: 'prod_headphones', sku: 'ELC-403', storeId: 'ret_metrovale_plaza', name: 'PulseQuiet ANC Headphones', category: 'Electronics', description: 'Wireless studio headphones with noise cancellation.', basePrice: 219, stock: 34, maxStock: 60, returnable: true },
      { id: 'prod_oak_sofa', sku: 'FRN-501', storeId: 'ret_sunridge_furniture', name: 'Evergreen Oak 3-Seat Sofa', category: 'Furniture', description: 'Hand-finished timber sofa upholstered in woven linen.', basePrice: 890, stock: 10, maxStock: 18, returnable: true },
      { id: 'prod_study_desk', sku: 'FRN-502', storeId: 'ret_sunridge_furniture', name: 'Minimalist Cedar Work Desk', category: 'Furniture', description: 'Cable-routed writing desk crafted in Evergreen.', basePrice: 360, stock: 17, maxStock: 25, returnable: true },
      { id: 'prod_snack_pack', sku: 'PRV-601', storeId: 'ret_bayview_convenience', name: 'Roadtrip Snack & Water Pack', category: 'Provisions', description: 'Chilled bottled water and savoury energy snacks.', basePrice: 9, stock: 95, maxStock: 120, returnable: false },
      { id: 'prod_umbrella_compact', sku: 'PRV-602', storeId: 'ret_bayview_convenience', name: 'StormGuard Compact Umbrella', category: 'Provisions', description: 'Wind-resistant folding umbrella for coastal downpours.', basePrice: 24, stock: 40, maxStock: 60, returnable: true },
      { id: 'prod_work_boots', sku: 'APP-701', storeId: 'ret_ironridge_department', name: 'Ironridge Steel-Toe Boots', category: 'Apparel', description: 'Durable weather-sealed boots for industrial districts.', basePrice: 125, stock: 26, maxStock: 40, returnable: true },
    ];
    this.products = raw.map((p) => ({
      ...p,
      currentPrice: p.basePrice,
      discountPct: 0,
    }));
  }

  public getStores(): RetailLocation106[] {
    return this.stores.map((s) => ({ ...s, staffCounts: { ...s.staffCounts } }));
  }

  public getProducts(storeId?: string): RetailProduct106[] {
    const src = storeId ? this.products.filter((p) => p.storeId === storeId) : this.products;
    return src.map((p) => ({ ...p }));
  }

  public getBasket(): RetailBasketItem106[] {
    return this.basket.map((b) => ({ ...b }));
  }

  public getReceipts(): RetailReceipt106[] {
    return this.receipts.map((r) => ({
      ...r,
      items: r.items.map((i) => ({ ...i })),
      returnedProductIds: [...r.returnedProductIds],
    }));
  }

  public isSeasonalSaleActive(): boolean {
    return this.seasonalSaleActive;
  }

  public addToBasket(productId: string, quantity = 1): { ok: boolean; message: string } {
    const qty = Math.max(1, Math.floor(quantity));
    const product = this.products.find((p) => p.id === productId);
    if (!product) return { ok: false, message: 'Product not found.' };
    const existing = this.basket.find((b) => b.productId === productId);
    const totalRequested = (existing?.quantity ?? 0) + qty;
    if (product.stock < totalRequested) {
      return { ok: false, message: `Insufficient stock for ${product.name} (${product.stock} left).` };
    }
    if (existing) {
      existing.quantity = totalRequested;
      existing.unitPrice = product.currentPrice;
    } else {
      this.basket.push({
        productId: product.id,
        storeId: product.storeId,
        name: product.name,
        quantity: qty,
        unitPrice: product.currentPrice,
      });
    }
    return { ok: true, message: `Added ${qty}× ${product.name} to basket.` };
  }

  public removeFromBasket(productId: string): void {
    this.basket = this.basket.filter((b) => b.productId !== productId);
  }

  public clearBasket(): void {
    this.basket = [];
  }

  public getBasketSummary(): { itemCount: number; total: number } {
    let itemCount = 0;
    let total = 0;
    for (const item of this.basket) {
      itemCount += item.quantity;
      total += item.quantity * item.unitPrice;
    }
    return { itemCount, total: Math.round(total * 100) / 100 };
  }

  public checkoutBasket(
    availableFunds: number,
    paymentMethod: 'cash' | 'bank_card',
    day: number,
    txKey?: string
  ): { ok: boolean; totalPaid: number; receipt: RetailReceipt106 | null; message: string } {
    if (this.basket.length === 0) {
      return { ok: false, totalPaid: 0, receipt: null, message: 'Shopping basket is empty.' };
    }
    const key = txKey ?? `ret_tx_d${day}_${this.receiptSeq}_${this.basket.map((b) => `${b.productId}:${b.quantity}`).join(',')}`;
    if (this.processedTxKeys.has(key)) {
      return { ok: false, totalPaid: 0, receipt: null, message: 'Duplicate checkout prevented.' };
    }

    let subtotal = 0;
    let discountSaved = 0;
    for (const item of this.basket) {
      const prod = this.products.find((p) => p.id === item.productId);
      if (!prod || prod.stock < item.quantity) {
        return {
          ok: false,
          totalPaid: 0,
          receipt: null,
          message: `Stock unavailable for ${item.name}.`,
        };
      }
      subtotal += prod.basePrice * item.quantity;
      discountSaved += Math.max(0, (prod.basePrice - prod.currentPrice) * item.quantity);
    }

    const totalPaid = Math.round(this.basket.reduce((acc, i) => acc + i.unitPrice * i.quantity, 0) * 100) / 100;
    if (availableFunds < totalPaid) {
      return {
        ok: false,
        totalPaid: 0,
        receipt: null,
        message: `Insufficient funds ($${totalPaid.toFixed(2)} needed).`,
      };
    }

    // Deduct stock & credit store revenue atomically
    const itemsSnapshot: RetailBasketItem106[] = this.basket.map((b) => ({ ...b }));
    for (const item of itemsSnapshot) {
      const prod = this.products.find((p) => p.id === item.productId)!;
      prod.stock = Math.max(0, prod.stock - item.quantity);
      const store = this.stores.find((s) => s.id === item.storeId);
      if (store) {
        store.revenueTotal = Math.round((store.revenueTotal + item.unitPrice * item.quantity) * 100) / 100;
      }
    }

    const primaryStore = this.stores.find((s) => s.id === itemsSnapshot[0].storeId);
    const receipt: RetailReceipt106 = {
      receiptId: `RCPT-${String(this.receiptSeq++).padStart(4, '0')}`,
      txKey: key,
      storeId: primaryStore?.id ?? itemsSnapshot[0].storeId,
      storeName: primaryStore?.name ?? 'UrbanVerse Retail',
      day,
      items: itemsSnapshot,
      subtotal: Math.round(subtotal * 100) / 100,
      discountSaved: Math.round(discountSaved * 100) / 100,
      totalPaid,
      paymentMethod,
      returnedProductIds: [],
    };
    this.processedTxKeys.add(key);
    this.receipts.unshift(receipt);
    if (this.receipts.length > 40) this.receipts.length = 40;
    this.basket = [];

    // Mirror transaction into Phase 101 unified ledger when possible
    if (primaryStore?.linkedBusinessId) {
      try {
        getWorldEconomyEcosystem().globalEconomy.recordTransaction({
          txId: key,
          day,
          settlementId: primaryStore.settlementId,
          category: 'npc_purchase',
          amount: totalPaid,
          description: `Retail purchase ${receipt.receiptId} at ${receipt.storeName}`,
          counterpartyId: primaryStore.linkedBusinessId,
        });
      } catch {
        // Ignore if global economy singleton is uninitialized in isolated unit tests
      }
    }

    return {
      ok: true,
      totalPaid,
      receipt,
      message: `Checkout complete (${receipt.receiptId}) — Paid $${totalPaid.toFixed(2)}.`,
    };
  }

  public returnProduct(
    receiptId: string,
    productId: string
  ): { ok: boolean; refundAmount: number; message: string } {
    const receipt = this.receipts.find((r) => r.receiptId === receiptId);
    if (!receipt) return { ok: false, refundAmount: 0, message: 'Receipt not found.' };
    if (receipt.returnedProductIds.includes(productId)) {
      return { ok: false, refundAmount: 0, message: 'Product already returned on this receipt.' };
    }
    const line = receipt.items.find((i) => i.productId === productId);
    if (!line) return { ok: false, refundAmount: 0, message: 'Product not on receipt.' };
    const prod = this.products.find((p) => p.id === productId);
    if (!prod || !prod.returnable) {
      return { ok: false, refundAmount: 0, message: `${line.name} is non-returnable (perishable/consumable).` };
    }
    const refundAmount = Math.round(line.unitPrice * line.quantity * 100) / 100;
    prod.stock = Math.min(prod.maxStock, prod.stock + line.quantity);
    const store = this.stores.find((s) => s.id === line.storeId);
    if (store) {
      store.revenueTotal = Math.max(0, Math.round((store.revenueTotal - refundAmount) * 100) / 100);
    }
    receipt.returnedProductIds.push(productId);
    return {
      ok: true,
      refundAmount,
      message: `Returned ${line.quantity}× ${line.name} — Refunded $${refundAmount.toFixed(2)}.`,
    };
  }

  public receiveWholesaleRestock(storeId: string, units: number, category?: RetailCategory106): number {
    const cleanUnits = Math.max(0, Math.floor(units));
    if (cleanUnits === 0) return 0;
    const targets = this.products.filter(
      (p) => p.storeId === storeId && (!category || p.category === category)
    );
    if (targets.length === 0) return 0;
    let remaining = cleanUnits;
    let applied = 0;
    for (const p of targets) {
      if (remaining <= 0) break;
      const room = Math.max(0, p.maxStock - p.stock);
      const add = Math.min(room, Math.ceil(remaining / Math.max(1, targets.length)) + 2);
      p.stock += add;
      applied += add;
      remaining -= add;
    }
    const store = this.stores.find((s) => s.id === storeId);
    if (store) {
      store.restockPendingUnits = Math.max(0, store.restockPendingUnits - applied);
    }
    return applied;
  }

  public stepRetailDay(
    day: number,
    macro: RetailMacroInput
  ): {
    settled: boolean;
    totalNpcRevenue: number;
    shortageProducts: number;
    restockedUnits: number;
  } {
    const cleanDay = Math.max(0, Math.floor(day));
    if (cleanDay <= this.lastSettledDay) {
      return { settled: false, totalNpcRevenue: 0, shortageProducts: 0, restockedUnits: 0 };
    }
    this.lastSettledDay = cleanDay;
    this.seasonalSaleActive = macro.season === 'winter' || cleanDay % 7 === 0;

    // 1. Update dynamic pricing from Phase 101 inflation, demand & seasonal sales
    const inflationMult = 1 + clamp(macro.inflationRateAnnual, -0.05, 0.25) * 0.65;
    const demandMult = clamp(macro.consumerDemandIndex, 0.75, 1.35);

    let shortageProducts = 0;
    let totalNpcRevenue = 0;
    let restockedUnits = 0;

    for (const p of this.products) {
      const scarcityRatio = 1 - p.stock / Math.max(1, p.maxStock);
      const scarcityMult = 1 + scarcityRatio * 0.18;
      const saleDiscount = this.seasonalSaleActive && p.returnable ? 15 : 0;
      p.discountPct = saleDiscount;
      const rawPrice = p.basePrice * inflationMult * (0.85 + demandMult * 0.15) * scarcityMult;
      p.currentPrice = Math.max(1, Math.round(rawPrice * (1 - saleDiscount / 100) * 100) / 100);
      if (p.stock < Math.ceil(p.maxStock * 0.2)) {
        shortageProducts++;
      }
    }

    // 2. Aggregated NPC shopping crowds & background sales per store
    for (const store of this.stores) {
      const crowdFactor = demandMult * (this.seasonalSaleActive ? 1.22 : 1.0);
      const baseCrowd =
        store.type === 'shopping_mall' ? 185 : store.type === 'supermarket' ? 110 : 52;
      store.npcCrowdCount = Math.round(baseCrowd * crowdFactor);
      store.npcBrowsingCount = Math.round(store.npcCrowdCount * 0.65);
      store.npcCheckoutCount = Math.round(store.npcCrowdCount * 0.18);

      const storeProds = this.products.filter((p) => p.storeId === store.id);
      let storeDayRev = 0;
      for (const p of storeProds) {
        const bought = Math.min(p.stock, Math.max(1, Math.round(store.npcCheckoutCount * 0.12)));
        p.stock = Math.max(0, p.stock - bought);
        storeDayRev += bought * p.currentPrice;
        if (p.stock < p.maxStock * 0.25) {
          store.restockPendingUnits += Math.round(p.maxStock * 0.4);
        }
      }
      store.revenueTotal = Math.round((store.revenueTotal + storeDayRev) * 100) / 100;
      totalNpcRevenue += storeDayRev;

      // Auto-deliver baseline restock for distant simulated stores if pending
      if (store.lodTier === 'distant_statistical' && store.restockPendingUnits > 0) {
        restockedUnits += this.receiveWholesaleRestock(store.id, Math.min(20, store.restockPendingUnits));
      }
    }

    return {
      settled: true,
      totalNpcRevenue: Math.round(totalNpcRevenue * 100) / 100,
      shortageProducts,
      restockedUnits,
    };
  }

  public getAuditSummary() {
    const lowStock = this.products.filter((p) => p.stock < p.maxStock * 0.25).length;
    const totalRevenue = this.stores.reduce((s, x) => s + x.revenueTotal, 0);
    return {
      storeCount: this.stores.length,
      mallCount: this.stores.filter((s) => s.type === 'shopping_mall').length,
      enterableStoreCount: this.stores.filter((s) => s.enterable).length,
      productCount: this.products.length,
      lowStockProducts: lowStock,
      seasonalSaleActive: this.seasonalSaleActive,
      receiptCount: this.receipts.length,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      totalNpcCrowd: this.stores.reduce((s, x) => s + x.npcCrowdCount, 0),
    };
  }

  public exportSnapshot(): RetailSnapshotP106 {
    return {
      version: 1,
      lastSettledDay: this.lastSettledDay,
      seasonalSaleActive: this.seasonalSaleActive,
      stores: this.stores.map((s) => ({
        id: s.id,
        revenueTotal: s.revenueTotal,
        restockPendingUnits: s.restockPendingUnits,
        npcCrowdCount: s.npcCrowdCount,
      })),
      products: this.products.map((p) => ({
        id: p.id,
        stock: p.stock,
        currentPrice: p.currentPrice,
        discountPct: p.discountPct,
      })),
      receipts: this.getReceipts().slice(0, 25),
    };
  }

  public importSnapshot(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const snap = raw as Partial<RetailSnapshotP106>;
    if (snap.version !== 1) return false;
    if (typeof snap.lastSettledDay === 'number' && Number.isFinite(snap.lastSettledDay)) {
      this.lastSettledDay = Math.max(0, Math.floor(snap.lastSettledDay));
    }
    this.seasonalSaleActive = Boolean(snap.seasonalSaleActive);
    if (Array.isArray(snap.stores)) {
      for (const s of snap.stores) {
        const target = this.stores.find((x) => x.id === s.id);
        if (target && typeof s.revenueTotal === 'number') {
          target.revenueTotal = Math.max(0, s.revenueTotal);
          target.restockPendingUnits = Math.max(0, Math.floor(s.restockPendingUnits ?? 0));
          target.npcCrowdCount = Math.max(0, Math.floor(s.npcCrowdCount ?? target.npcCrowdCount));
        }
      }
    }
    if (Array.isArray(snap.products)) {
      for (const p of snap.products) {
        const target = this.products.find((x) => x.id === p.id);
        if (target && typeof p.stock === 'number') {
          target.stock = clamp(Math.floor(p.stock), 0, target.maxStock);
          if (typeof p.currentPrice === 'number' && p.currentPrice > 0) target.currentPrice = p.currentPrice;
          if (typeof p.discountPct === 'number') target.discountPct = clamp(p.discountPct, 0, 60);
        }
      }
    }
    if (Array.isArray(snap.receipts)) {
      this.receipts = snap.receipts.slice(0, 40);
      this.processedTxKeys.clear();
      for (const r of this.receipts) {
        if (r.txKey) this.processedTxKeys.add(r.txKey);
      }
    }
    return true;
  }
}
