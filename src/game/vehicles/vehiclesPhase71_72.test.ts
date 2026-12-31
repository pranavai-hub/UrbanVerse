import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  CATEGORY_SPECIFIC_CUSTOMISATION_CATALOG,
  MAINTENANCE_SERVICE_CATALOG,
  PAINT_FINISH_OPTIONS,
  REPAIR_WORKSHOPS,
  applyExtendedImpactAndWear,
  applyMaintenanceService,
  calculateServiceQuote,
  clearMaintenanceTransactionCache,
  computeExtendedPerformanceMultipliers,
  computeVisualDamageDescriptors,
  createPristineExtendedCondition,
  deserializeExtendedCondition,
  fromLegacyDamageState,
  isCustomisationCompatible,
  serializeExtendedCondition,
  toLegacyDamageState,
} from './vehicleConditionAndCustomisation';
import { VEHICLE_PAINT_SWATCHES } from './vehicleEcosystem';
import { TOTAL_VEHICLE_COUNT } from './vehicleCatalog';
import { runPhase72VehicleIntegrationAudit } from './vehicleIntegrationAudit';

describe('Phase 71–72: Vehicle Damage, Maintenance, Customisation & Full Integration Audit', () => {
  it('preserves Phase 1-70 invariants (212 base catalog & 12 paint swatches)', () => {
    assert.equal(TOTAL_VEHICLE_COUNT, 212);
    assert.equal(VEHICLE_PAINT_SWATCHES.length, 12);
    assert.ok(PAINT_FINISH_OPTIONS.length >= 6);
  });

  it('tracks component-level condition, non-graphic visual wear, and balanced performance multipliers', () => {
    const pristine = createPristineExtendedCondition(true, 100);
    assert.equal(pristine.overall, 100);
    const pristineMults = computeExtendedPerformanceMultipliers(pristine);
    assert.equal(pristineMults.enginePower, 1);
    assert.equal(pristineMults.braking, 1);
    assert.equal(pristineMults.lightingIntensity, 1);

    const worn = applyExtendedImpactAndWear(pristine, 14.5, 42, 0.75, 0.8);
    assert.ok(worn.engine < 100);
    assert.ok(worn.body < 100);
    assert.ok(worn.tyres < 100);
    assert.ok(worn.suspension < 100);
    assert.ok(worn.brakes < 100);
    assert.ok(worn.lighting < 100);
    assert.ok(worn.dirtLevel > 0);
    assert.ok(worn.wetnessLevel > 0);
    assert.ok(worn.overall < 95 && worn.overall > 20);

    const visual = computeVisualDamageDescriptors(worn);
    assert.ok(visual.dentSeverity > 0);
    assert.ok(visual.scratchIntensity > 0);
    assert.ok(visual.headlightDimFactor < 1);
    assert.ok(visual.dirtAccumulation > 0);
    assert.ok(visual.wetGlossBoost > 0);

    const mults = computeExtendedPerformanceMultipliers(worn);
    assert.ok(mults.enginePower < 1 && mults.enginePower >= 0.45);
    assert.ok(mults.braking < 1 && mults.braking >= 0.45);
    assert.ok(mults.lightingIntensity < 1 && mults.lightingIntensity >= 0.35);

    // Roundtrip serialization & legacy damage mapping
    const legacy = toLegacyDamageState(worn);
    const fromLegacy = fromLegacyDamageState(legacy, worn);
    assert.equal(Math.round(fromLegacy.engine), Math.round(worn.engine));
    const rehydrated = deserializeExtendedCondition(serializeExtendedCondition(worn), legacy);
    assert.equal(rehydrated.mileageKm, worn.mileageKm);
    assert.equal(rehydrated.overall, worn.overall);
  });

  it('executes workshop repairs, blocks duplicate transactions, tracks business revenue & history', () => {
    clearMaintenanceTransactionCache();
    let cond = createPristineExtendedCondition(true, 500);
    cond = applyExtendedImpactAndWear(cond, 15, 65, 0.9, 0);

    const quote = calculateServiceQuote('engine_repair', cond, 90000, REPAIR_WORKSHOPS[0]);
    assert.equal(quote.needed, true);
    assert.ok(quote.costCredits > 0);

    const tx = applyMaintenanceService({
      transactionId: 'tx_test_engine_1',
      serviceId: 'engine_repair',
      workshopId: REPAIR_WORKSHOPS[0].id,
      condition: cond,
      vehiclePrice: 90000,
    });
    assert.equal(tx.duplicateBlocked, false);
    assert.equal(tx.nextCondition.engine, 100);
    assert.ok(tx.businessRevenue > 0 && tx.businessRevenue < tx.costCredits);
    assert.equal(tx.nextCondition.maintenanceHistory.length, 1);

    // Duplicate transaction blocked
    const dup = applyMaintenanceService({
      transactionId: 'tx_test_engine_1',
      serviceId: 'engine_repair',
      workshopId: REPAIR_WORKSHOPS[0].id,
      condition: tx.nextCondition,
      vehiclePrice: 90000,
    });
    assert.equal(dup.duplicateBlocked, true);
    assert.equal(dup.costCredits, 0);

    // Cleaning removes dirt
    const wash = applyMaintenanceService({
      transactionId: 'tx_test_clean_1',
      serviceId: 'exterior_cleaning',
      workshopId: REPAIR_WORKSHOPS[0].id,
      condition: tx.nextCondition,
      vehiclePrice: 90000,
    });
    assert.equal(wash.nextCondition.dirtLevel, 0);
    assert.equal(wash.nextCondition.maintenanceHistory.length, 2);
  });

  it('enforces category-specific customisation compatibility across vehicle types', () => {
    assert.equal(isCustomisationCompatible('boat_hull_teak', 'marine'), true);
    assert.equal(isCustomisationCompatible('boat_hull_teak', 'road_car'), false);
    assert.equal(isCustomisationCompatible('air_livery_aethel', 'aviation'), true);
    assert.equal(isCustomisationCompatible('air_livery_aethel', 'two_wheeler'), false);
    assert.equal(isCustomisationCompatible('moto_fairing_track', 'two_wheeler'), true);
    assert.equal(isCustomisationCompatible('truck_cargo_insulated', 'transit_commercial'), true);
    assert.equal(isCustomisationCompatible('emg_vbmp', 'emergency'), true);
    assert.ok(CATEGORY_SPECIFIC_CUSTOMISATION_CATALOG.length >= 20);
    assert.ok(MAINTENANCE_SERVICE_CATALOG.length >= 10);
  });

  it('passes the complete Phase 72 all-vehicle integration audit across all 249 vehicles', () => {
    const audit = runPhase72VehicleIntegrationAudit();
    assert.equal(audit.passed, true, `Audit anomalies: ${audit.anomalies.join('; ')}`);
    assert.equal(audit.hasDuplicateIds, false);
    assert.equal(audit.totalUnifiedVehicles, 249);
    assert.equal(audit.vehiclesWithValidDimensions, 249);
    assert.equal(audit.vehiclesWithPhysicsProfile, 249);
    assert.equal(audit.vehiclesWithSeatingPosture, 249);
    assert.equal(audit.vehiclesWithCompatibleWorkshops, 249);
    assert.equal(audit.vehiclesWithCompatibleCustomisations, 249);
    assert.ok(audit.implementedSystems.length >= 6);
    assert.ok(audit.simplifiedOrProceduralAreas.length >= 2);
  });
});
