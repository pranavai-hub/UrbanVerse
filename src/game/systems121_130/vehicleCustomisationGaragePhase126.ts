// ============================================================================
// PHASE 126 — ADVANCED VEHICLE CUSTOMISATION & GARAGE EXPERIENCE SYSTEM
// 6 distinct workshop types, garage management (store/retrieve/rename/sort),
// appearance/wheels/interior customization, real physics-affecting upgrades,
// 7 camera inspection modes, presets CRUD, and economy-linked pricing.
// ============================================================================

export type WorkshopType126 =
  | 'general_workshop'
  | 'performance_garage'
  | 'paint_shop'
  | 'wheel_tyre_centre'
  | 'luxury_studio'
  | 'ev_service_centre';

export type GarageCameraMode126 =
  | 'full_view'
  | 'front'
  | 'rear'
  | 'side'
  | 'wheels'
  | 'interior'
  | 'dashboard';

export type PaintFinish126 = 'gloss' | 'metallic' | 'matte' | 'pearl';
export type WheelDesign126 = 'stock' | 'sport_5spoke' | 'mesh_alloy' | 'offroad_bead' | 'aero_ev';
export type InteriorTheme126 = 'slate_modern' | 'tan_luxury' | 'carbon_sport' | 'arctic_ev';
export type UpgradeKey126 = 'engine' | 'transmission' | 'braking' | 'suspension' | 'steering' | 'tyres' | 'ev_motor';

export interface GarageWorkshop126 {
  id: string;
  name: string;
  type: WorkshopType126;
  district: string;
  capacity: number;
  hasLift: boolean;
}

export interface VehicleCustomBuild126 {
  vehicleId: string;
  customName: string;
  category: 'car' | 'suv' | 'sports' | 'supercar' | 'motorcycle' | 'truck' | 'bus' | 'emergency' | 'aircraft' | 'boat';
  isElectric: boolean;
  storedInGarageId: string | null;
  plateText: string;
  primaryColorHex: string;
  secondaryColorHex: string;
  finish: PaintFinish126;
  wrapStyle: 'none' | 'racing_stripe' | 'two_tone' | 'coastal_wave';
  windowTintPct: number; // 0..80
  wheelDesign: WheelDesign126;
  wheelColorHex: string;
  interiorTheme: InteriorTheme126;
  interiorAccentHex: string;
  conditionPct: number;
  upgrades: Record<UpgradeKey126, number>; // 0..3
  upgradeHistory: Array<{ id: string; label: string; cost: number; workshopName: string }>;
}

export interface VehiclePreset126 {
  id: string;
  name: string;
  compatibleCategory: VehicleCustomBuild126['category'] | 'any';
  primaryColorHex: string;
  secondaryColorHex: string;
  finish: PaintFinish126;
  wrapStyle: VehicleCustomBuild126['wrapStyle'];
  wheelDesign: WheelDesign126;
  interiorTheme: InteriorTheme126;
}

export interface GarageSnapshotP126 {
  version: 1;
  vehicles: VehicleCustomBuild126[];
  presets: VehiclePreset126[];
  seq: number;
}

export const GARAGE_WORKSHOPS_126: readonly GarageWorkshop126[] = [
  { id: 'ws_ocean_general', name: 'Ocean Drive Auto Care', type: 'general_workshop', district: 'Vice Bay Central', capacity: 8, hasLift: true },
  { id: 'ws_iron_perf', name: 'Ironridge Performance Tuning', type: 'performance_garage', district: 'Ironridge Industrial', capacity: 6, hasLift: true },
  { id: 'ws_coral_paint', name: 'Coral Chroma Paint Studio', type: 'paint_shop', district: 'Coral Galleria', capacity: 5, hasLift: false },
  { id: 'ws_port_wheels', name: 'Harbour Grip Wheel & Tyre Centre', type: 'wheel_tyre_centre', district: 'Port Royale', capacity: 6, hasLift: true },
  { id: 'ws_metro_lux', name: 'Aethelgard Bespoke Studio', type: 'luxury_studio', district: 'Metrovale Core', capacity: 10, hasLift: true },
  { id: 'ws_sun_ev', name: 'Sunridge EV & Battery Hub', type: 'ev_service_centre', district: 'Sunridge Hills', capacity: 6, hasLift: true },
] as const;

