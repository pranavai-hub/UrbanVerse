import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AIRCRAFT_CATEGORY_LIST,
  ISLAND_AIRPORTS,
  ISLAND_HELIPADS,
  FLIGHT_ROUTES,
  AVIATION_INTERACTABLES,
  AviationATCManager,
  executeAviationInteraction,
  auditAviationNetwork,
} from './aviationNetwork';

test('Phase 32: Aviation network integrates UrbanVerse Intl & West Horizon, 6 aircraft & 4 helipad categories', () => {
  const audit = auditAviationNetwork();
  assert.equal(audit.airportCount, 2, 'Expected UrbanVerse International Airport and West Horizon Airfield');
  assert.ok(audit.runwayCount >= 3, `Expected >= 3 runways, got ${audit.runwayCount}`);
  assert.ok(audit.gateCount >= 8, `Expected >= 8 aircraft gates, got ${audit.gateCount}`);
  assert.ok(audit.helipadCount >= 7, `Expected >= 7 island helipads, got ${audit.helipadCount}`);
  assert.equal(audit.helipadCategoriesCovered.length, 4, 'All 4 helipad categories must be represented');
  assert.equal(audit.aircraftCategoriesCovered.length, 6, 'All 6 aircraft categories must be represented');
  assert.equal(AIRCRAFT_CATEGORY_LIST.length, 6, 'All 6 aircraft categories defined');
  assert.ok(audit.groundSupportCount >= 8, 'Expected >= 8 airport ground support vehicles');
  assert.equal(audit.allRoutesTerrainCleared, true, 'All flight routes must clear island mountain peaks');
  assert.ok(FLIGHT_ROUTES.length >= 9, 'Expected >= 9 active flight routes');
  assert.ok(ISLAND_AIRPORTS[0].runways.length === 2, 'UrbanVerse Airport preserves dual runways');
});

test('Phase 32: AviationATCManager prevents double runway occupancy and steps aircraft + GSE smoothly', () => {
  const atc = new AviationATCManager();
  const initialAc = atc.getAircraft();
  const initialGse = atc.getGroundSupportVehicles();
  assert.ok(initialAc.length >= 9);
  assert.ok(initialGse.length >= 8);

  // Simulate 160 seconds in 0.2s increments
  for (let i = 0; i < 800; i++) {
    atc.step(0.2, 14.0);
    // Verify at most 1 aircraft holds each runway lock
    const occ = atc.getRunwayOccupancy();
    for (const [rwyId, holder] of Object.entries(occ)) {
      if (holder) {
        const rollingOnRwy = atc
          .getAircraft()
          .filter(
            (a) =>
              a.assignedRunwayId === rwyId &&
              (a.state === 'takeoff_roll' || a.state === 'landing_roll')
          );
        assert.ok(
          rollingOnRwy.length <= 1,
          `Runway ${rwyId} must never have >1 aircraft rolling simultaneously, got ${rollingOnRwy.length}`
        );
      }
    }
  }

  for (const ac of atc.getAircraft()) {
    assert.ok(Number.isFinite(ac.x) && Number.isFinite(ac.y) && Number.isFinite(ac.z), `Aircraft ${ac.id} finite`);
    assert.ok(ac.y >= 1.5, `Aircraft ${ac.id} stays above sea level`);
  }

  let gseMoved = 0;
  for (const v of atc.getGroundSupportVehicles()) {
    if (v.totalDistanceTraveledM > 100) gseMoved++;
  }
  assert.equal(gseMoved, initialGse.length, 'All airport ground support vehicles should patrol apron loops');
});

test('Phase 32: Aviation interactables execute domestic flights, helicopter charters, and cargo dispatch', () => {
  assert.ok(AVIATION_INTERACTABLES.length >= ISLAND_HELIPADS.length + 3);

  const domFlight = executeAviationInteraction('int_air_flight_uv_to_wh');
  assert.ok(domFlight && domFlight.teleportTarget && domFlight.creditDelta < 0);

  const heli = executeAviationInteraction('int_air_heli_heli_airport_h1');
  assert.ok(heli && heli.teleportTarget && heli.creditDelta < 0);

  const cargo = executeAviationInteraction('int_air_cargo_dispatch');
  assert.ok(cargo && !cargo.teleportTarget && cargo.creditDelta > 0);
});
