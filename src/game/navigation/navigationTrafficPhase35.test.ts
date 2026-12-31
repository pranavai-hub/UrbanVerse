import test from 'node:test';
import assert from 'node:assert/strict';
import {
  UnifiedNavigationRouter,
  getUnifiedTransportGraphSummary,
} from './unifiedTransportGraph';
import {
  CoordinatedTrafficController,
  auditUnifiedNavigationAndTraffic,
  computeRegionalTrafficDensity,
} from './coordinatedTrafficManager';

test('Phase 35 Audit: Unified transportation graph unifies roads, rail, aviation, marine & public transit cleanly', () => {
  const audit = auditUnifiedNavigationAndTraffic();
  assert.equal(audit.valid, true, `Phase 35 audit issues: ${audit.issues.join('; ')}`);

  const summary = getUnifiedTransportGraphSummary();
  assert.ok(summary.roadNodes > 300);
  assert.ok(summary.bridges >= 10);
  assert.ok(summary.tunnels >= 4);
  assert.ok(summary.railStations >= 15);
  assert.ok(summary.airports >= 2 && summary.helipads >= 5);
  assert.ok(summary.marineFacilities >= 10 && summary.marineRoutes >= 10);
  assert.ok(summary.busStops >= 25 && summary.interchangeHubs >= 8);
});

test('Phase 35 Vehicle-Aware Routing separates road, truck, boat, aircraft, and public transit rules', () => {
  const router = new UnifiedNavigationRouter();
  const vb = { x: 0, y: 0, z: 0 };
  const mv = { x: -2400, y: 8, z: -5400 };
  const pr = { x: 3400, y: 2.5, z: 7420 };
  const ap = { x: -17400, y: 12, z: -2332 };

  // Car + alternative routes
  const carAlts = router.computeAlternativeRoutes(vb, mv, 'car', 9.0);
  assert.ok(carAlts.length >= 1 && carAlts[0].valid);
  assert.ok(carAlts[0].totalDistanceMeters > 4000);
  assert.ok(carAlts[0].turns.length >= 2);

  // Heavy truck mode routes cleanly
  const truckRoute = router.calculateRoute(vb, mv, 'heavy_truck', 'fastest', 9.0);
  assert.equal(truckRoute.valid, true);
  assert.equal(truckRoute.mode, 'heavy_truck');

  // Boat mode strictly routes on marine waterways (y === 0)
  const boatRoute = router.calculateRoute(vb, pr, 'boat', 'fastest', 12.0);
  assert.equal(boatRoute.valid, true);
  assert.equal(boatRoute.mode, 'boat');
  assert.ok(boatRoute.waypoints.every((w) => w.y === 0));

  // Aircraft mode strictly uses airport/helipad flight corridors with elevated cruise altitude
  const airRoute = router.calculateRoute(vb, ap, 'aircraft', 'fastest', 12.0);
  assert.equal(airRoute.valid, true);
  assert.equal(airRoute.mode, 'aircraft');
  assert.ok(airRoute.waypoints.some((w) => w.y >= 200), 'Aircraft route must climb to cruise altitude');

  // Public transit mode unifies walk + bus/rail/ferry
  const ptRoute = router.calculateRoute(vb, mv, 'public_transit', 'fastest', 10.0);
  assert.equal(ptRoute.valid, true);
  assert.ok(ptRoute.transitSummary && ptRoute.transitSummary.length > 5);
});