export const UPGRADE_BASE_COSTS_126: Record<UpgradeKey126, number> = {
  engine: 1400,
  transmission: 1100,
  braking: 850,
  suspension: 900,
  steering: 750,
  tyres: 650,
  ev_motor: 1600,
};

export function computeVehicleUpgradeMultipliers126(v: VehicleCustomBuild126) {
  const powerLv = v.isElectric ? v.upgrades.ev_motor : v.upgrades.engine;
  return {
    topSpeedMul: Number((1 + powerLv * 0.055 + v.upgrades.transmission * 0.025).toFixed(3)),
    accelerationMul: Number((1 + powerLv * 0.075 + v.upgrades.transmission * 0.04).toFixed(3)),
    brakingMul: Number((1 + v.upgrades.braking * 0.08).toFixed(3)),
    gripMul: Number((1 + v.upgrades.tyres * 0.065 + v.upgrades.suspension * 0.03).toFixed(3)),
    handlingMul: Number((1 + v.upgrades.steering * 0.06 + v.upgrades.suspension * 0.045).toFixed(3)),
  };
}

export function estimateResaleValue126(v: VehicleCustomBuild126, basePrice = 24000): number {
  const upgradeValue = Object.entries(v.upgrades).reduce((sum, [k, lv]) => sum + lv * UPGRADE_BASE_COSTS_126[k as UpgradeKey126] * 0.55, 0);
  return Math.round((basePrice + upgradeValue) * (0.55 + (v.conditionPct / 100) * 0.45));
}

export class VehicleCustomisationGaragePhase126 {
  private vehicles: VehicleCustomBuild126[] = [
    {
      vehicleId: 'veh_apex_gt',
      customName: 'Apex GT Coastal',
      category: 'sports',
      isElectric: false,
      storedInGarageId: 'ws_ocean_general',
      plateText: 'UVB-104',
      primaryColorHex: '#0284c7',
      secondaryColorHex: '#e2e8f0',
      finish: 'metallic',
      wrapStyle: 'racing_stripe',
      windowTintPct: 25,
      wheelDesign: 'sport_5spoke',
      wheelColorHex: '#94a3b8',
      interiorTheme: 'carbon_sport',
      interiorAccentHex: '#38bdf8',
      conditionPct: 93,
      upgrades: { engine: 1, transmission: 0, braking: 1, suspension: 0, steering: 0, tyres: 0, ev_motor: 0 },
      upgradeHistory: [{ id: 'UG-0001', label: 'Stage 1 Engine Tune', cost: 1400, workshopName: 'Ironridge Performance Tuning' }],
    },
    {
      vehicleId: 'veh_celeste_ev',
      customName: 'Voltline Urban EV',
      category: 'suv',
      isElectric: true,
      storedInGarageId: 'ws_sun_ev',
      plateText: 'UVS-220',
      primaryColorHex: '#0f766e',
      secondaryColorHex: '#f8fafc',
      finish: 'pearl',
      wrapStyle: 'none',
      windowTintPct: 20,
      wheelDesign: 'aero_ev',
      wheelColorHex: '#cbd5e1',
      interiorTheme: 'arctic_ev',
      interiorAccentHex: '#2dd4bf',
      conditionPct: 97,
      upgrades: { engine: 0, transmission: 0, braking: 0, suspension: 0, steering: 0, tyres: 0, ev_motor: 1 },
      upgradeHistory: [{ id: 'UG-0002', label: 'EV Motor Efficiency Map', cost: 1600, workshopName: 'Sunridge EV & Battery Hub' }],
    },
  ];
  private presets: VehiclePreset126[] = [
    { id: 'pre_ocean_spec', name: 'Ocean Drive Spec', compatibleCategory: 'any', primaryColorHex: '#0369a1', secondaryColorHex: '#f1f5f9', finish: 'metallic', wrapStyle: 'coastal_wave', wheelDesign: 'sport_5spoke', interiorTheme: 'slate_modern' },
    { id: 'pre_stealth_matte', name: 'Midnight Matte', compatibleCategory: 'any', primaryColorHex: '#1e293b', secondaryColorHex: '#475569', finish: 'matte', wrapStyle: 'none', wheelDesign: 'mesh_alloy', interiorTheme: 'carbon_sport' },
  ];
  private seq = 3;

