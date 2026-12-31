// ============================================================================
// PHASE 124 — ADVANCED VEHICLE DASHBOARD, SPEEDOMETER & DRIVING INFO SYSTEM
// Adapts instrument layouts per vehicle category (11 types), syncs live speed,
// RPM, gear, fuel/EV battery, condition alerts (zero false warnings), and GPS.
// ============================================================================

export type DashboardVehicleCategory124 =
  | 'car'
  | 'suv'
  | 'sports'
  | 'supercar'
  | 'motorcycle'
  | 'truck'
  | 'bus'
  | 'van'
  | 'emergency'
  | 'aircraft'
  | 'boat';

export type DashboardLayoutStyle124 =
  | 'luxury_digital'
  | 'performance_cluster'
  | 'heavy_ops'
  | 'transit_route'
  | 'compact_moto'
  | 'ev_energy'
  | 'cockpit_aero'
  | 'marine_helm';

export type SpeedUnit124 = 'KMH' | 'MPH';
export type DashboardDisplayMode124 = 'full' | 'compact' | 'navigation';

export interface DashboardSettings124 {
  speedUnit: SpeedUnit124;
  displayMode: DashboardDisplayMode124;
  brightnessPct: number; // 40..100
  autoMode: boolean;
}

export interface DashboardWarning124 {
  id: 'low_fuel' | 'low_battery' | 'overheat' | 'maintenance' | 'damage' | 'door_open' | 'parking_brake' | 'tyre_pressure';
  label: string;
  severity: 'info' | 'amber' | 'red';
}

export interface VehicleDashboardTelemetry124 {
  category: DashboardVehicleCategory124;
  layoutStyle: DashboardLayoutStyle124;
  displaySpeed: number;
  speedUnit: SpeedUnit124;
  maxSpeedDisplay: number;
  speedLimitKmh: number | null;
  overSpeedLimit: boolean;
  rpm: number; // 0 for pure EV
  maxRpm: number;
  engineTempC: number;
  isElectric: boolean;
  fuelPct: number | null; // null if EV
  batteryPct: number | null; // null if ICE-only without EV pack
  estimatedRangeKm: number;
  gearLabel: string; // P / R / N / 1..6 / FLY / SEA
  showRpm: boolean;
  showTyres: boolean;
  showDoors: boolean;
  showAltitudeM: number | null;
  showHeadingDeg: number | null;
  engineHealthPct: number;
  tyreHealthPct: number;
  brakeHealthPct: number;
  roadName: string;
  navInstruction: string;
  etaMinutes: number | null;
  warnings: DashboardWarning124[];
}

export interface DashboardSnapshotP124 {
  version: 1;
  settings: DashboardSettings124;
}

export function resolveDashboardLayout124(category: DashboardVehicleCategory124, isElectric = false): DashboardLayoutStyle124 {
  if (category === 'aircraft') return 'cockpit_aero';
  if (category === 'boat') return 'marine_helm';
  if (category === 'motorcycle') return 'compact_moto';
  if (category === 'bus') return 'transit_route';
  if (category === 'truck' || category === 'van') return 'heavy_ops';
  if (category === 'sports' || category === 'supercar') return 'performance_cluster';
  if (isElectric) return 'ev_energy';
  return 'luxury_digital';
}

export function convertSpeed124(speedKmh: number, unit: SpeedUnit124): number {
  const safe = Math.max(0, Number.isFinite(speedKmh) ? speedKmh : 0);
  return unit === 'MPH' ? Math.round(safe * 0.621371) : Math.round(safe);
}