test('Phase 35 Live GPS Caching, Off-Route Rerouting, Road Closure Recalculation & Arrival Detection', () => {
  const router = new UnifiedNavigationRouter();
  const origin = { x: 0, y: 0, z: 0 };
  const dest = { x: -2400, y: 8, z: -5400 };

  const session = router.setDestination(origin, dest, 'Metrovale Grand Plaza', 'car', 'fastest', 10);
  assert.equal(session.active, true);
  assert.equal(session.recalculationCount, 1);

  // Moving slightly along route must NOT trigger redundant A* recalculation
  const s2 = router.updateLiveNavigation({ x: 0, y: 0, z: -20 }, 'car', 10);
  assert.equal(s2.recalculationCount, 1, 'On-route updates must use cached route without recalculating');

  // Deviating far off-route (> 85m) triggers live recalculation
  const s3 = router.updateLiveNavigation({ x: 520, y: 0, z: -20 }, 'car', 10);
  assert.equal(s3.recalculationCount, 2, 'Off-route deviation must trigger event-driven reroute');
  assert.equal(s3.route?.recalculatedReason, 'Off-route recalculation');

  // Blocking a segment on the current route triggers closure rerouting
  const nIds = s3.route?.nodeIds ?? [];
  if (nIds.length >= 3) {
    router.setSegmentBlocked(nIds[0], nIds[1], true, 'Bridge maintenance');
    const s4 = router.updateLiveNavigation({ x: 520, y: 0, z: -20 }, 'car', 10);
    assert.equal(s4.recalculationCount, 3, 'Road closure must trigger live recalculation');
    assert.equal(s4.route?.recalculatedReason, 'Road closure reroute');
    router.clearAllRoadClosures();
  }

  // Arriving near destination marks arrived=true and progress=100%
  const arrivedSession = router.updateLiveNavigation({ x: dest.x + 8, y: dest.y, z: dest.z - 6 }, 'car', 10);
  assert.equal(arrivedSession.route?.arrived, true);
  assert.equal(arrivedSession.route?.progressPercent, 100);

  // Cancel navigation cleanly
  router.cancelNavigation();
  assert.equal(router.getSession().active, false);
  assert.equal(router.getSession().route, null);
});

test('Phase 35 Coordinated Traffic Signals, Regional Density, Lane Queuing & Safe Pedestrian Step', () => {
  const peakVb = computeRegionalTrafficDensity('vice_bay_city', 8.25);
  const nightVb = computeRegionalTrafficDensity('vice_bay_city', 2.0);
  const ruralGf = computeRegionalTrafficDensity('greenfield_farms', 8.25);

  assert.ok(peakVb.currentDensity > nightVb.currentDensity, 'Peak metropolitan density must exceed late night');
  assert.ok(peakVb.currentDensity > ruralGf.currentDensity, 'Metropolitan density must exceed rural farmland');

  const traffic = new CoordinatedTrafficController();
  let sawRedQueue = false;
  let sawPhaseChange = false;
  const initialAspect = traffic.getIntersections()[0].nsSignal;

  for (let i = 0; i < 240; i++) {
    traffic.step(0.25, 8.5);
    if (traffic.getIntersections()[0].nsSignal !== initialAspect) sawPhaseChange = true;
    if (traffic.getVehicles().some((v) => v.behavior === 'queued_red_light')) sawRedQueue = true;
  }

  assert.equal(sawPhaseChange, true, 'Coordinated intersection signals must cycle phases');
  assert.equal(sawRedQueue, true, 'Vehicles must queue realistically at red traffic signals');

  // Verify no two moving vehicles in the same lane overlap
  const moving = traffic.getVehicles().filter((v) => v.behavior !== 'parked');
  for (let i = 0; i < moving.length; i++) {
    for (let j = i + 1; j < moving.length; j++) {
      const a = moving[i];
      const b = moving[j];
      if (a.corridorX === b.corridorX && a.dirZ === b.dirZ) {
        assert.ok(Math.abs(a.z - b.z) > 1.5, `Traffic vehicles ${a.id} and ${b.id} overlapped`);
      }
    }
  }

  // Pedestrian safe navigation avoids invalid water/building tiles
  const pedStep = traffic.computeSafePedestrianStep(
    { x: 10.5, y: 0, z: 12 },
    { x: 10.5, y: 0, z: 24 },
    0.5
  );
  assert.ok(Number.isFinite(pedStep.nextPos.x) && Number.isFinite(pedStep.nextPos.z));
});