  public getVehicles(): VehicleCustomBuild126[] {
    return this.vehicles.map((v) => ({ ...v, upgrades: { ...v.upgrades }, upgradeHistory: v.upgradeHistory.map((h) => ({ ...h })) }));
  }

  public getVehicle(vehicleId: string): VehicleCustomBuild126 | null {
    const v = this.vehicles.find((x) => x.vehicleId === vehicleId);
    return v ? { ...v, upgrades: { ...v.upgrades }, upgradeHistory: [...v.upgradeHistory] } : null;
  }

  public renameVehicle(vehicleId: string, name: string): boolean {
    const v = this.vehicles.find((x) => x.vehicleId === vehicleId);
    const clean = name.trim();
    if (!v || !clean) return false;
    v.customName = clean.slice(0, 32);
    return true;
  }

  public storeOrRetrieve(vehicleId: string, garageId: string | null): { ok: boolean; reason: string } {
    const v = this.vehicles.find((x) => x.vehicleId === vehicleId);
    if (!v) return { ok: false, reason: 'Vehicle not found.' };
    if (garageId) {
      const g = GARAGE_WORKSHOPS_126.find((w) => w.id === garageId);
      if (!g) return { ok: false, reason: 'Garage not found.' };
      const occ = this.vehicles.filter((x) => x.storedInGarageId === garageId && x.vehicleId !== vehicleId).length;
      if (occ >= g.capacity) return { ok: false, reason: `${g.name} is at full capacity (${g.capacity}).` };
      v.storedInGarageId = garageId;
      return { ok: true, reason: `Stored ${v.customName} at ${g.name}.` };
    }
    v.storedInGarageId = null;
    return { ok: true, reason: `${v.customName} retrieved for driving.` };
  }