export function buildVehicleDashboardTelemetry124(input: {
  category: DashboardVehicleCategory124;
  speedKmh: number;
  isElectric?: boolean;
  fuelPct?: number;
  batteryPct?: number;
  engineHealthPct?: number;
  tyreHealthPct?: number;
  brakeHealthPct?: number;
  parkingBrake?: boolean;
  doorOpen?: boolean;
  reversing?: boolean;
  roadName?: string;
  speedLimitKmh?: number | null;
  navInstruction?: string;
  etaMinutes?: number | null;
  altitudeM?: number | null;
  headingDeg?: number | null;
  settings: DashboardSettings124;
}): VehicleDashboardTelemetry124 {
  const isElectric = Boolean(input.isElectric);
  const layoutStyle = resolveDashboardLayout124(input.category, isElectric);
  const safeSpeed = Math.max(0, Number.isFinite(input.speedKmh) ? input.speedKmh : 0);
  const unit = input.settings.speedUnit;
  const maxKmh =
    input.category === 'supercar' ? 320 :
    input.category === 'sports' ? 260 :
    input.category === 'aircraft' ? 900 :
    input.category === 'boat' ? 95 :
    input.category === 'bus' ? 110 :
    input.category === 'truck' ? 125 : 220;

  const isAero = input.category === 'aircraft';
  const isMarine = input.category === 'boat';
  const maxRpm = input.category === 'supercar' ? 9000 : input.category === 'motorcycle' ? 11000 : input.category === 'truck' || input.category === 'bus' ? 4500 : 7000;
  const gearLabel =
    isAero ? 'FLY' :
    isMarine ? (input.reversing ? 'REV' : safeSpeed < 1 ? 'N' : 'FWD') :
    input.reversing ? 'R' :
    safeSpeed < 0.5 ? (input.parkingBrake ? 'P' : 'N') :
    safeSpeed < 28 ? '1' :
    safeSpeed < 56 ? '2' :
    safeSpeed < 88 ? '3' :
    safeSpeed < 126 ? '4' :
    safeSpeed < 170 ? '5' : '6';

  const rpm = isElectric || isAero || isMarine
    ? 0
    : safeSpeed < 0.5
      ? 850
      : Math.min(maxRpm, Math.round(1400 + ((safeSpeed % 42) / 42) * (maxRpm - 2100)));

  const engineHealthPct = Math.max(0, Math.min(100, Math.round(input.engineHealthPct ?? 94)));
  const tyreHealthPct = Math.max(0, Math.min(100, Math.round(input.tyreHealthPct ?? 91)));
  const brakeHealthPct = Math.max(0, Math.min(100, Math.round(input.brakeHealthPct ?? 93)));
  const fuelPct = isElectric ? null : Math.max(0, Math.min(100, Math.round(input.fuelPct ?? 78)));
  const batteryPct = isElectric ? Math.max(0, Math.min(100, Math.round(input.batteryPct ?? 84))) : null;
  const energyPct = isElectric ? (batteryPct ?? 0) : (fuelPct ?? 0);
  const estimatedRangeKm = Math.round(energyPct * (isElectric ? 4.2 : isAero ? 14 : 5.4));
  const engineTempC = isElectric ? 34 : Math.round(82 + Math.min(26, safeSpeed * 0.08 + (100 - engineHealthPct) * 0.2));

  const warnings: DashboardWarning124[] = [];
  if (fuelPct !== null && fuelPct <= 18) {
    warnings.push({ id: 'low_fuel', label: 'Low Fuel', severity: fuelPct <= 8 ? 'red' : 'amber' });
  }
  if (batteryPct !== null && batteryPct <= 20) {
    warnings.push({ id: 'low_battery', label: 'Low Battery', severity: batteryPct <= 10 ? 'red' : 'amber' });
  }
  if (!isElectric && engineTempC >= 104) {
    warnings.push({ id: 'overheat', label: 'Engine Temp High', severity: 'red' });
  }
  if (engineHealthPct < 60 || brakeHealthPct < 55) {
    warnings.push({ id: 'maintenance', label: 'Service Soon', severity: 'amber' });
  }
  if (engineHealthPct < 35) {
    warnings.push({ id: 'damage', label: 'Engine Damage', severity: 'red' });
  }
  if (!isAero && !isMarine && input.category !== 'motorcycle' && tyreHealthPct < 50) {
    warnings.push({ id: 'tyre_pressure', label: 'Check Tyres', severity: 'amber' });
  }
  if (!isAero && !isMarine && input.category !== 'motorcycle' && input.doorOpen) {
    warnings.push({ id: 'door_open', label: 'Door Open', severity: 'amber' });
  }
  if (!isAero && !isMarine && input.parkingBrake && safeSpeed > 2) {
    warnings.push({ id: 'parking_brake', label: 'Brake Engaged', severity: 'amber' });
  }

  const speedLimitKmh = isAero || isMarine ? null : (input.speedLimitKmh ?? 60);
  return {
    category: input.category,
    layoutStyle,
    displaySpeed: convertSpeed124(safeSpeed, unit),
    speedUnit: unit,
    maxSpeedDisplay: convertSpeed124(maxKmh, unit),
    speedLimitKmh,
    overSpeedLimit: speedLimitKmh !== null && safeSpeed > speedLimitKmh + 5,
    rpm,
    maxRpm,
    engineTempC,
    isElectric,
    fuelPct,
    batteryPct,
    estimatedRangeKm,
    gearLabel,
    showRpm: !isElectric && !isAero && !isMarine,
    showTyres: !isAero && !isMarine,
    showDoors: !isAero && !isMarine && input.category !== 'motorcycle',
    showAltitudeM: isAero ? Math.round(input.altitudeM ?? 0) : null,
    showHeadingDeg: isAero || isMarine ? Math.round(((input.headingDeg ?? 0) + 360) % 360) : null,
    engineHealthPct,
    tyreHealthPct,
    brakeHealthPct,
    roadName: input.roadName ?? (isMarine ? 'Vice Bay Harbour Channel' : isAero ? 'Vice Bay Airspace' : 'Ocean Drive'),
    navInstruction: input.navInstruction ?? 'Continue straight',
    etaMinutes: input.etaMinutes ?? null,
    warnings,
  };
}

export class VehicleDashboardPhase124 {
  private settings: DashboardSettings124 = {
    speedUnit: 'KMH',
    displayMode: 'full',
    brightnessPct: 90,
    autoMode: true,
  };

  public getSettings(): DashboardSettings124 {
    return { ...this.settings };
  }

  public updateSettings(patch: Partial<DashboardSettings124>): DashboardSettings124 {
    if (patch.speedUnit === 'KMH' || patch.speedUnit === 'MPH') this.settings.speedUnit = patch.speedUnit;
    if (patch.displayMode === 'full' || patch.displayMode === 'compact' || patch.displayMode === 'navigation') this.settings.displayMode = patch.displayMode;
    if (typeof patch.brightnessPct === 'number' && Number.isFinite(patch.brightnessPct)) {
      this.settings.brightnessPct = Math.max(40, Math.min(100, Math.round(patch.brightnessPct)));
    }
    if (typeof patch.autoMode === 'boolean') this.settings.autoMode = patch.autoMode;
    return this.getSettings();
  }

  public toggleSpeedUnit(): SpeedUnit124 {
    this.settings.speedUnit = this.settings.speedUnit === 'KMH' ? 'MPH' : 'KMH';
    return this.settings.speedUnit;
  }

  public exportSnapshot(): DashboardSnapshotP124 {
    return { version: 1, settings: this.getSettings() };
  }

  public importSnapshot(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const snap = raw as Partial<DashboardSnapshotP124>;
    if (snap.version !== 1 || !snap.settings) return false;
    this.updateSettings(snap.settings);
    return true;
  }
}
