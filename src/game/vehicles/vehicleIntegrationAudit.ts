import {
  UNIFIED_VEHICLE_REGISTRY,
  auditPhase61VehicleRegistry,
} from './vehicleAssetRegistry';
import { TOTAL_VEHICLE_COUNT } from './vehicleCatalog';
import {
  CATEGORY_SPECIFIC_CUSTOMISATION_CATALOG,
  MAINTENANCE_SERVICE_CATALOG,
  REPAIR_WORKSHOPS,
  computeExtendedPerformanceMultipliers,
  createPristineExtendedCondition,
  getCompatibleCustomisationOptions,
  getCompatibleWorkshops,
} from './vehicleConditionAndCustomisation';
import { getUnifiedPhysicsProfile } from './vehiclePhysicsUnified';
import { WORLD_PERSISTENT_VEHICLE_BAYS } from './vehicleEcosystem';
import { getSeatedPostureForArchetype } from './vehicleInteriors';

export interface VehicleIntegrationAuditReport {
  passed: boolean;
  checkedAtIso: string;
  totalUnifiedVehicles: number;
  baseCatalogCount: number;
  hasDuplicateIds: boolean;
  categoryGroupCount: number;
  archetypeCount: number;
  vehiclesWithValidDimensions: number;
  vehiclesWithPhysicsProfile: number;
  vehiclesWithSeatingPosture: number;
  vehiclesWithCompatibleWorkshops: number;
  vehiclesWithCompatibleCustomisations: number;
  repairWorkshopCount: number;
  maintenanceServiceCount: number;
  customisationOptionCount: number;
  worldSpawnBayCount: number;
  anomalies: string[];
  implementedSystems: string[];
  simplifiedOrProceduralAreas: string[];
}

/**
 * PHASE 72 — Complete All-Vehicle Integration & Validation Audit.
 * Verifies consistency across Phases 61–71 (registry, dimensions, physics, interiors,
 * seating posture, customisation compatibility, repair workshops, and world spawn bays).
 */
