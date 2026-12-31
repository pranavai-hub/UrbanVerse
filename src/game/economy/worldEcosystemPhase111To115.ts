import { EducationCampusPhase111, EducationSnapshotP111 } from './educationCampusPhase111';
import { GovernmentCivicPhase112, GovernmentSnapshotP112 } from './governmentCivicPhase112';
import { EmergencyServicesPhase113, EmergencySnapshotP113 } from './emergencyServicesPhase113';
import { EnergyPowerGridPhase114, EnergySnapshotP114 } from './energyPowerGridPhase114';
import { WaterWasteSanitationPhase115, WaterWasteSnapshotP115 } from './waterWasteSanitationPhase115';

// ============================================================================
// UNIFIED PHASES 111–115 CIVIC & INFRASTRUCTURE COORDINATOR
// Preserves Phases 1–110 untouched and coordinates:
//   Education (111) · Government & Civic (112) · Emergency Services (113)
//   Electricity & Power Grid (114) · Water, Drainage & Waste (115)
// Strictly stops at Phase 115 — NO Phase 116 code.
// ============================================================================

export const ECOSYSTEM_P111_115_STORAGE_KEY = 'urbanverse_ecosystem_p111_115_v1';

export interface EcosystemSnapshotP111To115 {
  version: 1;
  savedAtIso: string;
  currentDay: number;
  phase111: EducationSnapshotP111;
  phase112: GovernmentSnapshotP112;
  phase113: EmergencySnapshotP113;
  phase114: EnergySnapshotP114;
  phase115: WaterWasteSnapshotP115;
}

export class WorldEcosystemPhase111To115 {
  public readonly education = new EducationCampusPhase111();
  public readonly government = new GovernmentCivicPhase112();
  public readonly emergency = new EmergencyServicesPhase113();
  public readonly energy = new EnergyPowerGridPhase114();
  public readonly waterWaste = new WaterWasteSanitationPhase115();

  private currentDay = 0;
  private loadedOnce = false;
  private lastTickHour = -1;

  public getCurrentDay(): number {
    return this.currentDay;
  }

  public observeGameClock(
    gameHour: number,
    options: { season?: 'spring' | 'summer' | 'autumn' | 'winter'; weather?: string }
  ): boolean {
    if (this.lastTickHour >= 0 && gameHour < this.lastTickHour && this.lastTickHour - gameHour > 12) {
      this.stepCivicDay(this.currentDay + 1, options);
      this.lastTickHour = gameHour;
      return true;
    }
    this.lastTickHour = gameHour;
    return false;
  }

  public stepCivicDay(
    targetDay: number,
    options: { season?: 'spring' | 'summer' | 'autumn' | 'winter'; weather?: string } = {}
  ) {
    const cleanDay = Math.max(0, Math.floor(targetDay));
    if (cleanDay <= this.currentDay) {
      return {
        settled: false,
        day: this.currentDay,
        educationRevenue: 0,
        municipalRevenue: 0,
        resolvedIncidents: 0,
        restoredOutages: 0,
        recycledTons: 0,
      };
    }
    this.currentDay = cleanDay;
    const p111 = this.education.stepEducationDay(cleanDay);
    const p112 = this.government.stepGovernmentDay(cleanDay);
    const p113 = this.emergency.stepEmergencyDay(cleanDay);
    const p114 = this.energy.stepEnergyDay(cleanDay, { weather: options.weather, season: options.season });
    const p115 = this.waterWaste.stepWaterWasteDay(cleanDay, { weather: options.weather });

    return {
      settled: true,
      day: cleanDay,
      educationRevenue: p111.tuitionRevenue,
      municipalRevenue: p112.municipalRevenue,
      resolvedIncidents: p113.resolvedCount,
      restoredOutages: p114.restoredOutages,
      recycledTons: p115.recycledToday,
    };
  }

  public getPhase111To115Audit() {
    return {
      phasesImplemented: [111, 112, 113, 114, 115],
      phase116Started: false,
      currentDay: this.currentDay,
      phase111: this.education.getAuditSummary(),
      phase112: this.government.getAuditSummary(),
      phase113: this.emergency.getAuditSummary(),
      phase114: this.energy.getAuditSummary(),
      phase115: this.waterWaste.getAuditSummary(),
    };
  }

  public exportSnapshot(): EcosystemSnapshotP111To115 {
    return {
      version: 1,
      savedAtIso: new Date().toISOString(),
      currentDay: this.currentDay,
      phase111: this.education.exportSnapshot(),
      phase112: this.government.exportSnapshot(),
      phase113: this.emergency.exportSnapshot(),
      phase114: this.energy.exportSnapshot(),
      phase115: this.waterWaste.exportSnapshot(),
    };
  }

  public importSnapshot(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const snap = raw as Partial<EcosystemSnapshotP111To115>;
    if (snap.version !== 1) return false;
    if (typeof snap.currentDay === 'number' && Number.isFinite(snap.currentDay)) {
      this.currentDay = Math.max(0, Math.floor(snap.currentDay));
    }
    const ok111 = this.education.importSnapshot(snap.phase111);
    const ok112 = this.government.importSnapshot(snap.phase112);
    const ok113 = this.emergency.importSnapshot(snap.phase113);
    const ok114 = this.energy.importSnapshot(snap.phase114);
    const ok115 = this.waterWaste.importSnapshot(snap.phase115);
    return ok111 || ok112 || ok113 || ok114 || ok115;
  }

  public saveToLocalStorage(): boolean {
    try {
      if (typeof localStorage === 'undefined') return false;
      localStorage.setItem(ECOSYSTEM_P111_115_STORAGE_KEY, JSON.stringify(this.exportSnapshot()));
      return true;
    } catch {
      return false;
    }
  }

  public loadFromLocalStorageOnce(): boolean {
    if (this.loadedOnce) return false;
    this.loadedOnce = true;
    try {
      if (typeof localStorage === 'undefined') return false;
      const raw = localStorage.getItem(ECOSYSTEM_P111_115_STORAGE_KEY);
      if (!raw) return false;
      return this.importSnapshot(JSON.parse(raw));
    } catch {
      return false;
    }
  }
}

let singletonP111To115: WorldEcosystemPhase111To115 | null = null;

export function getWorldEcosystemPhase111To115(): WorldEcosystemPhase111To115 {
  if (!singletonP111To115) {
    singletonP111To115 = new WorldEcosystemPhase111To115();
  }
  return singletonP111To115;
}
