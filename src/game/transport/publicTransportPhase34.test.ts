import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  PUBLIC_BUS_ROUTES,
  PUBLIC_BUS_STOPS,
  PUBLIC_BUS_TERMINALS,
  PUBLIC_TRANSPORT_INTERACTABLES,
  PublicTransportSimulationEngine,
  TAXI_STANDS,
  TRANSPORT_INTERCHANGES,
  auditPublicTransportNetwork,
  calculateTaxiFare,
  getBusRoutePolyline,
  getPublicBusSchedule,
  planMultiModalTransitJourney,
} from './publicTransportNetwork';
import { PublicTransportVisualSystem } from './publicTransportBuilder';
import { ISLAND_SETTLEMENTS } from '../world/islandGeography';

test('Phase 34 Audit: All 17 island locations, 11 bus vehicle categories, terminals & interchange links are valid', () => {
  const audit = auditPublicTransportNetwork();
  assert.equal(audit.valid, true, `Public transport audit issues: ${audit.issues.join('; ')}`);
  assert.ok(audit.totalStops >= 30, 'Expected comprehensive island-wide bus stops');
  assert.ok(audit.totalTerminals >= 10, 'Expected major & intercity terminals');
  assert.ok(audit.cityRoutes >= 8, 'Expected city/local bus routes across settlements');
  assert.ok(audit.intercityRoutes >= 5, 'Expected intercity/regional/express/airport/tourist coach routes');
  assert.ok(audit.totalTaxiStands >= 17, 'Expected taxi stands covering all 17 locations');
  assert.ok(audit.totalInterchanges >= 8, 'Expected validated bus-rail-ferry-airport interchange hubs');

  // Verify every single one of the 17 primary UrbanVerse island locations has bus stop coverage
  for (const s of ISLAND_SETTLEMENTS.slice(0, 17)) {
    assert.ok(
      audit.coveredSettlementIds.includes(s.id),
      `Settlement ${s.id} (${s.name}) missing from public bus network`
    );
  }

  // Verify all 11 required bus vehicle categories exist in the network
  const requiredCategories = [
    'city_bus',
    'local_bus',
    'electric_bus',
    'mini_bus',
    'suburban_bus',
    'accessible_bus',
    'intercity_coach',
    'regional_bus',
    'express_bus',
    'airport_shuttle',
    'tourist_coach',
  ] as const;
  for (const cat of requiredCategories) {
    assert.ok(
      audit.coveredBusCategories.includes(cat),
      `Bus vehicle category ${cat} missing from PUBLIC_BUS_ROUTES`
    );
  }
});

test('Phase 34 Schedules, Polylines & Bus Boarding Simulation follow roads without skipping stops or getting stuck', () => {
  const peakSched = getPublicBusSchedule('route_vb_101', 'bus_stop_ocean_central', 8.25);
  const nightSched = getPublicBusSchedule('route_vb_101', 'bus_stop_ocean_central', 2.0);
  assert.ok(peakSched && nightSched);
  assert.equal(peakSched.periodLabel, 'Peak Commute');
  assert.equal(nightSched.periodLabel, 'Night Owl');
  assert.ok(peakSched.headwayMinutes < nightSched.headwayMinutes, 'Peak headway should be more frequent than night');

  const poly = getBusRoutePolyline('route_vb_101');
  assert.ok(poly.points.length >= 8 && poly.totalLengthM > 300);

  const engine = new PublicTransportSimulationEngine();
  const initialBuses = engine.getActiveBuses();
  assert.ok(initialBuses.length >= 20, 'Expected active multi-route bus fleet');

  let sawDoorsOpen = false;
  let totalStopsCompleted = 0;
  for (let i = 0; i < 450; i++) {
    engine.step(0.4, 9.0, { x: 10.5, z: 12 });
    for (const b of engine.getActiveBuses()) {
      assert.ok(Number.isFinite(b.x) && Number.isFinite(b.z), `Bus ${b.id} has non-finite coordinates`);
      if (b.doorsOpen) sawDoorsOpen = true;
    }
  }
  for (const b of engine.getActiveBuses()) {
    totalStopsCompleted += b.stopsCompleted;
  }
  assert.equal(sawDoorsOpen, true, 'Buses must open doors at stops during boarding dwell');
  assert.ok(totalStopsCompleted >= 4, 'Buses must advance and complete scheduled stops without stalling');

  // Verify NPC passengers also stay finite and update LOD
  const pax = engine.getNpcPassengers();
  assert.ok(pax.length >= 20);
  assert.ok(pax.every((p) => Number.isFinite(p.x) && Number.isFinite(p.z)));
});

test('Phase 34 Taxis, Multi-Modal Journey Planner & 3D Visual System Build/Dispose Cleanly', () => {
  const airportQuote = calculateTaxiFare(
    { x: -17384, z: -2332 },
    { x: 10.5, z: 12 },
    23.0,
    'airport_taxi',
    'taxi_stand_airport_intl'
  );
  assert.ok(airportQuote.surcharge > 0, 'Airport taxi must include airport surcharge');
  assert.ok(airportQuote.nightMultiplier > 1.0, 'Late-night taxi should apply night multiplier');
  assert.ok(airportQuote.totalCredits > airportQuote.baseFare);

  // Multi-modal Vice Bay -> Metrovale should unify walk + rail or intercity bus cleanly
  const journey = planMultiModalTransitJourney(
    { x: 10.5, y: 0, z: 12 },
    { x: -2286, y: 8, z: -5440 },
    10.0,
    'balanced'
  );
  assert.equal(journey.valid, true);
  assert.ok(journey.legs.length >= 1);
  assert.ok(journey.totalFareCredits > 0);
  assert.ok(journey.totalDurationMinutes > 0);

  // Direct bus-only fallback between unconnected endpoints uses valid interchange hub
  const busOnlyJourney = planMultiModalTransitJourney(
    { x: -15800, y: 12, z: 8800 },
    { x: 8200, y: 4.5, z: -4800 },
    11.0,
    'bus_only'
  );
  assert.equal(busOnlyJourney.valid, true);
  assert.ok(busOnlyJourney.interchangeNames.length >= 1);

  // Interactables & Taxi dispatch
  assert.ok(PUBLIC_TRANSPORT_INTERACTABLES.length >= PUBLIC_BUS_TERMINALS.length + TAXI_STANDS.length);
  assert.ok(TRANSPORT_INTERCHANGES.some((h) => h.modes.includes('airport') && h.modes.includes('rail') && h.modes.includes('bus')));

  // Three.js visual builder builds & disposes cleanly
  const scene = new THREE.Scene();
  const vis = new PublicTransportVisualSystem(scene, new PublicTransportSimulationEngine());
  vis.update(0.25, 14.0, { x: 10.5, z: 12 });
  assert.ok(vis.root.children.length >= PUBLIC_BUS_STOPS.length + TAXI_STANDS.length);
  vis.dispose();
  assert.equal(vis.root.parent, null);
});
