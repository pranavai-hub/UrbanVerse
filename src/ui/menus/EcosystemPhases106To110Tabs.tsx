'use client';

import React, { useState } from 'react';
import {
  Ambulance,
  CalendarPlus,
  CheckCircle2,
  Droplets,
  HeartPulse,
  Hotel,
  Package,
  ShoppingBag,
  ShoppingCart,
  Sprout,
  Truck,
  UtensilsCrossed,
  Warehouse,
} from 'lucide-react';
import { TransactionCategory } from '../../game/economy/EconomyManager';
import { WorldEcosystemPhase106To110 } from '../../game/economy/worldEcosystemPhase106To110';

export type ExtendedHubTab = 'retail' | 'logistics' | 'farms' | 'hospitality' | 'health';

interface EcosystemPhases106To110TabsProps {
  tab: ExtendedHubTab;
  eco110: WorldEcosystemPhase106To110;
  credits: number;
  bankBalance: number;
  day: number;
  applyStoreBalanceChange: (
    deltaCredits: number,
    deltaBank: number,
    category: TransactionCategory,
    description: string
  ) => void;
  onFeedback: (msg: string) => void;
  onMutate: () => void;
}

export const EcosystemPhases106To110Tabs: React.FC<EcosystemPhases106To110TabsProps> = ({
  tab,
  eco110,
  credits,
  bankBalance,
  day,
  applyStoreBalanceChange,
  onFeedback,
  onMutate,
}) => {
  const [selectedStoreId, setSelectedStoreId] = useState('ret_coral_supermarket');
  const [selectedRestId, setSelectedRestId] = useState('rest_seaside_bistro');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'bank_card'>('bank_card');

  const notifyAndSave = (msg: string) => {
    eco110.saveToLocalStorage();
    onFeedback(msg);
    onMutate();
  };

  if (tab === 'retail') {
    const stores = eco110.retail.getStores();
    const products = eco110.retail.getProducts(selectedStoreId);
    const basket = eco110.retail.getBasket();
    const summary = eco110.retail.getBasketSummary();
    const receipts = eco110.retail.getReceipts();
    const audit = eco110.retail.getAuditSummary();

    return (
      <div className="space-y-3" data-testid="hub-panel-retail">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
            <div className="text-slate-400">Retail Locations</div>
            <div className="text-white font-display font-bold">{audit.storeCount} ({audit.mallCount} Malls)</div>
          </div>
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
            <div className="text-slate-400">Active Shoppers</div>
            <div className="text-emerald-300 font-display font-bold">{audit.totalNpcCrowd} NPCs</div>
          </div>
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
            <div className="text-slate-400">Low Stock Items</div>
            <div className="text-amber-300 font-display font-bold">{audit.lowStockProducts}</div>
          </div>
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
            <div className="text-slate-400">Retail Revenue</div>
            <div className="text-sky-300 font-display font-bold">${Math.round(audit.totalRevenue).toLocaleString()}</div>
          </div>
        </div>

        {/* Store picker */}
        <div className="flex flex-wrap gap-1.5">
          {stores.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setSelectedStoreId(st.id)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer border ${
                selectedStoreId === st.id
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                  : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-900'
              }`}
            >
              {st.name}
            </button>
          ))}
        </div>

        {/* Products & Basket */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          <div className="lg:col-span-2 space-y-2">
            {products.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-2 rounded-lg bg-slate-950 border border-slate-800 p-2.5"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white truncate">
                    {p.name}{' '}
                    {p.discountPct > 0 && (
                      <span className="text-[10px] text-amber-300 font-mono-tabular">-{p.discountPct}%</span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">{p.description}</div>
                  <div className="text-[10px] font-mono-tabular text-slate-400 mt-0.5">
                    SKU {p.sku} · Stock {p.stock}/{p.maxStock} · {p.returnable ? 'Returnable' : 'Consumable'}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-mono-tabular font-bold text-emerald-300">
                    ${p.currentPrice.toFixed(2)}
                  </span>
                  <button
                    type="button"
                    data-testid={`add-basket-${p.id}`}
                    onClick={() => {
                      const res = eco110.retail.addToBasket(p.id, 1);
                      notifyAndSave(res.message);
                    }}
                    className="px-2 py-1 rounded bg-sky-500 hover:bg-sky-400 text-slate-950 text-[11px] font-bold cursor-pointer"
                  >
                    + Add
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Basket & Checkout */}
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs font-display font-bold text-white">
              <span className="inline-flex items-center gap-1.5">
                <ShoppingCart className="w-3.5 h-3.5 text-emerald-400" />
                Basket ({summary.itemCount})
              </span>
              <span className="font-mono-tabular text-emerald-300">${summary.total.toFixed(2)}</span>
            </div>
            <div className="space-y-1 max-h-36 overflow-y-auto text-[11px]">
              {basket.length === 0 ? (
                <div className="text-slate-500">Add products from any store to checkout.</div>
              ) : (
                basket.map((item) => (
                  <div key={item.productId} className="flex items-center justify-between gap-2 text-slate-200">
                    <span className="truncate">{item.quantity}× {item.name}</span>
                    <button
                      type="button"
                      onClick={() => {
                        eco110.retail.removeFromBasket(item.productId);
                        notifyAndSave(`Removed ${item.name}.`);
                      }}
                      className="text-rose-400 hover:text-rose-300 text-[10px] cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ))
              )}
            </div>
            <div className="flex gap-1.5 text-[10px]">
              <button
                type="button"
                onClick={() => setPaymentMethod('bank_card')}
                className={`flex-1 py-1 rounded border cursor-pointer ${
                  paymentMethod === 'bank_card' ? 'bg-sky-500/20 border-sky-400 text-sky-200' : 'border-slate-800 text-slate-400'
                }`}
              >
                Bank (${Math.round(bankBalance).toLocaleString()})
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('cash')}
                className={`flex-1 py-1 rounded border cursor-pointer ${
                  paymentMethod === 'cash' ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200' : 'border-slate-800 text-slate-400'
                }`}
              >
                Cash (${Math.round(credits).toLocaleString()})
              </button>
            </div>
            <button
              type="button"
              data-testid="retail-checkout-btn"
              onClick={() => {
                const funds = paymentMethod === 'cash' ? credits : bankBalance;
                const res = eco110.retail.checkoutBasket(funds, paymentMethod, day);
                if (res.ok && res.receipt) {
                  applyStoreBalanceChange(
                    paymentMethod === 'cash' ? -res.totalPaid : 0,
                    paymentMethod === 'bank_card' ? -res.totalPaid : 0,
                    'Shop Purchase',
                    `Retail ${res.receipt.receiptId} at ${res.receipt.storeName}`
                  );
                }
                notifyAndSave(res.message);
              }}
              className="w-full py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-xs cursor-pointer inline-flex items-center justify-center gap-1"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              Checkout
            </button>
            {receipts.length > 0 && (
              <div className="pt-2 border-t border-slate-800 space-y-1">
                <div className="text-[10px] font-bold text-slate-400 uppercase">Recent Receipts</div>
                {receipts.slice(0, 3).map((r) => (
                  <div key={r.receiptId} className="text-[10px] text-slate-300 flex justify-between items-center gap-1">
                    <span className="truncate">{r.receiptId} · ${r.totalPaid.toFixed(2)}</span>
                    {r.items[0] && !r.returnedProductIds.includes(r.items[0].productId) && (
                      <button
                        type="button"
                        onClick={() => {
                          const ret = eco110.retail.returnProduct(r.receiptId, r.items[0].productId);
                          if (ret.ok) {
                            applyStoreBalanceChange(
                              r.paymentMethod === 'cash' ? ret.refundAmount : 0,
                              r.paymentMethod === 'bank_card' ? ret.refundAmount : 0,
                              'Shop Purchase',
                              `Return refund ${r.receiptId}`
                            );
                          }
                          notifyAndSave(ret.message);
                        }}
                        className="text-amber-300 hover:text-amber-200 underline cursor-pointer shrink-0"
                      >
                        Return
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (tab === 'logistics') {
    const markets = eco110.logistics.getMarkets();
    const warehouses = eco110.logistics.getWarehouses();
    const shipments = eco110.logistics.getShipments();
    const audit = eco110.logistics.getAuditSummary();

    return (
      <div className="space-y-3" data-testid="hub-panel-logistics">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
            <div className="text-slate-400">Wholesale Markets</div>
            <div className="text-white font-display font-bold">{audit.marketCount}</div>
          </div>
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
            <div className="text-slate-400">Warehouse Stock</div>
            <div className="text-emerald-300 font-display font-bold">{audit.totalStoredUnits} / {audit.totalCapacityUnits}</div>
          </div>
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
            <div className="text-slate-400">Active Shipments</div>
            <div className="text-amber-300 font-display font-bold">{audit.activeShipments}</div>
          </div>
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
            <div className="text-slate-400">Delivered</div>
            <div className="text-sky-300 font-display font-bold">{audit.deliveredShipments}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <div className="space-y-2">
            <div className="text-xs font-display font-bold text-white flex items-center gap-1.5">
              <Warehouse className="w-3.5 h-3.5 text-sky-400" />
              Warehouses & Storage Hubs
            </div>
            {warehouses.map((w) => (
              <div key={w.id} className="rounded-lg bg-slate-950 border border-slate-800 p-2.5 flex justify-between items-center gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white truncate">{w.name}</div>
                  <div className="text-[10px] font-mono-tabular text-slate-400">
                    {w.type.replace(/_/g, ' ')} · {w.storedUnits}/{w.capacityUnits} u · Cond {w.conditionPct}%
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const res = eco110.logistics.dispatchShipment({
                      fromWarehouseId: w.id,
                      toNodeId: w.type === 'refrigerated_storage' ? 'ret_coral_supermarket' : 'ret_coral_galleria_mall',
                      toLabel: w.type === 'refrigerated_storage' ? 'Coral Fresh Supermarket' : 'Coral Galleria Mall',
                      destinationType: 'retail',
                      category: w.inventoryByCategory.food >= 10 ? 'food' : w.inventoryByCategory.clothing >= 10 ? 'clothing' : 'construction_materials',
                      quantity: 10,
                      transportMode: 'highway',
                    });
                    notifyAndSave(res.message);
                  }}
                  className="px-2 py-1 rounded bg-sky-500 hover:bg-sky-400 text-slate-950 text-[10px] font-bold shrink-0 cursor-pointer"
                >
                  Dispatch 10u
                </button>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <div className="text-xs font-display font-bold text-white flex items-center gap-1.5">
              <Package className="w-3.5 h-3.5 text-emerald-400" />
              Wholesale Markets (Bulk Buy)
            </div>
            {markets.slice(0, 5).map((m) => (
              <div key={m.id} className="rounded-lg bg-slate-950 border border-slate-800 p-2.5 flex justify-between items-center gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white truncate">{m.name}</div>
                  <div className="text-[10px] font-mono-tabular text-slate-400">
                    {m.availableBulkUnits} u avail · ${m.unitBulkPrice.toFixed(2)}/u (-{m.negotiatedDiscountPct}%)
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const res = eco110.logistics.purchaseBulkFromMarket(m.id, 10, 'wh_vb_general', bankBalance);
                    if (res.ok) {
                      applyStoreBalanceChange(0, -res.cost, 'Bank Transfer', `Wholesale bulk buy: ${m.name}`);
                    }
                    notifyAndSave(res.message);
                  }}
                  className="px-2 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] font-bold shrink-0 cursor-pointer"
                >
                  Buy 10u
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
          <div className="text-xs font-display font-bold text-white mb-1 flex items-center gap-1.5">
            <Truck className="w-3.5 h-3.5 text-amber-300" />
            Active & Recent Shipments
          </div>
          <div className="space-y-1 text-[11px] font-mono-tabular text-slate-300 max-h-28 overflow-y-auto">
            {shipments.slice(0, 6).map((s) => (
              <div key={s.id} className="flex flex-wrap justify-between gap-2">
                <span>{s.id}: {s.fromLabel} → {s.toLabel} ({s.quantity}u)</span>
                <span className={s.status === 'delivered' ? 'text-emerald-400' : 'text-amber-300'}>
                  {s.transportMode} · {s.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (tab === 'farms') {
    const fields = eco110.agriculture.getFields();
    const herds = eco110.agriculture.getHerds();
    const plants = eco110.agriculture.getFoodPlants();
    const audit = eco110.agriculture.getAuditSummary();

    return (
      <div className="space-y-3" data-testid="hub-panel-farms">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
            <div className="text-slate-400">Crop Fields</div>
            <div className="text-white font-display font-bold">{audit.fieldCount} ({audit.readyToHarvest} Ready)</div>
          </div>
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
            <div className="text-slate-400">Livestock Herds</div>
            <div className="text-emerald-300 font-display font-bold">{audit.totalLivestockHead} head</div>
          </div>
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
            <div className="text-slate-400">Food Plants</div>
            <div className="text-sky-300 font-display font-bold">{audit.processingPlantCount}</div>
          </div>
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
            <div className="text-slate-400">Harvested Total</div>
            <div className="text-amber-300 font-display font-bold">{audit.harvestedTotalUnits} u</div>
          </div>
        </div>

        <div className="space-y-2">
          {fields.map((f) => (
            <div key={f.id} className="rounded-lg bg-slate-950 border border-slate-800 p-2.5 flex flex-wrap justify-between items-center gap-2">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                  <Sprout className="w-3.5 h-3.5 text-emerald-400" />
                  {f.name} ({f.crop})
                </div>
                <div className="text-[10px] font-mono-tabular text-slate-400">
                  Stage: {f.stage} ({Math.round(f.growthProgress01 * 100)}%) · Quality {f.qualityPct}% · Yield {f.yieldUnitsReady}u
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const res = eco110.agriculture.toggleIrrigation(f.id);
                    notifyAndSave(res.message);
                  }}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${
                    f.irrigationOn ? 'bg-sky-500/20 text-sky-300 border border-sky-400/50' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  <Droplets className="w-3 h-3" />
                  {f.irrigationOn ? 'Irrig ON' : 'Irrig OFF'}
                </button>
                <button
                  type="button"
                  disabled={f.stage !== 'harvesting'}
                  onClick={() => {
                    const res = eco110.agriculture.harvestField(f.id, day);
                    if (res.ok) {
                      applyStoreBalanceChange(0, Math.round(res.revenue), 'Business Dividend', `Harvested ${res.harvestedUnits} ${f.crop} units`);
                    }
                    notifyAndSave(res.message);
                  }}
                  className="px-2 py-1 rounded bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-[10px] font-bold cursor-pointer"
                >
                  Harvest
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5 space-y-1">
            <div className="font-display font-bold text-white">Livestock Herds</div>
            {herds.map((h) => (
              <div key={h.id} className="flex justify-between text-slate-300 font-mono-tabular">
                <span>{h.species} ({h.headCount})</span>
                <span className="text-emerald-400">{h.activity} · {h.dailyProduceUnits}u/d</span>
              </div>
            ))}
          </div>
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5 space-y-1">
            <div className="font-display font-bold text-white">Food Processing Facilities</div>
            {plants.map((p) => (
              <div key={p.id} className="flex justify-between text-slate-300 font-mono-tabular">
                <span className="truncate">{p.name}</span>
                <span className="text-sky-300 shrink-0">{p.finishedFoodStock}u ready</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (tab === 'hospitality') {
    const restaurants = eco110.hospitality.getRestaurants();
    const menu = eco110.hospitality.getMenus(selectedRestId);
    const hotels = eco110.hospitality.getHotels();
    const reservations = eco110.hospitality.getReservations();
    const orders = eco110.hospitality.getOrders();
    const audit = eco110.hospitality.getAuditSummary();

    return (
      <div className="space-y-3" data-testid="hub-panel-hospitality">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
            <div className="text-slate-400">Restaurants</div>
            <div className="text-white font-display font-bold">{audit.restaurantCount}</div>
          </div>
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
            <div className="text-slate-400">Hotels & Resorts</div>
            <div className="text-emerald-300 font-display font-bold">{audit.hotelCount}</div>
          </div>
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
            <div className="text-slate-400">Tourists Active</div>
            <div className="text-amber-300 font-display font-bold">{audit.touristCount}</div>
          </div>
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
            <div className="text-slate-400">Active Bookings</div>
            <div className="text-sky-300 font-display font-bold">{audit.activeReservations}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <div className="space-y-2">
            <div className="text-xs font-display font-bold text-white flex items-center gap-1.5">
              <UtensilsCrossed className="w-3.5 h-3.5 text-amber-300" />
              Menus & Ordering
            </div>
            <div className="flex flex-wrap gap-1">
              {restaurants.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setSelectedRestId(r.id)}
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer border ${
                    selectedRestId === r.id ? 'bg-amber-500/20 border-amber-400 text-amber-200' : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  {r.name.split(' ')[0]} ({r.ingredientStock}u)
                </button>
              ))}
            </div>
            {menu.map((d) => (
              <div key={d.id} className="rounded-lg bg-slate-950 border border-slate-800 p-2 flex justify-between items-center gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white truncate">{d.name}</div>
                  <div className="text-[10px] text-slate-400 truncate">{d.description}</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const res = eco110.hospitality.placeFoodOrder(d.id, 'dine_in', bankBalance, day);
                    if (res.ok) {
                      applyStoreBalanceChange(0, -res.pricePaid, 'Shop Purchase', `Dining order: ${d.name}`);
                    }
                    notifyAndSave(res.message);
                  }}
                  className="px-2 py-1 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10px] font-bold shrink-0 cursor-pointer"
                >
                  Order ${d.price}
                </button>
              </div>
            ))}
            {orders.length > 0 && (
              <div className="text-[10px] text-slate-400 font-mono-tabular">
                Latest Order: {orders[0].orderId} · {orders[0].dishName} ({orders[0].status})
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="text-xs font-display font-bold text-white flex items-center gap-1.5">
              <Hotel className="w-3.5 h-3.5 text-sky-400" />
              Hotels & Reservations
            </div>
            {hotels.map((h) => (
              <div key={h.id} className="rounded-lg bg-slate-950 border border-slate-800 p-2 flex justify-between items-center gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white truncate">{h.name}</div>
                  <div className="text-[10px] font-mono-tabular text-slate-400">
                    {h.type} · {h.availableRooms}/{h.totalRooms} rooms · ${h.nightlyRate}/night
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const res = eco110.hospitality.bookHotelRoom(h.id, 1, 'Phoenix Carter', bankBalance, day);
                    if (res.ok) {
                      applyStoreBalanceChange(0, -res.totalPaid, 'Real Estate', `Hotel stay: ${h.name}`);
                    }
                    notifyAndSave(res.message);
                  }}
                  className="px-2 py-1 rounded bg-sky-500 hover:bg-sky-400 text-slate-950 text-[10px] font-bold shrink-0 cursor-pointer"
                >
                  Book 1N
                </button>
              </div>
            ))}
            {reservations.slice(0, 2).map((r) => (
              <div key={r.reservationId} className="text-[10px] text-slate-300 flex justify-between items-center">
                <span>{r.reservationId} · {r.hotelName} ({r.status})</span>
                {r.status !== 'checked_out' && (
                  <button
                    type="button"
                    onClick={() => {
                      const out = r.status === 'reserved'
                        ? eco110.hospitality.checkInReservation(r.reservationId)
                        : eco110.hospitality.checkOutReservation(r.reservationId);
                      notifyAndSave(out.message);
                    }}
                    className="text-emerald-300 underline cursor-pointer"
                  >
                    {r.status === 'reserved' ? 'Check In' : 'Check Out'}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Healthcare (Phase 110)
  const facilities = eco110.healthcare.getFacilities();
  const appointments = eco110.healthcare.getAppointments();
  const audit = eco110.healthcare.getAuditSummary();

  return (
    <div className="space-y-3" data-testid="hub-panel-health">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
          <div className="text-slate-400">Facilities</div>
          <div className="text-white font-display font-bold">{audit.facilityCount} ({audit.hospitalCount} Hospitals)</div>
        </div>
        <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
          <div className="text-slate-400">Available Beds</div>
          <div className="text-emerald-300 font-display font-bold">{audit.availableBeds} / {audit.totalBeds}</div>
        </div>
        <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
          <div className="text-slate-400">Public Health</div>
          <div className="text-sky-300 font-display font-bold">{audit.communityHealthPct}%</div>
        </div>
        <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
          <div className="text-slate-400">Sanitation Index</div>
          <div className="text-amber-300 font-display font-bold">{audit.sanitationIndexPct}%</div>
        </div>
      </div>

      <div className="space-y-2">
        {facilities.map((f) => (
          <div key={f.id} className="rounded-lg bg-slate-950 border border-slate-800 p-2.5 flex flex-wrap justify-between items-center gap-2">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                <HeartPulse className="w-3.5 h-3.5 text-rose-400" />
                {f.name}
              </div>
              <div className="text-[10px] font-mono-tabular text-slate-400">
                {f.ownership} · Queue {f.waitingQueueCount} · Supplies {f.medicalSupplyStock}/{f.maxSupplyStock}
                {f.totalBeds > 0 ? ` · Beds ${f.availableBeds}/${f.totalBeds}` : ''}
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const dept = f.departments[0] ?? 'general_medicine';
                  const res = eco110.healthcare.scheduleAppointment(f.id, dept, 'Phoenix Carter', bankBalance, day);
                  if (res.ok) {
                    applyStoreBalanceChange(0, -res.fee, 'Civic Service', `Medical visit: ${f.name}`);
                  }
                  notifyAndSave(res.message);
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-sky-500 hover:bg-sky-400 text-slate-950 text-[10px] font-bold cursor-pointer"
              >
                <CalendarPlus className="w-3 h-3" />
                Book Visit
              </button>
              {f.departments.includes('emergency') && (
                <button
                  type="button"
                  onClick={() => {
                    const d = eco110.healthcare.dispatchAmbulance(f.id, 'Vice Bay Central', day);
                    notifyAndSave(`Dispatched ambulance ${d.dispatchId} from ${f.name}.`);
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-rose-500 hover:bg-rose-400 text-white text-[10px] font-bold cursor-pointer"
                >
                  <Ambulance className="w-3 h-3" />
                  EMS
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {appointments.length > 0 && (
        <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5 space-y-1">
          <div className="text-xs font-display font-bold text-white flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            Fictional Appointments & Records
          </div>
          {appointments.slice(0, 4).map((a) => (
            <div key={a.appointmentId} className="flex justify-between items-center text-[11px] font-mono-tabular text-slate-300">
              <span>{a.appointmentId} · {a.facilityName} ({a.status}{a.roomNumber ? ` ${a.roomNumber}` : ''})</span>
              {a.status !== 'discharged' && (
                <div className="flex gap-2">
                  {a.status === 'scheduled' && (
                    <button
                      type="button"
                      onClick={() => notifyAndSave(eco110.healthcare.admitAppointment(a.appointmentId).message)}
                      className="text-sky-300 underline cursor-pointer"
                    >
                      Admit
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => notifyAndSave(eco110.healthcare.dischargeAppointment(a.appointmentId).message)}
                    className="text-emerald-300 underline cursor-pointer"
                  >
                    Discharge
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      <div className="text-[10px] text-slate-500">
        Fictional in-game healthcare simulation only. No real-world medical advice or external APIs.
      </div>
    </div>
  );
};
