'use client';

import React from 'react';
import {
  Anchor,
  Bus,
  Plane,
  Shirt,
  TrafficCone,
} from 'lucide-react';
import { useGameStore } from '../../stores/useGameStore';
import { createLedgerEntry } from '../../game/economy/EconomyManager';
import {
  CLOTHING_STORES_122,
  CLOTHING_STORE_CATALOG_122,
  evaluateWeatherClothingComfort122,
} from '../../game/systems121_130/clothingCustomisationPhase122';
import {
  BUS_CATEGORY_SPECS_127,
  PASS_FARES_127,
  TransitTicketType127,
} from '../../game/systems121_130/publicTransportExperiencePhase127';
import { FICTIONAL_AIRLINES_128 } from '../../game/systems121_130/aviationOperationsPhase128';
import { VESSEL_CATEGORIES_129 } from '../../game/systems121_130/marineOperationsPhase129';
import { ROAD_CLASSES_130, ROAD_SURFACES_130 } from '../../game/systems121_130/trafficIntelligencePhase130';
import { WorldExpansionPhase121To130 } from '../../game/systems121_130/worldExpansionPhase121To130';

export type ExpansionHubTab = 'clothing_store' | 'transit' | 'aviation' | 'marine' | 'traffic';

interface Props {
  tab: ExpansionHubTab;
  exp: WorldExpansionPhase121To130;
  bump: () => void;
  onFeedback: (msg: string) => void;
}