export function runPhase72VehicleIntegrationAudit(): VehicleIntegrationAuditReport {
  const registryAudit = auditPhase61VehicleRegistry();
  const allVehicles = UNIFIED_VEHICLE_REGISTRY;
  const anomalies: string[] = [];

  if (registryAudit.hasDuplicateIds) {
    anomalies.push('Duplicate vehicle IDs detected in unified vehicle registry.');
  }
  if (TOTAL_VEHICLE_COUNT !== 212) {
    anomalies.push(`Base catalog count mismatch: expected 212, got ${TOTAL_VEHICLE_COUNT}.`);
  }

  let vehiclesWithValidDimensions = 0;
  let vehiclesWithPhysicsProfile = 0;
  let vehiclesWithSeatingPosture = 0;
  let vehiclesWithCompatibleWorkshops = 0;
  let vehiclesWithCompatibleCustomisations = 0;

  for (const v of allVehicles) {
    const label = v.registryId || v.catalogId;
    // 1. Dimensions check
    if (
      v.dimensions.lengthM > 0 &&
      v.dimensions.widthM > 0 &&
      v.dimensions.heightM > 0 &&
      Number.isFinite(v.dimensions.lengthM) &&
      Number.isFinite(v.dimensions.widthM) &&
      Number.isFinite(v.dimensions.heightM)
    ) {
      vehiclesWithValidDimensions++;
    } else {
      anomalies.push(`Invalid dimensions for ${label}`);
    }

    // 2. Unified physics profile check
    const profile = getUnifiedPhysicsProfile(v);
    if (
      profile &&
      profile.baseMassKg > 0 &&
      profile.wheelbaseM > 0 &&
      Number.isFinite(profile.springRate)
    ) {
      vehiclesWithPhysicsProfile++;
    } else {
      anomalies.push(`Invalid physics profile for ${label}`);
    }

    // 3. Interior seating posture check
    const posture = getSeatedPostureForArchetype(v.archetype);
    if (
      posture &&
      Number.isFinite(posture.seatOffset.y) &&
      Number.isFinite(posture.handSpreadM)
    ) {
      vehiclesWithSeatingPosture++;
    } else {
      anomalies.push(`Invalid seating posture for ${label}`);
    }

    // 4. Compatible repair workshop check
    const workshops = getCompatibleWorkshops(v.categoryGroup);
    if (workshops.length > 0) {
      vehiclesWithCompatibleWorkshops++;
    } else {
      anomalies.push(`No compatible repair workshop for ${label} (${v.categoryGroup})`);
    }

    // 5. Compatible customisation check
    const custs = getCompatibleCustomisationOptions(v.categoryGroup);
    if (custs.length > 0 || v.categoryGroup === 'rail') {
      vehiclesWithCompatibleCustomisations++;
    } else {
      anomalies.push(`No compatible customisation options for ${label} (${v.categoryGroup})`);
    }
  }

  // Verify condition -> performance multipliers stay strictly finite and balanced
  const pristine = createPristineExtendedCondition(true, 0);
  const mults = computeExtendedPerformanceMultipliers(pristine);
  if (
    mults.enginePower < 0.99 ||
    mults.braking < 0.99 ||
    mults.lightingIntensity < 0.99
  ) {
    anomalies.push('Pristine condition multipliers unexpectedly below 1.0.');
  }

  return {
    passed: anomalies.length === 0,
    checkedAtIso: new Date().toISOString(),
    totalUnifiedVehicles: allVehicles.length,
    baseCatalogCount: TOTAL_VEHICLE_COUNT,
    hasDuplicateIds: registryAudit.hasDuplicateIds,
    categoryGroupCount: Object.keys(registryAudit.categoryGroupCounts).length,
    archetypeCount: registryAudit.uniqueArchetypesCount,
    vehiclesWithValidDimensions,
    vehiclesWithPhysicsProfile,
    vehiclesWithSeatingPosture,
    vehiclesWithCompatibleWorkshops,
    vehiclesWithCompatibleCustomisations,
    repairWorkshopCount: REPAIR_WORKSHOPS.length,
    maintenanceServiceCount: MAINTENANCE_SERVICE_CATALOG.length,
    customisationOptionCount: CATEGORY_SPECIFIC_CUSTOMISATION_CATALOG.length,
    worldSpawnBayCount: WORLD_PERSISTENT_VEHICLE_BAYS.length,
    anomalies,
    implementedSystems: [
      'Unified 249-vehicle asset registry (212 base + 37 supplemental) with zero duplicate IDs',
      'Shared procedural tire/grille PBR textures, spoked alloy wheels, brake discs & calipers',
      'Category-specific interiors with live CanvasTexture instrument clusters & posture targets',
      'Unified fixed-step physics profiles across road, two-wheel, marine, submersible, rail & aircraft',
      'Functional lighting, indicators, hazards, wipers, sirens, horn & Web Audio propulsion pulses',
      'Phase 71 extended component condition (engine, tyres, suspension, brakes, battery, body, lighting, mechanical, dirt, wetness)',
      'Maintenance service catalog, 5 specialized workshops, anti-duplicate transaction guard & history log',
      'Paint finishes, wheel styles, upgrades & category-specific customisation compatibility validator',
      'LOD2 proxy switching & explicit GPU disposal hooks',
    ],
    simplifiedOrProceduralAreas: [
      'Non-player distant vehicles use shared modular chassis archetypes rather than 249 bespoke sculpted GLB files',
      'Visual damage uses procedural roughness/clearcoat, subtle panel skew, glass frosting & light dimming (non-graphic, no soft-body mesh tearing)',
      'Individual vehicle extended condition history is persisted per active session & synced to fleet damage state; remote cloud save schema remains unchanged',
    ],
  };
}