  public applyAppearance(vehicleId: string, patch: Partial<Pick<VehicleCustomBuild126, 'primaryColorHex' | 'secondaryColorHex' | 'finish' | 'wrapStyle' | 'windowTintPct' | 'wheelDesign' | 'wheelColorHex' | 'interiorTheme' | 'interiorAccentHex' | 'plateText'>>): { ok: boolean; cost: number; reason: string } {
    const v = this.vehicles.find((x) => x.vehicleId === vehicleId);
    if (!v) return { ok: false, cost: 0, reason: 'Vehicle not found.' };
    Object.assign(v, patch);
    if (patch.windowTintPct !== undefined) v.windowTintPct = Math.max(0, Math.min(80, Math.round(patch.windowTintPct)));
    if (patch.plateText !== undefined) v.plateText = patch.plateText.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 10) || 'UVB-001';
    const cost = 180;
    return { ok: true, cost, reason: `Updated look for ${v.customName} ($${cost}).` };
  }

  public installUpgrade(vehicleId: string, key: UpgradeKey126, discountPct = 0): { ok: boolean; cost: number; reason: string; newLevel: number } {
    const v = this.vehicles.find((x) => x.vehicleId === vehicleId);
    if (!v) return { ok: false, cost: 0, reason: 'Vehicle not found.', newLevel: 0 };
    if (key === 'ev_motor' && !v.isElectric) return { ok: false, cost: 0, reason: 'EV Motor upgrade applies only to electric vehicles.', newLevel: 0 };
    if (key === 'engine' && v.isElectric) return { ok: false, cost: 0, reason: 'Use EV Motor upgrade for electric vehicles.', newLevel: 0 };
    const cur = v.upgrades[key];
    if (cur >= 3) return { ok: false, cost: 0, reason: `${key} is already at max Stage 3.`, newLevel: cur };
    const rawCost = Math.round(UPGRADE_BASE_COSTS_126[key] * (1 + cur * 0.45));
    const cost = Math.max(50, Math.round(rawCost * (1 - Math.max(0, Math.min(25, discountPct)) / 100)));
    v.upgrades[key] = cur + 1;
    v.upgradeHistory.unshift({
      id: `UG-${String(this.seq++).padStart(4, '0')}`,
      label: `Stage ${cur + 1} ${key.replace('_', ' ')}`,
      cost,
      workshopName: v.isElectric ? 'Sunridge EV & Battery Hub' : 'Ironridge Performance Tuning',
    });
    return { ok: true, cost, reason: `Installed Stage ${cur + 1} ${key.replace('_', ' ')} ($${cost}).`, newLevel: cur + 1 };
  }

  public repairVehicle(vehicleId: string, discountPct = 0): { ok: boolean; cost: number; reason: string } {
    const v = this.vehicles.find((x) => x.vehicleId === vehicleId);
    if (!v) return { ok: false, cost: 0, reason: 'Vehicle not found.' };
    if (v.conditionPct >= 100) return { ok: false, cost: 0, reason: `${v.customName} is already at 100% condition.` };
    const cost = Math.max(40, Math.round((100 - v.conditionPct) * 14 * (1 - Math.max(0, Math.min(25, discountPct)) / 100)));
    v.conditionPct = 100;
    return { ok: true, cost, reason: `Restored ${v.customName} to 100% ($${cost}).` };
  }

  public getPresets(): VehiclePreset126[] {
    return this.presets.map((p) => ({ ...p }));
  }

  public savePreset(name: string, vehicleId: string): VehiclePreset126 | null {
    const v = this.vehicles.find((x) => x.vehicleId === vehicleId);
    const clean = name.trim();
    if (!v || !clean) return null;
    const preset: VehiclePreset126 = {
      id: `pre_${this.seq++}`,
      name: clean.slice(0, 32),
      compatibleCategory: 'any',
      primaryColorHex: v.primaryColorHex,
      secondaryColorHex: v.secondaryColorHex,
      finish: v.finish,
      wrapStyle: v.wrapStyle,
      wheelDesign: v.wheelDesign,
      interiorTheme: v.interiorTheme,
    };
    this.presets.push(preset);
    return preset;
  }

  public applyPreset(vehicleId: string, presetId: string): boolean {
    const v = this.vehicles.find((x) => x.vehicleId === vehicleId);
    const p = this.presets.find((x) => x.id === presetId);
    if (!v || !p) return false;
    v.primaryColorHex = p.primaryColorHex;
    v.secondaryColorHex = p.secondaryColorHex;
    v.finish = p.finish;
    v.wrapStyle = p.wrapStyle;
    v.wheelDesign = p.wheelDesign;
    v.interiorTheme = p.interiorTheme;
    return true;
  }

  public getAuditSummary() {
    return {
      workshopsCount: GARAGE_WORKSHOPS_126.length,
      vehiclesCount: this.vehicles.length,
      presetsCount: this.presets.length,
    };
  }

  public exportSnapshot(): GarageSnapshotP126 {
    return { version: 1, vehicles: this.getVehicles(), presets: this.getPresets(), seq: this.seq };
  }

  public importSnapshot(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const snap = raw as Partial<GarageSnapshotP126>;
    if (snap.version !== 1) return false;
    if (Array.isArray(snap.vehicles) && snap.vehicles.length > 0) this.vehicles = snap.vehicles.map((v) => ({ ...v, upgrades: { ...v.upgrades }, upgradeHistory: Array.isArray(v.upgradeHistory) ? [...v.upgradeHistory] : [] }));
    if (Array.isArray(snap.presets) && snap.presets.length > 0) this.presets = snap.presets.map((p) => ({ ...p }));
    if (typeof snap.seq === 'number' && Number.isFinite(snap.seq)) this.seq = Math.max(1, Math.floor(snap.seq));
    return true;
  }
}