export const EcosystemPhases121To130Tabs: React.FC<Props> = ({ tab, exp, bump, onFeedback }) => {
  const weather = useGameStore((s) => s.weather);
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const activeCharacter = useGameStore((s) => s.activeCharacter);

  const debit = (amount: number, description: string, category: Parameters<typeof createLedgerEntry>[0] = 'Shop Purchase') => {
    if (amount <= 0) return true;
    const s = useGameStore.getState();
    if (s.bankBalance < amount) {
      onFeedback(`Insufficient bank funds ($${amount} needed).`);
      return false;
    }
    const nextBank = s.bankBalance - amount;
    const entry = createLedgerEntry(category, description, -amount, s.credits + nextBank, s.timeOfDay);
    useGameStore.setState({ bankBalance: nextBank, financialLedger: [entry, ...s.financialLedger].slice(0, 40) });
    return true;
  };

  if (tab === 'clothing_store') {
    const discountPct = exp.skills.getComputedAttributes(activeCharacter).socialDiscountPct;
    const owned = exp.clothing.getOwnedIds();
    const comfort = evaluateWeatherClothingComfort122('bomber_jacket', weather);
    return (
      <div className="space-y-3" data-testid="hub-panel-clothing-store">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="rounded-lg bg-slate-950 border border-white/10 p-2.5"><div className="text-slate-400">Fashion Stores</div><div className="font-bold text-white">{CLOTHING_STORES_122.length} Open</div></div>
          <div className="rounded-lg bg-slate-950 border border-white/10 p-2.5"><div className="text-slate-400">Owned Pieces</div><div className="font-bold text-emerald-300">{owned.length}/{CLOTHING_STORE_CATALOG_122.length}</div></div>
          <div className="rounded-lg bg-slate-950 border border-white/10 p-2.5"><div className="text-slate-400">Weather Comfort</div><div className="font-bold text-sky-300">{comfort.rating}</div></div>
          <div className="rounded-lg bg-slate-950 border border-white/10 p-2.5"><div className="text-slate-400">Skill Discount</div><div className="font-bold text-amber-300">{discountPct.toFixed(1)}%</div></div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {CLOTHING_STORE_CATALOG_122.slice(0, 12).map((item) => {
            const isOwned = owned.includes(item.id);
            const finalPrice = Math.max(1, Math.round(item.priceCredits * (1 - discountPct / 100)));
            return (
              <div key={item.id} className="rounded-lg bg-slate-950 border border-white/10 p-2.5 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="font-bold text-white flex items-center gap-1.5 truncate"><Shirt className="w-3.5 h-3.5 text-rose-300 shrink-0" />{item.name}</div>
                  <div className="text-[10px] text-slate-400">{item.brand} · {item.category} · {item.weatherSuitability}</div>
                </div>
                {isOwned ? (
                  <button
                    type="button"
                    onClick={() => {
                      const r = exp.clothing.washItem(item.id);
                      bump();
                      onFeedback(r.reason);
                    }}
                    className="px-2 py-1 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[10px] font-bold cursor-pointer shrink-0"
                  >
                    Wash
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (!debit(finalPrice, `Clothing: ${item.name}`)) return;
                      const r = exp.clothing.purchaseItem(item.id, discountPct);
                      bump();
                      onFeedback(r.reason);
                    }}
                    className="px-2.5 py-1 rounded bg-sky-500 text-slate-950 text-[10px] font-bold cursor-pointer shrink-0"
                  >
                    ${finalPrice}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (tab === 'transit') {
    const net = exp.transit.getNetworkSummary();
    const pass = exp.transit.getActivePass();
    return (
      <div className="space-y-3" data-testid="hub-panel-transit">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="rounded-lg bg-slate-950 border border-white/10 p-2.5"><div className="text-slate-400">Bus Routes</div><div className="font-bold text-white">{net.routesCount} Active</div></div>
          <div className="rounded-lg bg-slate-950 border border-white/10 p-2.5"><div className="text-slate-400">Bus Categories</div><div className="font-bold text-sky-300">{BUS_CATEGORY_SPECS_127.length} Types</div></div>
          <div className="rounded-lg bg-slate-950 border border-white/10 p-2.5"><div className="text-slate-400">Accessible Stops</div><div className="font-bold text-emerald-300">{net.accessibleStopsCount}/{net.stopsCount}</div></div>
          <div className="rounded-lg bg-slate-950 border border-white/10 p-2.5"><div className="text-slate-400">Active Pass</div><div className="font-bold text-amber-300">{pass ? pass.replace('_', ' ') : 'None'}</div></div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(['single', 'day_pass', 'week_pass', 'month_pass'] as TransitTicketType127[]).map((tt) => (
            <button
              key={tt}
              type="button"
              data-testid={`transit-buy-${tt}`}
              onClick={() => {
                const res = exp.transit.purchaseTicket({ type: tt, day: exp.getCurrentDay(), accessibleRequested: true });
                if (!debit(res.fare, `Transit ticket ${res.ticket.id}`, 'Civic Service')) return;
                bump();
                onFeedback(res.reason);
              }}
              className="px-2.5 py-1.5 rounded-lg bg-cyan-500/20 border border-cyan-400/40 text-xs font-bold text-cyan-200 cursor-pointer"
            >
              Buy {tt.replace('_', ' ')} (${PASS_FARES_127[tt]})
            </button>
          ))}
          <button
            type="button"
            data-testid="transit-book-taxi"
            onClick={() => {
              const r = exp.transit.bookTaxi('Ocean Drive Stand', 'Metrovale Central', 5.2);
              bump();
              onFeedback(r.reason);
            }}
            className="px-2.5 py-1.5 rounded-lg bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
          >
            Book Taxi
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {net.routes.slice(0, 6).map((rt) => (
            <div key={rt.id} className="rounded-lg bg-slate-950 border border-white/10 p-2.5 flex items-center justify-between text-xs">
              <div className="min-w-0">
                <div className="font-bold text-white flex items-center gap-1.5 truncate"><Bus className="w-3.5 h-3.5 text-cyan-400 shrink-0" />{rt.code} · {rt.name}</div>
                <div className="text-[10px] text-slate-400">{rt.scope} · {rt.stopCount} stops{rt.wheelchairAccessible ? ' · Accessible' : ''}</div>
              </div>
              <span className="font-mono-tabular text-emerald-300 font-bold">${rt.fareCredits}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (tab === 'aviation') {
    const flights = exp.aviation.getScheduleBoard(weather);
    const bookings = exp.aviation.getBookings();
    return (
      <div className="space-y-3" data-testid="hub-panel-aviation">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="rounded-lg bg-slate-950 border border-white/10 p-2.5"><div className="text-slate-400">Airlines</div><div className="font-bold text-white">{FICTIONAL_AIRLINES_128.length} Active</div></div>
          <div className="rounded-lg bg-slate-950 border border-white/10 p-2.5"><div className="text-slate-400">My Flights</div><div className="font-bold text-sky-300">{bookings.length}</div></div>
          <div className="rounded-lg bg-slate-950 border border-white/10 p-2.5"><div className="text-slate-400">Cargo Batches</div><div className="font-bold text-amber-300">{exp.aviation.getCargoManifests().length}</div></div>
          <div className="rounded-lg bg-slate-950 border border-white/10 p-2.5"><div className="text-slate-400">Weather</div><div className="font-bold text-emerald-300 capitalize">{weather.replace('_', ' ')}</div></div>
        </div>
        <div className="space-y-1.5">
          {flights.map((f) => (
            <div key={f.id} className="rounded-lg bg-slate-950 border border-white/10 p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <div className="font-bold text-white flex items-center gap-1.5"><Plane className="w-3.5 h-3.5 text-sky-400" />{f.flightNumber} · {f.origin} → {f.destination}</div>
                <div className="text-[10px] text-slate-400">Gate {f.gate} · Dep {f.departureTime} · {f.status}</div>
              </div>
              {f.fareCredits > 0 && (
                <button
                  type="button"
                  data-testid={`aviation-book-${f.id}`}
                  onClick={() => {
                    if (!debit(f.fareCredits, `Flight ${f.flightNumber}`, 'Civic Service')) return;
                    const r = exp.aviation.bookFlight(f.id, weather);
                    bump();
                    onFeedback(r.reason);
                  }}
                  className="px-2.5 py-1 rounded bg-sky-500 text-slate-950 text-[10px] font-bold cursor-pointer"
                >
                  Book ${f.fareCredits}
                </button>
              )}
            </div>
          ))}
        </div>
        <p className="text-[10px] text-slate-500">Fictional in-game aviation simulation only — not a real-world ATC or flight-training system.</p>
      </div>
    );
  }

  if (tab === 'marine') {
    const ferries = exp.marine.getFerrySchedule(weather);
    return (
      <div className="space-y-3" data-testid="hub-panel-marine">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="rounded-lg bg-slate-950 border border-white/10 p-2.5"><div className="text-slate-400">Vessel Types</div><div className="font-bold text-white">{VESSEL_CATEGORIES_129.length} Classes</div></div>
          <div className="rounded-lg bg-slate-950 border border-white/10 p-2.5"><div className="text-slate-400">Fish Market</div><div className="font-bold text-cyan-300">{exp.marine.getFishStockKg()} kg</div></div>
          <div className="rounded-lg bg-slate-950 border border-white/10 p-2.5"><div className="text-slate-400">My Tickets</div><div className="font-bold text-emerald-300">{exp.marine.getTickets().length}</div></div>
          <div className="rounded-lg bg-slate-950 border border-white/10 p-2.5"><div className="text-slate-400">Yacht Rentals</div><div className="font-bold text-amber-300">{exp.marine.getRentals().length}</div></div>
        </div>
        <div className="space-y-1.5">
          {ferries.map((fr) => (
            <div key={fr.id} className="rounded-lg bg-slate-950 border border-white/10 p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <div className="font-bold text-white flex items-center gap-1.5"><Anchor className="w-3.5 h-3.5 text-teal-400" />{fr.routeName}</div>
                <div className="text-[10px] text-slate-400">{fr.vessel} · {fr.durationMin}m · {fr.status}</div>
              </div>
              <button
                type="button"
                data-testid={`marine-book-${fr.id}`}
                onClick={() => {
                  if (!debit(fr.fareCredits, `Ferry: ${fr.routeName}`, 'Civic Service')) return;
                  const r = exp.marine.buyFerryTicket(fr.id, weather);
                  bump();
                  onFeedback(r.reason);
                }}
                className="px-2.5 py-1 rounded bg-teal-400 text-slate-950 text-[10px] font-bold cursor-pointer"
              >
                Ticket ${fr.fareCredits}
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // traffic tab (Phase 130)
  const feed = exp.traffic.getManagementCentreFeed(timeOfDay, weather);
  const junctions = exp.traffic.getJunctions();
  const parking = exp.traffic.getParking();
  return (
    <div className="space-y-3" data-testid="hub-panel-traffic">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        <div className="rounded-lg bg-slate-950 border border-white/10 p-2.5"><div className="text-slate-400">Road Types</div><div className="font-bold text-white">{ROAD_CLASSES_130.length} / {ROAD_SURFACES_130.length} Surf</div></div>
        <div className="rounded-lg bg-slate-950 border border-white/10 p-2.5"><div className="text-slate-400">Traffic Flow</div><div className="font-bold text-emerald-300">{feed.congestionLabel} (×{feed.speedScale})</div></div>
        <div className="rounded-lg bg-slate-950 border border-white/10 p-2.5"><div className="text-slate-400">Open Parking</div><div className="font-bold text-sky-300">{feed.openParkingSpaces} bays</div></div>
        <div className="rounded-lg bg-slate-950 border border-white/10 p-2.5"><div className="text-slate-400">Closures</div><div className="font-bold text-amber-300">{feed.activeClosures} Active</div></div>
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          data-testid="traffic-cycle-signals"
          onClick={() => {
            exp.traffic.cycleSignals(timeOfDay);
            bump();
            onFeedback('Adaptive traffic signals cycled across Vice Bay junctions.');
          }}
          className="px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
        >
          Cycle Signals
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
        {junctions.map((j) => (
          <div key={j.id} className="rounded-lg bg-slate-950 border border-white/10 p-2.5 flex items-center justify-between text-xs">
            <div>
              <div className="font-bold text-white flex items-center gap-1.5"><TrafficCone className="w-3.5 h-3.5 text-amber-300" />{j.name}</div>
              <div className="text-[10px] text-slate-400">Queue: {j.queueVehicles} · Walk: {j.pedestrianWalk ? 'ON' : 'WAIT'}</div>
            </div>
            <button
              type="button"
              onClick={() => {
                exp.traffic.setEmergencyPriority(j.id, !j.emergencyPriority);
                bump();
                onFeedback(`Emergency priority ${j.emergencyPriority ? 'cleared' : 'enabled'} at ${j.name}.`);
              }}
              className={`px-2 py-0.5 rounded font-mono-tabular text-[10px] uppercase font-bold cursor-pointer ${
                j.aspect === 'green' ? 'bg-emerald-500/25 text-emerald-300' : j.aspect === 'red' ? 'bg-rose-500/25 text-rose-300' : 'bg-amber-500/25 text-amber-300'
              }`}
            >
              {j.aspect.replace('_', ' ')}
            </button>
          </div>
        ))}
        {parking.slice(0, 4).map((p) => (
          <div key={p.id} className="rounded-lg bg-slate-950 border border-white/10 p-2.5 flex items-center justify-between text-xs">
            <span className="text-slate-200 font-semibold truncate">{p.name}</span>
            <span className="font-mono-tabular text-cyan-300 shrink-0">{p.totalSpaces - p.occupiedSpaces}/{p.totalSpaces} open</span>
          </div>
        ))}
      </div>
    </div>
  );
};
