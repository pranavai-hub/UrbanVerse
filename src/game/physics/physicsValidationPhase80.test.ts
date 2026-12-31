import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { runPhase80PhysicsValidation } from './physicsValidationPhase80';

describe('Phase 80: Complete Advanced Physics and Simulation Validation', () => {
  it('passes all physics invariants across character, vehicles, aircraft, water, hinges, terrain, and multi-Hz stability', () => {
    const report = runPhase80PhysicsValidation();
    assert.equal(report.passed, true, `Physics failures: ${report.failures.join('; ')}`);
    assert.equal(report.characterStabilityPassed, true);
    assert.equal(report.vehicleDifferentiationPassed, true);
    assert.equal(report.aircraftSeparationPassed, true);
    assert.equal(report.waterBuoyancySyncedPassed, true);
    assert.equal(report.hingeConstraintPassed, true);
    assert.equal(report.multiFrameRateStablePassed, true);
    assert.equal(report.terrainCollisionFinitePassed, true);
    assert.ok(report.surfaceTypesCount >= 8);
    assert.ok(report.vehicleCategoryProfilesCount >= 12);
    assert.ok(report.validatedSystems.length >= 6);
    assert.ok(report.knownLimitations.length >= 1);
  });
});
